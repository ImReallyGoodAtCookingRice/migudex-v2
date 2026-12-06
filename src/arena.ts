import * as THREE from 'three'
import { stageLights } from './stage-lights'
import type { World } from './world-types'

type Hit = { x: number; y: number; dx: number; dy: number; type: string }

const moveColors: Record<string, number> = {
  Normal: 0xfff5cf, Fire: 0xff6239, Water: 0x44cfff, Grass: 0xa3fe68, Electric: 0xffdf30,
  Flying: 0xadf5ff, Ice: 0x6effff, Steel: 0xbad8ff, Ground: 0xffba6b, Rock: 0xe1bd91,
  Poison: 0xc77aff, Ghost: 0x844bff, Psychic: 0xff69cb, Dragon: 0x9d8bff, Bug: 0xd8ec51,
  Fighting: 0xff9067, Fairy: 0xff9ed6, Dark: 0x8673ec,
}

// The fighters are DOM artwork. Keep the trajectory in their projected coordinates,
// so changing camera angle cannot move a hit onto the other slot.
function makeStrike(count: number) {
  const geometry = new THREE.BufferGeometry()
  const seeds = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    seeds.set([i / count, (i * .61803399) % 1, (i * .38139) % 1], i * 3)
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3))
  const uniforms = {
    source: { value: new THREE.Vector2() }, travel: { value: new THREE.Vector2() },
    tint: { value: new THREE.Color() }, age: { value: 1 }, aspect: { value: 1 },
    size: { value: 1 }, mode: { value: 0 },
  }
  const material = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform vec2 source, travel;
      uniform float age, aspect, size, mode;
      varying float fade;
      void main() {
        float phase = position.x;
        float angle = position.y * 6.28318;
        float energy = position.z;
        float hit = clamp((age - .44) / .56, 0., 1.);
        float s = clamp(age / .44 - phase * .32, 0., 1.);
        vec2 direction = vec2(cos(angle), sin(angle));
        vec2 spread = vec2(1. / aspect, 1.);
        vec2 arc = vec2(0., sin(s * 3.14159) * .12);
        if (mode == 1.) {
          arc.y = sin(s * 28.) * .034 + sin(s * 53.) * .015;
        } else if (mode == 2.) {
          arc.y *= 1.45;
          arc.y += .05 * sin(17. * s + angle);
        } else if (mode == 3.) {
          arc.y += sin(angle) * phase * .15;
        }
        vec2 trail = source + s * travel + arc + direction * spread * energy * phase * .062;
        vec2 burst = source + travel + direction * spread * sqrt(hit) * (.1 + .36 * energy);
        burst.y -= hit * hit * .145;
        vec2 point = mix(trail, burst, smoothstep(0., .24, hit));
        gl_Position = vec4(point * 2. - 1., 0., 1.);
        gl_PointSize = size * (2. + 10. * energy) * (1. - hit * .62);
        fade = smoothstep(.0, .1, age) * (1. - smoothstep(.16, 1., hit)) * (.85 - .49 * phase);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      varying float fade;
      void main() {
        float d = length(gl_PointCoord - .5) * 2.;
        float strength = 1. - smoothstep(.04, 1., d);
        gl_FragColor = vec4(mix(tint, vec3(1.), .68 * pow(strength, 6.)), fade * strength);
      }`,
  })
  const particles = new THREE.Points(geometry, material)
  particles.frustumCulled = false
  particles.renderOrder = 5
  particles.visible = false
  return { particles, uniforms }
}

function weatherParticles(count: number) {
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    positions.set([((i * .61803) % 1) * 19 - 9.5, (i * .93722) % 1, (i * .21451 % 1) * 9 - 6], i * 3)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const uniforms = {
    clock: { value: 0 }, speed: { value: .06 }, tint: { value: new THREE.Color() },
    rain: { value: 0 }, size: { value: 1 },
  }
  const material = new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, uniforms,
    vertexShader: `
      uniform float clock, speed, rain, size;
      varying float opacity;
      void main() {
        vec3 p = position;
        float h = fract(p.y - clock * speed);
        p.y = h * 7.;
        p.x += .25 * sin(position.z + clock * .88) + rain * h * 1.2;
        opacity = .63 * sin(h * 3.14159);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        gl_PointSize = size * (3. + rain * 6.) * (1. + .14 * p.z);
      }`,
    fragmentShader: `
      varying float opacity;
      uniform vec3 tint;
      uniform float rain;
      void main() {
        vec2 q = gl_PointCoord - .5;
        q.x = (q.x + rain * .18 * q.y) * (1. + rain * 5.);
        gl_FragColor = vec4(tint, opacity * (1. - smoothstep(.12, .5, length(q))));
      }`,
  })
  const particles = new THREE.Points(geometry, material)
  particles.frustumCulled = false
  return { particles, uniforms }
}

export function create({ scene, model, camera, low, host, pointer, signal, renderer, invalidate }: World) {
  const field = host.querySelector<HTMLElement>('#field')!
  const mist = new THREE.FogExp2(0x13224c, .028)
  scene.fog = mist
  scene.background = new THREE.Color(0x0c1636)
  const skylight = new THREE.HemisphereLight(0xa2cdff, 0x65418d, 1.55)
  const key = new THREE.DirectionalLight(0xd8eaff, 2.2)
  key.position.set(-3, 9, 4)
  const impact = new THREE.PointLight(0xffffff, 0, 7, 2)
  const home = new THREE.Color()
  const away = new THREE.Color()
  const sweep = stageLights(scene, home, away, true)
  const pools = [home, away].map((color, index) => {
    const lamp = new THREE.PointLight(color, 14, 5.4)
    lamp.position.set(index ? 3.27 : -3.27, 1.6, -.4)
    return lamp
  })
  scene.add(...pools)
  const shot = makeStrike(low ? 95 : 205)
  const weather = weatherParticles(low ? 142 : 365)
  scene.add(skylight, key, impact, shot.particles, weather.particles)

  const colors = new Map<string, THREE.MeshStandardMaterial>()
  model.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return
    const mat = node.material
    if (mat instanceof THREE.MeshStandardMaterial) colors.set(mat.name, mat)
  })

  function lightCourt() {
    const style = getComputedStyle(field)
    for (const team of ['Home', 'Away']) {
      const accent = style.getPropertyValue('--arena-' + team.toLowerCase()).trim()
      const mat = colors.get(team)
      if (mat && accent) {
        const color = team === 'Home' ? home : away
        color.setStyle(accent)
        pools[team === 'Home' ? 0 : 1].color.copy(color)
        // Keep the two perimeter lights saturated through the filmic exposure.
        mat.emissive.copy(color).multiply(color)
        mat.emissiveIntensity = 1.45
        mat.color.copy(color).multiplyScalar(.16)
        mat.toneMapped = false
      }
    }
    const weatherName = field.dataset.weather || ''
    const rain = ['raindance', 'primordialsea'].includes(weatherName)
    const snow = ['snow', 'hail'].includes(weatherName)
    const sand = weatherName === 'sandstorm'
    weather.particles.visible = rain || snow || sand
    weather.uniforms.speed.value = rain ? .87 : snow ? .13 : -.21
    weather.uniforms.rain.value = rain ? 1 : 0
    weather.uniforms.tint.value.set(rain ? 0x87cbff : snow ? 0xeeffff : 0xffb36f)
    const atmosphere = style.getPropertyValue('--weather-light').trim() || '#a2cdff'
    const ground = style.getPropertyValue('--terrain-light').trim() || '#65418d'
    skylight.color.setStyle(atmosphere)
    skylight.groundColor.setStyle(ground)
    mist.color.set(0x13224c).lerp(skylight.color, weatherName ? .18 : .012)
    invalidate()
  }

  // Re-measure when a new turn or responsive layout moves the sprite feet.
  // The camera then holds both pads at +/-3.27m underneath them.
  let floor = .64
  function align() {
    const box = host.getBoundingClientRect()
    const feet = field.querySelector('.fighter-art')?.getBoundingClientRect()
    if (!box.height) return
    floor = feet ? THREE.MathUtils.clamp((feet.bottom - feet.height * .07 - box.top) / box.height, .43, .74) : .72
    invalidate()
  }
  const observer = new ResizeObserver(align)
  observer.observe(host)
  observer.observe(field)
  signal.addEventListener('abort', () => observer.disconnect(), { once: true })
  document.addEventListener('migu:theme', lightCourt, { signal })
  host.addEventListener('migu:arena-turn', () => {
    shot.uniforms.age.value = 1
    align()
    lightCourt()
  }, { signal })
  host.addEventListener('migu:arena-hit', event => {
    const { x, y, dx, dy, type } = (event as CustomEvent<Hit>).detail
    const fx = shot.uniforms
    fx.source.value.set(x, y)
    fx.travel.value.set(dx, dy)
    fx.tint.value.set(moveColors[type] ?? 0xeaffff)
    fx.mode.value = type === 'Electric' ? 1 : ['Water', 'Ice', 'Flying'].includes(type) ? 2 : ['Fire', 'Dragon'].includes(type) ? 3 : 0
    fx.age.value = 0
    impact.color.copy(fx.tint.value)
    impact.position.set((x + dx - .5) * 12.5, 1.1, 0)
    invalidate()
  }, { signal })
  lightCourt()
  align()

  let sway = 0
  return (dt: number, elapsed: number) => {
    const fx = shot.uniforms
    const still = !dt && !elapsed
    sweep(elapsed)
    fx.age.value = still ? 1 : Math.min(1, fx.age.value + dt / .72)
    fx.aspect.value = camera.aspect
    fx.size.value = renderer.getPixelRatio()
    const peak = Math.exp(-(((fx.age.value - .48) * 8) ** 2))
    impact.intensity = peak * 21
    shot.particles.visible = fx.age.value < 1
    weather.uniforms.clock.value = elapsed
    weather.uniforms.size.value = fx.size.value
    const open = still ? 0 : Math.exp(-elapsed * 2.55)
    sway = still ? 0 : THREE.MathUtils.damp(sway, pointer.x * .72, 4, dt)
    camera.position.set(sway - 2.15 * open, 3.68 + 3.4 * open + peak * .18, 13.25 - peak * .62)
    camera.lookAt(0, 0, 0)
    // A fixed horizontal lens keeps the platforms under the two columns as the
    // battle log, field conditions and active roster change the stage height.
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(6.3 / (13.75 * camera.aspect)))
    camera.setViewOffset(camera.aspect, 1, 0, .5 - floor, camera.aspect, 1)
  }
}
