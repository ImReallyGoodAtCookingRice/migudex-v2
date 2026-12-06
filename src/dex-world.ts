import {
  Color, CylinderGeometry, DirectionalLight, HemisphereLight, InstancedMesh,
  MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D,
  OctahedronGeometry, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial,
  TorusGeometry, Vector2, WebGLRenderer,
} from 'three'

// Only the foil catches the moving studio light. The local portrait, including
// animated and shiny variants, stays at native resolution above the diorama.
function createDiorama(renderer: WebGLRenderer) {
  const scene = new Scene()
  const camera = new PerspectiveCamera(36, 1, .1, 18)
  camera.position.set(0, .74, 6.6)
  camera.lookAt(0, 0, 0)
  const light = new DirectionalLight(0xfffaf4, 3.5)
  const rim = new DirectionalLight(0xffffff, 3.8)
  rim.position.set(-3, 1.5, -2)
  scene.add(light, rim, new HemisphereLight(0xeaf4ff, 0x526398, 1.1))

  const primary = new Color()
  const secondary = new Color()
  const aim = new Vector2()
  const foil = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      primary: {value: primary}, secondary: {value: secondary},
      aim: {value: aim}, time: {value: 0},
    },
    vertexShader: `
      varying vec2 positionOnFoil;
      void main() {
        positionOnFoil = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 positionOnFoil;
      uniform vec3 primary, secondary;
      uniform vec2 aim;
      uniform float time;
      void main() {
        vec2 p = positionOnFoil;
        float r = length(p);
        float angle = atan(p.y, p.x) + time * .12;
        float aa = max(fwidth(r), .002);
        float fresnel = smoothstep(.39, .84, r);
        float glare = exp(-16.0 * pow(abs(dot(p, vec2(.81,.59)) - dot(aim,vec2(.44,.35))), 2.0));
        float groove = cos(39.0 * r + angle * 3.0 + aim.x);
        vec3 dye = mix(primary, secondary, .5 + .5 * sin(angle * 2.0 + aim.y));
        vec3 spectral = .5 + .5 * cos(vec3(0.,2.09,4.19) + 4.0*r + groove*.45 + angle);
        float edge = 1.0 - smoothstep(.003, .004 + aa, abs(r - .825));
        float marks = smoothstep(.845,.85,r) * (1.0 - smoothstep(.89,.90,r))
                    * smoothstep(.32,.82,cos(72.0*angle));
        float light = (.13 + .18 * glare + .04 * groove) * fresnel * (1.0-smoothstep(.79,.99,r));
        vec3 ink = mix(dye, spectral, .2 + glare*.25) + glare * .35;
        gl_FragColor = vec4(ink, light + (.52 + .28 * glare) * edge + .58 * marks);
        #include <colorspace_fragment>
      }`,
  })
  const dial = new Mesh(new PlaneGeometry(4.36, 4.36), foil)
  dial.position.set(0, .06, -.66)
  scene.add(dial)

  const metal = new MeshStandardMaterial({color: 0x2a3346, metalness: .58, roughness: .31})
  const base = new Mesh(new CylinderGeometry(1.48, 1.31, .105, 64), metal)
  base.position.y = -1.25
  scene.add(base)
  const inlay = new Mesh(new TorusGeometry(1.46, .023, 6, 72), new MeshBasicMaterial())
  inlay.position.y = -1.19
  inlay.rotation.x = Math.PI / 2
  scene.add(inlay)

  // Six long-cut crystals and their smaller fragments share a single draw.
  const glass = new MeshStandardMaterial({
    roughness: .18, metalness: .25, flatShading: true, emissiveIntensity: .16,
  })
  const stones = new InstancedMesh(new OctahedronGeometry(1), glass, 12)
  const stone = new Object3D()
  stones.frustumCulled = false
  scene.add(stones)

  function tint(stage: HTMLElement) {
    const style = getComputedStyle(stage)
    primary.set(style.getPropertyValue('--wash').trim())
    secondary.set(style.getPropertyValue('--wash-alt').trim())
    if (primary.equals(secondary)) secondary.offsetHSL(.103, .18, .04)
    rim.color.copy(secondary)
    inlay.material.color.copy(primary)
    glass.emissive.copy(primary)
    for (let i = 0; i < stones.count; i++) stones.setColorAt(i, i % 2 ? primary : secondary)
    stones.instanceColor!.needsUpdate = true
  }

  function draw(target: Vector2, dt: number, time: number) {
    if (dt) aim.lerp(target, 1 - Math.exp(-dt * 7))
    else aim.set(0, 0)
    light.position.set(aim.x * 5 + 1, 3.6 + aim.y * 3.2, 4)
    foil.uniforms.time.value = time
    dial.rotation.set(-aim.y * .22, aim.x * .26, 0)
    for (let i = 0; i < stones.count; i++) {
      const satellite = i >= 6
      const angle = (i % 6) * Math.PI / 3 + .26 + time * .13 + (satellite ? .17 : 0)
      const r = satellite ? 1.92 : 1.72
      const size = satellite ? .054 : .145
      const depth = Math.sin(2 * angle + .5) * .36
      stone.position.set(Math.cos(angle) * r + aim.x * depth, Math.sin(angle) * r * .84 + aim.y * depth, depth)
      stone.scale.set(size * .73, size * 1.45, size)
      stone.rotation.set(.22, time * .62 + i, angle - Math.PI / 2)
      stone.updateMatrix()
      stones.setMatrixAt(i, stone.matrix)
    }
    stones.instanceMatrix.needsUpdate = true
    renderer.render(scene, camera)
  }

  return {
    tint, draw,
    resize(width: number, height: number) {
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.zoom = Math.min(1, camera.aspect)
      camera.updateProjectionMatrix()
    },
    dispose() {
      stones.dispose()
      for (const mesh of [stones, base, inlay, dial]) {
        mesh.material.dispose()
        mesh.geometry.dispose()
      }
      renderer.dispose()
    },
  }
}

export function mount() {
  const grid = document.getElementById('grid')
  if (!grid) return
  const events = new AbortController()
  const {signal} = events
  const coarse = matchMedia('(hover: none)')
  const visible = new Set<HTMLElement>()
  const canvas = document.createElement('canvas')
  canvas.className = 'dex-world-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  const target = new Vector2()
  let world: ReturnType<typeof createDiorama> | undefined
  let active: HTMLElement | undefined
  let touched: HTMLElement | undefined
  let bounds: DOMRect | undefined
  let lost = false
  let last = 0
  let frame = 0
  let time = 0

  function paint(now: number) {
    frame = 0
    if (!active || !world || lost || document.hidden) return
    const moving = window.MiguExperience?.enabled() ?? false
    const dt = moving ? Math.min((now - last) / 1000, .05) : 0
    last = now
    time = moving ? time + dt : 0
    world.draw(target, dt, time)
    if (moving) frame = requestAnimationFrame(paint)
  }

  function invalidate() {
    if (active && !lost && !frame && !document.hidden) frame = requestAnimationFrame(paint)
  }

  const sizes = new ResizeObserver(() => {
    if (!active) return
    bounds = undefined
    world?.resize(active.clientWidth, active.clientHeight)
    invalidate()
  })

  function select(next?: HTMLElement) {
    if (next === active) return
    cancelAnimationFrame(frame)
    frame = 0
    sizes.disconnect()
    canvas.remove()
    active = undefined
    if (!next) return
    if (!world) {
      const gl = canvas.getContext('webgl2', {alpha: true, antialias: true, powerPreference: 'low-power'})
      if (!gl) return dispose()
      const renderer = new WebGLRenderer({canvas, context: gl, alpha: true})
      renderer.setPixelRatio(Math.min(devicePixelRatio, coarse.matches ? 1.25 : 1.6))
      world = createDiorama(renderer)
    }
    active = next
    target.set(0, 0)
    bounds = undefined
    world.tint(next)
    world.resize(next.clientWidth, next.clientHeight)
    next.append(canvas)
    sizes.observe(next)
    invalidate()
  }

  function stageFor(node: EventTarget | null) {
    if (!(node instanceof Element)) return
    return node.closest('.pokemon-card')?.querySelector<HTMLElement>('.card-stage') ?? undefined
  }

  function choose() {
    if (document.hidden || document.querySelector('dialog[open]')) return select()
    const focused = stageFor(document.activeElement)
    const hovered = coarse.matches ? touched : grid!.querySelector<HTMLElement>('.pokemon-card:hover .card-stage')
    const candidate = hovered && visible.has(hovered) ? hovered : focused
    if (candidate && visible.has(candidate)) select(candidate)
    else select(coarse.matches ? visible.values().next().value : undefined)
  }

  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const stage = entry.target as HTMLElement
      if (entry.intersectionRatio >= .32 && stage.isConnected) visible.add(stage)
      else visible.delete(stage)
    }
    choose()
  }, {threshold: .32})

  function observeCards() {
    visibility.disconnect()
    visible.clear()
    touched = undefined
    select()
    grid!.querySelectorAll('.card-stage').forEach(stage => visibility.observe(stage))
  }
  const cards = new MutationObserver(observeCards)
  cards.observe(grid, {childList: true})
  observeCards()
  grid.addEventListener('pointerover', choose, {signal})
  grid.addEventListener('pointerleave', choose, {signal})
  grid.addEventListener('pointerdown', event => {
    touched = stageFor(event.target)
    choose()
  }, {signal})
  grid.addEventListener('pointermove', event => {
    if (!active || event.pointerType === 'touch' || !window.MiguExperience?.enabled()) return
    bounds ??= active.getBoundingClientRect()
    target.set(
      MathUtils.clamp((event.clientX - bounds.left) * 2 / bounds.width - 1, -1, 1),
      MathUtils.clamp(1 - (event.clientY - bounds.top) * 2 / bounds.height, -1, 1),
    )
  }, {signal, passive: true})
  grid.addEventListener('focusin', event => {
    const stage = stageFor(event.target)
    if (stage && visible.has(stage)) select(stage)
  }, {signal})
  grid.addEventListener('focusout', () => queueMicrotask(choose), {signal})
  window.addEventListener('scroll', () => { bounds = undefined }, {signal, passive: true})
  document.addEventListener('visibilitychange', choose, {signal})
  document.addEventListener('toggle', choose, {signal, capture: true})
  document.addEventListener('migu:motion', invalidate, {signal})
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    lost = true
    canvas.hidden = true
  }, {signal})
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false
    canvas.hidden = false
    invalidate()
  }, {signal})

  function dispose() {
    events.abort()
    cards.disconnect()
    visibility.disconnect()
    select()
    world?.dispose()
  }
  window.addEventListener('pagehide', event => {
    if (event.persisted) select()
    else dispose()
  }, {signal})
  window.addEventListener('pageshow', choose, {signal})
}
