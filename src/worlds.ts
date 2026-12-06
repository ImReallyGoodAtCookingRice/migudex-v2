// Keep the interface and its illustrated fallback independent of WebGL and model I/O.
const stage = document.querySelector<HTMLElement>('.plate-surface, .builder-duo, #arena .battle-stage, #grid')
if (stage && 'IntersectionObserver' in window && 'WebGL2RenderingContext' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    observer.disconnect()
    const start = stage.id === 'grid'
      ? import('./dex-world').then(module => module.mount())
      : import('./world-runtime').then(module => module.mount(stage))
    start.catch(error => console.warn('Using the illustrated stage.', error))
  }, {rootMargin: '100px'})
  observer.observe(stage)
}
