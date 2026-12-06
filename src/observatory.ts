import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DirectionalLight,
  HemisphereLight, MathUtils, Mesh, MeshStandardMaterial, PointLight, Points,
  ShaderMaterial, Vector2,
} from 'three'
import type { World } from './world-types'
import { stageLights } from './stage-lights'

const palettes: Record<string, [string, string, number]> = {
  classic: ['#4dfae3', '#ff86be', 0],
  sakura: ['#ff89bb', '#ffe5bd', 1],
  snow: ['#90edff', '#b2a7ff', 2],
  night: ['#449bff', '#a684ff', 3],
  victini: ['#ff874b', '#ffdd86', 4],
  dragonite: ['#ffc674', '#59e7cd', 0],
  gengar: ['#c698ff', '#fa5b91', 3],
  builder: ['#55eaca', '#ff7c74', 0],
}

// Point size, lens position, orbit and the cut of every mote are evaluated on the GPU.
function stardust(count: number, key: Color, fill: Color) {
  const vertices = new Float32Array(count * 3)
  const random = () => MathUtils.seededRandom()
  for (let i = 0; i < vertices.length; i += 3) {
    vertices[i] = (random() - .5) * 20
    vertices[i + 1] = random() * 6
    vertices[i + 2] = -3 + random() * 5
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(vertices, 3))
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: {
      key: {value: key}, fill: {value: fill}, clock: {value: 0}, season: {value: 0},
      accent: {value: 0}, size: {value: 1},
    },
    vertexShader: `
      uniform float clock, season, accent, size;
      varying float seed, shine;
      void main() {
        seed = fract(position.x * 3.81 + position.z * 5.66);
        vec3 p = position;
        float fall = (season == 1. || season == 2.) ? -1. : 1.;
        p.y = mod(p.y + fall * clock * (.17 + seed * .42), 6.);
        p.x += .38 * sin(clock * .57 + seed * 31.) + accent * position.x * .105;
        vec4 eye = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * eye;
        shine = smoothstep(0.,.6,p.y) * (1. - smoothstep(4.6,5.9,p.y))
              * (.54 + .34 * sin(clock * 1.7 + seed * 37.) + accent * .26);
        gl_PointSize = max(1.,size * (2.5 + seed * seed * 7. + accent * 4.) * 20. / -eye.z);
      }`,
    fragmentShader: `
      uniform vec3 key, fill;
      uniform float season, clock;
      varying float seed, shine;
      void main() {
        vec2 p = gl_PointCoord * 2. - 1.;
        float a = seed * 13. + clock * .68;
        p = mat2(cos(a),-sin(a),sin(a),cos(a)) * p;
        float r = length(p);
        float light = exp(-6. * r*r);
        if (season == 1.) {
          p.x *= 1.85;
          light = 1. - smoothstep(.42, .9, length(p) + .3 * abs(p.y));
        } else if (season == 2. || seed > .91) {
          light += .65 * exp(-18. * abs(p.x * p.y)) * (1. - smoothstep(.25,1.,r));
        } else if (season == 4.) {
          light = exp(-dot(p * vec2(15.,3.),p));
        }
        gl_FragColor = vec4(mix(key, fill, seed), light * shine);
        #include <colorspace_fragment>
      }`,
  })
  return new Points(geometry, material)
}

export function create({host, scene, camera, model, pointer, low, renderer, invalidate, signal}: World) {
  const plate = host.closest<HTMLElement>('.feature-plate')
  const portrait = host.querySelector<HTMLElement>('.plate-portrait')
  const key = new Color()
  const fill = new Color()
  const keyTarget = new Color()
  const fillTarget = new Color()
  const dust = stardust(low ? 152 : 330, key, fill)
  const sweep = stageLights(scene, key, fill, false)
  const uniforms = dust.material.uniforms
  const sun = new DirectionalLight(0xd5eaff, 2.8)
  sun.position.set(-2, 5, 2)
  const edge = new DirectionalLight(0xffffff, 2.1)
  edge.position.set(4, 3, -3)
  const lamp = new PointLight(0xffffff, 58, 13)
  const ambient = new HemisphereLight(0xbed5ff, 0x342451, 1.25)
  scene.add(dust, ambient, lamp, sun, edge)
  const lights = new Set<MeshStandardMaterial>()
  model.traverse(node => {
    if (!(node instanceof Mesh)) return
    for (const mat of [node.material].flat()) {
      if (mat instanceof MeshStandardMaterial && /KeyLight|FillLight/.test(mat.name)) lights.add(mat)
    }
  })
  let cue = 0
  let targetFocus = 0
  let focus = 0
  let scroll = 0
  let scrollTarget = 0
  const aim = new Vector2()
  function palette() {
    const tone = plate?.dataset.tone ?? 'builder'
    const [a, b, season] = palettes[tone] ?? palettes.classic
    keyTarget.set(a)
    fillTarget.set(b)
    uniforms.season.value = season
    cue = 1
    invalidate()
  }
  palette()
  key.copy(keyTarget)
  fill.copy(fillTarget)
  if (plate) {
    const observer = new MutationObserver(palette)
    observer.observe(plate, {attributes:true, attributeFilter:['data-tone']})
    signal.addEventListener('abort', () => observer.disconnect())
  } else {
    for (const link of host.querySelectorAll<HTMLElement>('.builder-subject')) {
      const focusSubject = () => {
        targetFocus = link.classList.contains('builder-scout') ? -1 : 1
        cue = .75
      }
      link.addEventListener('pointerenter', focusSubject, {signal})
      link.addEventListener('focus', focusSubject, {signal})
      link.addEventListener('pointerleave', () => {targetFocus = 0}, {signal})
      link.addEventListener('blur', () => {targetFocus = 0}, {signal})
    }
  }
  const onScroll = () => { scrollTarget = MathUtils.clamp(window.scrollY / window.innerHeight, 0, 1) }
  window.addEventListener('scroll', onScroll, {signal, passive:true})
  onScroll()
  host.addEventListener('pointerdown', () => { cue = 1 }, {signal})
  signal.addEventListener('abort', () => portrait?.style.removeProperty('transform'))
  return (dt: number, elapsed: number) => {
    const blend = dt ? 1 - Math.exp(-dt * 6) : 1
    if (!dt) cue = 0
    const pulse = Math.sin(Math.PI * cue)
    cue = Math.max(0, cue - dt * 1.25)
    key.lerp(keyTarget, blend)
    fill.lerp(fillTarget, blend)
    aim.lerp(pointer, blend)
    scroll = dt ? MathUtils.lerp(scroll, scrollTarget, blend) : 0
    focus = dt ? MathUtils.lerp(focus, targetFocus, blend) : 0
    const lens = plate ? 18.7 : 21
    const zoom = dt ? 1.5 * Math.exp(-elapsed * 3) + .6 * pulse : 0
    camera.fov = lens + zoom + scroll * 1.2 + Math.max(0, 1.85 - camera.aspect) * 5
    camera.position.set(aim.x * 1.5 + focus * 1.1 + Math.sin(elapsed * .23) * .42,
      4.65 + aim.y * .6 + scroll * 1.7, 20)
    camera.lookAt(.3 * focus, 2.1 + scroll * .12, 0)
    camera.updateProjectionMatrix()
    lamp.position.set(aim.x * 4 + focus * 3, 3.7, 1)
    lamp.color.copy(key)
    lamp.intensity = 44 + pulse * 45
    edge.color.copy(fill)
    for (const material of lights) {
      material.emissive.copy(material.name.startsWith('KeyLight') ? key : fill)
      material.color.copy(material.emissive).multiplyScalar(.32)
      material.emissiveIntensity = 1.38 + pulse * 1.4 + .12 * Math.sin(elapsed * 1.5)
    }
    uniforms.clock.value = elapsed
    sweep(elapsed)
    uniforms.accent.value = pulse
    uniforms.size.value = renderer.domElement.height / 380
    if (portrait) {
      portrait.style.transform = dt
        ? `translate3d(${aim.x * 6}px,${-aim.y * 3 + Math.sin(elapsed * 1.2) * 2}px,0)`
        : ''
    }
  }
}
