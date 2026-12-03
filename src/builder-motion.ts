// The page renders its final composition in HTML. Only fetch GSAP when a
// visitor can actually see the stage and has enabled motion.
const stage = document.querySelector<HTMLElement>('.builder-duo')
if (stage) mountStage(stage)

function mountStage(stage: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let visible = false
  let played = false
  let revision = 0
  let timeline: gsap.core.Timeline | undefined

  function allowMotion() {
    return !document.hidden && !reduced.matches && !document.body.classList.contains('motion-off')
      && (window.MiguExperience?.enabled() ?? true)
  }

  async function update() {
    const ticket = ++revision
    if (!visible || !allowMotion()) {
      timeline?.revert()
      timeline = undefined
      return
    }
    if (played) return
    try {
      const { gsap } = await import('gsap')
      if (ticket !== revision || !visible || !allowMotion()) return
      played = true
      timeline = gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from(stage.querySelector('.builder-ribbon'), { xPercent: -6, opacity: .6, duration: .92 }, 0)
        .from(stage.querySelector('.builder-scout img'), { x: -19, y: 7, rotation: -5, duration: .74 }, .06)
        .from(stage.querySelector('.builder-lead img'), { x: 24, y: -9, rotation: 3, duration: .86 }, .14)
        .set(stage.querySelectorAll('.builder-ribbon, .builder-subject img'), { clearProps: 'transform,opacity' })
    } catch {
      // Optional artwork motion can fall back to the fully rendered static stage.
      played = true
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    void update()
  })
  observer.observe(stage)
  reduced.addEventListener('change', update)
  document.addEventListener('migu:motion', update)
  document.addEventListener('visibilitychange', update)
  window.addEventListener('pagehide', () => { visible = false; void update() })
  window.addEventListener('pageshow', () => { observer.unobserve(stage); observer.observe(stage) })
}
