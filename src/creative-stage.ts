import './creative-stage.css'
import { attachRibbon } from './print-ribbon'

declare global {
  interface Window {
    MiguExperience?: {
      enabled(): boolean
      preview(element: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions): Animation | null
    }
  }
}

type Plate = { name: string; descriptor: string; index: string; image: string; href: string }
const species: Plate[] = [
  { name: 'Victini', descriptor: 'Psychic / Fire', index: '494', image: 'assets/art/494.webp', href: 'competitive.html?gen=8&species=victini' },
  { name: 'Dragonite', descriptor: 'Dragon / Flying', index: '149', image: 'assets/art/149.webp', href: 'competitive.html?gen=9&species=dragonite' },
  { name: 'Gengar', descriptor: 'Ghost / Poison', index: '094', image: 'assets/art/94.webp', href: 'competitive.html?gen=9&species=gengar' },
]
const sceneNames = ['Classic', 'Sakura', 'Snow', 'Night']
const scenes: Plate[] = sceneNames.map((name, i) => ({
  name: name + ' Miku', descriptor: 'Studio scenery', index: '0' + (i + 1),
  image: 'assets/miku/stage-' + name.toLowerCase() + '.webp', href: 'pokedex.html#miku-studio',
}))

function savedScene() {
  try {
    const selected = JSON.parse(localStorage.getItem('migudex-settings') || '{}')?.scene
    return Math.max(0, sceneNames.findIndex(name => name.toLowerCase() === selected))
  } catch { return 0 }
}

function mount(plate: HTMLElement) {
  const picture = plate.querySelector<HTMLImageElement>('.plate-image')!
  const name = plate.querySelector<HTMLElement>('.plate-name')!
  const types = plate.querySelector<HTMLElement>('.plate-types')!
  const index = plate.querySelector<HTMLElement>('.plate-index')!
  const catalog = plate.querySelector<HTMLElement>('.plate-catalog')!
  const link = plate.querySelector<HTMLAnchorElement>('.plate-open')!
  const steps = plate.querySelector<HTMLElement>('.plate-steps')!
  const canvas = plate.querySelector<HTMLCanvasElement>('.plate-ribbon')!
  const ribbon = 'ResizeObserver' in window && 'IntersectionObserver' in window ? attachRibbon(canvas) : null
  let miku = document.body.classList.contains('miku-colors')
  let position = miku ? savedScene() : 0
  let speciesPosition = 0

  function paint(transition = false) {
    const entry = (miku ? scenes : species)[position]
    plate.toggleAttribute('data-miku', miku)
    plate.setAttribute('aria-label', miku ? 'Featured Miku studio scene' : 'Featured Pokémon')
    name.textContent = entry.name
    types.textContent = entry.descriptor
    picture.alt = entry.name
    if (picture.getAttribute('src') !== entry.image) picture.src = entry.image
    index.textContent = entry.index
    const label = document.createElement('b')
    label.textContent = miku ? entry.index + ' / 04' : '№ ' + entry.index.padStart(4, '0')
    catalog.replaceChildren(miku ? 'Studio scene ' : 'National Pokédex ', label)
    link.href = entry.href
    link.textContent = miku ? 'Open studio ↗' : 'View builds ↗'
    link.setAttribute('aria-label', miku ? 'Open Miku studio' : 'View builds for ' + entry.name)
    ribbon?.select(position, miku)
    if (transition) window.MiguExperience?.preview(picture, [
      { opacity: .55, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' })
  }
  steps.addEventListener('click', event => {
    const button = event.target instanceof Element && event.target.closest<HTMLButtonElement>('button[data-plate-step]')
    if (!button) return
    const total = miku ? scenes.length : species.length
    position = (position + Number(button.dataset.plateStep) + total) % total
    if (!miku) speciesPosition = position
    paint(true)
  })
  document.addEventListener('migu:theme', () => {
    const selected = document.body.classList.contains('miku-colors')
    if (selected === miku) return
    miku = selected
    position = miku ? savedScene() : speciesPosition
    paint()
  })
  paint()
  steps.hidden = false
}

const feature = document.getElementById('feature-plate')
if (feature) mount(feature)
