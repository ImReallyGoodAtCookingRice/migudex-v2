import './creative-stage.css'

declare global {
  interface Window {
    MiguTheme: {
      readonly scene: string
      readonly scenes: ReadonlyArray<{id: string; name: string}>
      openStudio(opener: HTMLElement, preview?: string): void
    }
    MiguExperience?: {
      enabled(): boolean
      animate(element: Element, frames: Keyframe[], options: KeyframeAnimationOptions): Animation | null
    }
  }
}

type Plate = { name: string; descriptor: string; index: string; image: string; href: string }
const species: Plate[] = [
  { name: 'Victini', descriptor: 'Psychic / Fire', index: '494', image: 'assets/art/494.webp', href: 'competitive.html?gen=8&species=victini' },
  { name: 'Dragonite', descriptor: 'Dragon / Flying', index: '149', image: 'assets/art/149.webp', href: 'competitive.html?gen=9&species=dragonite' },
  { name: 'Gengar', descriptor: 'Ghost / Poison', index: '094', image: 'assets/art/94.webp', href: 'competitive.html?gen=9&species=gengar' },
]
const studioScenes = window.MiguTheme.scenes
const scenes: Plate[] = studioScenes.map(({id, name}, i) => ({
  name: name + ' Miku', descriptor: 'Studio scenery', index: '0' + (i + 1),
  image: 'assets/miku/stage-' + id + '.webp', href: 'pokedex.html#miku-studio',
}))

function savedScene() {
  return Math.max(0, studioScenes.findIndex(scene => scene.id === window.MiguTheme.scene))
}

function mount(plate: HTMLElement) {
  const picture = plate.querySelector<HTMLImageElement>('.plate-image')!
  const frame = plate.querySelector<HTMLPictureElement>('.plate-portrait picture')!
  const [phoneSource, wideSource] = frame.querySelectorAll('source')
  const surface = plate.querySelector<HTMLElement>('.plate-surface')!
  const light = plate.querySelector<HTMLElement>('.plate-light')!
  const name = plate.querySelector<HTMLElement>('.plate-name')!
  const types = plate.querySelector<HTMLElement>('.plate-types')!
  const count = plate.querySelector<HTMLElement>('.plate-count')!
  const announcement = plate.querySelector<HTMLElement>('.plate-position')!
  const status = plate.querySelector<HTMLElement>('.plate-status')!
  const catalog = plate.querySelector<HTMLElement>('.plate-catalog')!
  const link = plate.querySelector<HTMLAnchorElement>('.plate-open')!
  const arrow = link.querySelector('svg')!
  const steps = plate.querySelector<HTMLElement>('.plate-steps')!
  let miku = document.body.classList.contains('miku-colors')
  let position = miku ? savedScene() : 0
  let speciesPosition = 0
  let revision = 0
  let displayed = miku ? scenes[position] : species[0]
  let prepared: { src: string; ready: Promise<HTMLImageElement> } | undefined
  let crossing: { effects: Animation[]; settled: Promise<void> } | undefined

  // Keep one decoded neighbour. A slow request can fill the browser's cache,
  // but its result may only update the stage while it is the latest selection.
  function prepare(src: string) {
    if (prepared?.src === src) return prepared.ready
    const image = new Image()
    image.decoding = 'async'
    image.src = src
    const ready = image.decode().then(() => image).catch((error: unknown) => {
      if (prepared?.ready === ready) prepared = undefined
      throw error
    })
    prepared = { src, ready }
    return ready
  }

  function settleMotion() {
    crossing?.effects.forEach(animation => animation.cancel())
  }
  document.addEventListener('migu:motion', () => {
    if (!window.MiguExperience?.enabled()) settleMotion()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) settleMotion()
  })
  window.addEventListener('pagehide', settleMotion)

  function crossfade(outgoing: HTMLImageElement, oldTone: string, direction: number) {
    const oldLight = light.cloneNode(false) as HTMLElement
    oldLight.dataset.tone = oldTone
    light.after(oldLight)
    outgoing.className = 'plate-image-outgoing'
    outgoing.alt = ''
    outgoing.setAttribute('aria-hidden', 'true')
    frame.before(outgoing)
    const offset = direction * 14
    const timing = { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }
    const motion = window.MiguExperience!
    const effects = [
      motion.animate(oldLight, [{ opacity: 1 }, { opacity: 0 }], { ...timing, fill: 'forwards' }),
      motion.animate(light, [{ opacity: 0 }, { opacity: 1 }], timing),
      motion.animate(outgoing, [{ opacity: 1, transform: 'none' },
        { opacity: 0, transform: 'translateX(' + (-offset) + 'px)' }], { ...timing, fill: 'forwards' }),
      motion.animate(picture, [{ opacity: 0, transform: 'translateX(' + offset + 'px)' },
        { opacity: 1, transform: 'none' }], timing),
    ].filter((animation): animation is Animation => !!animation)
    const settled = Promise.allSettled(effects.map(animation => animation.finished)).then(() => {
      outgoing.remove()
      oldLight.remove()
      effects.forEach(animation => animation.cancel())
      if (crossing?.effects === effects) crossing = undefined
    })
    crossing = { effects, settled }
  }

  async function show(direction = 0) {
    const request = ++revision
    const entries = miku ? scenes : species
    const entry = entries[position]
    status.textContent = ''
    const phoneImage = miku ? entry.image.replace('miku/', 'miku/preview/') : entry.image
    const wanted = matchMedia('(max-width: 600px)').matches ? phoneImage : entry.image
    try {
      if (picture.getAttribute('src') !== entry.image && wideSource.getAttribute('srcset') !== entry.image)
        await prepare(wanted)
    } catch {
      if (request === revision) status.textContent = 'Couldn’t load ' + entry.name + '. Showing ' + displayed.name + '.'
      return
    }
    if (request !== revision) return
    if (crossing && displayed !== entry) {
      // Finish the existing blend from its current position. Rapid taps coalesce
      // into the newest decoded target without blank frames or stacked ghosts.
      const previous = crossing
      previous.effects.forEach(animation => animation.updatePlaybackRate(3))
      await previous.settled
      if (request !== revision) return
    }
    const outgoing = direction && displayed !== entry && picture.complete && picture.naturalWidth &&
      window.MiguExperience?.enabled() && !document.hidden ? picture.cloneNode(false) as HTMLImageElement : null
    if (outgoing) outgoing.src = picture.currentSrc
    const oldTone = light.dataset.tone || 'victini'
    const tone = miku ? studioScenes[position].id : entry.name.toLowerCase()
    displayed = entry
    plate.toggleAttribute('data-miku', miku)
    if (miku) delete plate.dataset.subject
    else plate.dataset.subject = tone
    light.dataset.tone = tone
    plate.dataset.tone = tone
    plate.setAttribute('aria-label', miku ? 'Featured Miku studio scene' : 'Featured Pokémon')
    name.textContent = entry.name
    types.textContent = entry.descriptor
    announcement.textContent = (position + 1) + ' of ' + entries.length
    count.textContent = String(position + 1).padStart(2, '0') + ' / ' + String(entries.length).padStart(2, '0')
    picture.alt = entry.name
    phoneSource.srcset = phoneImage
    wideSource.srcset = entry.image
    if (picture.getAttribute('src') !== entry.image) picture.src = entry.image
    if (miku) {
      catalog.textContent = 'Miku studio'
    } else {
      const label = document.createElement('b')
      label.textContent = '№ ' + entry.index.padStart(4, '0')
      const source = document.createElement('span')
      source.className = 'catalog-source'
      source.textContent = 'National Pokédex '
      catalog.replaceChildren(source, label)
    }
    link.href = entry.href
    link.replaceChildren(document.createTextNode(miku ? 'Open studio ' : 'View builds '), arrow.cloneNode(true))
    link.setAttribute('aria-label', miku ? 'Open studio for ' + entry.name : 'View builds for ' + entry.name)
    if (outgoing) crossfade(outgoing, oldTone, direction)
    picture.decode().catch(() => {
      if (request === revision) status.textContent = entry.name + ' artwork is unavailable.'
    })
  }

  // Only spend bandwidth on another illustration when the player approaches a
  // carousel control. Loading every studio scene delayed the first portrait.
  function prepareChoice(event: Event) {
    const button = event.target instanceof Element && event.target.closest<HTMLButtonElement>('[data-plate-step]')
    if (!button) return
    const entries = miku ? scenes : species
    const next = entries[(position + Number(button.dataset.plateStep) + entries.length) % entries.length]
    const src = miku && matchMedia('(max-width: 600px)').matches
      ? next.image.replace('miku/', 'miku/preview/') : next.image
    void prepare(src).catch(() => {})
  }
  steps.addEventListener('pointerover', prepareChoice)
  steps.addEventListener('focusin', prepareChoice)

  function move(direction: number) {
    const total = miku ? scenes.length : species.length
    position = (position + direction + total) % total
    if (!miku) speciesPosition = position
    void show(direction)
  }
  steps.addEventListener('click', event => {
    const button = event.target instanceof Element && event.target.closest<HTMLButtonElement>('button[data-plate-step]')
    if (button) move(Number(button.dataset.plateStep))
  })
  steps.addEventListener('keydown', event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    move(event.key === 'ArrowRight' ? 1 : -1)
  })

  let touch: { id: number; x: number; y: number } | null = null
  surface.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') return
    if (!event.isPrimary || (event.target instanceof Element && event.target.closest('a, button'))) { touch = null; return }
    touch = { id: event.pointerId, x: event.clientX, y: event.clientY }
  })
  surface.addEventListener('pointercancel', () => { touch = null })
  surface.addEventListener('pointerup', event => {
    if (!touch || event.pointerId !== touch.id) return
    const dx = event.clientX - touch.x, dy = event.clientY - touch.y
    touch = null
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.6) move(dx < 0 ? 1 : -1)
  })
  link.addEventListener('click', event => {
    if (!miku || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    window.MiguTheme.openStudio(link, plate.dataset.tone)
  })
  document.addEventListener('migu:theme', () => {
    const selected = document.body.classList.contains('miku-colors')
    settleMotion()
    miku = selected
    position = miku ? savedScene() : speciesPosition
    void show()
  })
  void show()
  steps.hidden = false
}

const feature = document.getElementById('feature-plate')
if (feature) mount(feature)
