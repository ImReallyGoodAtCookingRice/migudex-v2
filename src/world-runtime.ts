import {
  ACESFilmicToneMapping, AnimationMixer, EquirectangularReflectionMapping,
  PerspectiveCamera, Scene, SRGBColorSpace, Texture, TextureLoader, Vector2, WebGLRenderer,
} from 'three'
import type { Mesh, Material } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

function release(scene: Scene) {
  const materials = new Set<Material>()
  const textures = new Set<Texture>()
  scene.traverse(object => {
    const mesh = object as Mesh
    mesh.geometry?.dispose()
    if (mesh.material) {
      for (const material of [mesh.material].flat()) materials.add(material)
    }
  })
  if (scene.environment) textures.add(scene.environment)
  for (const material of materials) {
    for (const value of Object.values(material)) if (value instanceof Texture) textures.add(value)
    material.dispose()
  }
  for (const texture of textures) {
    texture.dispose()
    const image = texture.image
    if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) image.close()
  }
  scene.clear()
}

export async function mount(host: HTMLElement) {
  const arena = host.classList.contains('battle-stage')
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', {alpha: true, antialias: true, powerPreference: 'low-power'})
  if (!gl) return

  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = info && /SwiftShader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const low = !!software || host.clientWidth < 650 || navigator.hardwareConcurrency <= 4
  const scene = new Scene()
  const camera = new PerspectiveCamera(30, 1, .1, 120)
  const renderer = new WebGLRenderer({canvas, context: gl, alpha: true, antialias: true})
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  const events = new AbortController()
  const {signal} = events
  const pointer = new Vector2()
  const resize = new ResizeObserver(measure)
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    invalidate()
  })
  let frame = 0
  let last = 0
  let elapsed = 0
  let active = true
  let visible = false
  let lost = false
  let update: ((dt: number, elapsed: number) => void) | undefined
  let mixer: AnimationMixer | undefined
  let width = 0
  let height = 0
  let rect: DOMRect | undefined
  let pixels = software ? 220000 : low ? 480000 : 1100000
  let slowFrames = 0
  let animated = window.MiguExperience?.enabled() ?? false

  function measure() {
    rect = undefined
    width = host.clientWidth
    height = host.clientHeight
    if (!width || !height) return
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    const ratio = Math.min(devicePixelRatio, low ? 1.2 : 1.7, Math.sqrt(pixels / (width * height)))
    renderer.setDrawingBufferSize(width, height, ratio)
    invalidate()
  }

  function invalidate() {
    if (!update || signal.aborted || lost || !active || !visible || document.hidden || !width || !height) {
      cancelAnimationFrame(frame)
      frame = last = 0
      return
    }
    if (!frame) frame = requestAnimationFrame(draw)
  }

  function draw(now: number) {
    frame = 0
    const interval = last ? now - last : 0
    if (last && animated && interval < (software ? 48 : low ? 31 : 15)) {
      invalidate()
      return
    }
    const dt = animated ? Math.min((interval || 16) / 1000, .08) : 0
    last = now
    elapsed = animated ? elapsed + dt : 0
    if (animated && interval > (software ? 85 : low ? 56 : 34)) slowFrames++
    else slowFrames = Math.max(0, slowFrames - 1)
    if (slowFrames > 12 && pixels > 155000) {
      pixels = Math.max(155000, pixels * .68)
      slowFrames = 0
      measure()
    }
    try {
      if (animated) mixer?.update(dt)
      else mixer?.setTime(0)
      update!(dt, elapsed)
      renderer.render(scene, camera)
    } catch (error) {
      dispose()
      console.warn('Unable to draw the 3D stage.', error)
      return
    }
    if (!host.classList.contains('world-ready')) {
      host.classList.add('world-ready')
      canvas.dataset.triangles = String(renderer.info.render.triangles)
      canvas.dataset.draws = String(renderer.info.render.calls)
    }
    host.dataset.worldMotion = animated ? 'running' : 'still'
    if (animated) invalidate()
  }

  function dispose() {
    if (signal.aborted) return
    events.abort()
    cancelAnimationFrame(frame)
    resize.disconnect()
    visibility.disconnect()
    host.classList.remove('world-ready')
    delete host.dataset.worldMotion
    mixer?.stopAllAction()
    release(scene)
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }

  window.addEventListener('pagehide', event => {
    if (!event.persisted) return dispose()
    active = false
    invalidate()
  }, {signal})
  window.addEventListener('pageshow', () => { active = true; measure() }, {signal})
  document.addEventListener('visibilitychange', invalidate, {signal})
  document.addEventListener('migu:motion', () => {
    animated = !!window.MiguExperience?.enabled()
    pointer.set(0, 0)
    last = 0
    invalidate()
  }, {signal})
  document.addEventListener('migu:theme', invalidate, {signal})
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    lost = true
    host.classList.remove('world-ready')
    invalidate()
  }, {signal})
  canvas.addEventListener('webglcontextrestored', () => { lost = false; measure() }, {signal})
  host.addEventListener('pointermove', event => {
    if (!animated || event.pointerType === 'touch') return
    rect ??= host.getBoundingClientRect()
    pointer.set(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height)
  }, {signal, passive: true})
  host.addEventListener('pointerleave', () => pointer.set(0, 0), {signal})
  window.addEventListener('scroll', () => { rect = undefined }, {signal, passive: true})
  const asset = arena ? 'arena' : 'observatory'
  const file = '/assets/worlds/' + asset + (low ? '-low' : '') + '.glb'
  try {
    const module = arena ? import('./arena') : import('./observatory')
    const request = await fetch(file, {signal: AbortSignal.any([signal, AbortSignal.timeout(12000)])})
    if (!request.ok) throw Error(file + ' returned ' + request.status)
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const model = await loader.parseAsync(await request.arrayBuffer(), '/assets/worlds/')
    scene.add(model.scene)
    if (signal.aborted) return release(scene)
    mixer = new AnimationMixer(model.scene)
    for (const clip of model.animations) mixer.clipAction(clip).play()
    const {create} = await module
    if (signal.aborted) return
    canvas.className = 'world-canvas'
    canvas.dataset.lod = low ? 'low' : 'full'
    canvas.setAttribute('aria-hidden', 'true')
    host.prepend(canvas)
    update = create({host, scene, model: model.scene, renderer, camera, low, signal, pointer, invalidate})
    resize.observe(host)
    visibility.observe(host)
    measure()
    if (!software) {
      new TextureLoader().load('/assets/worlds/moonlight.webp', texture => {
        if (signal.aborted) return texture.dispose()
        texture.mapping = EquirectangularReflectionMapping
        texture.colorSpace = SRGBColorSpace
        scene.environment = texture
        scene.environmentIntensity = .68
        invalidate()
      })
    }
  } catch (error) {
    dispose()
    throw error
  }
}
