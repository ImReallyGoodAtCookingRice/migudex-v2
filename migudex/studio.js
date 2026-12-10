/* Prasant Baral | Miku studio */
(() => {
  const theme = window.MiguTheme;
  const strip = document.querySelector(".dex-scene-strip");
  const option = document.querySelector("#dex-scene-option");
  for (const {id, name} of theme.scenes) {
    const button = option.content.firstElementChild.cloneNode(true);
    button.dataset.stageScene = id;
    button.setAttribute("aria-label", "Use " + name + " Miku scene");
    button.querySelector("strong").textContent = name;
    button.addEventListener("click", () => theme.setScene(id));
    strip.append(button);
  }

  function loadPortraits() {
    for (const button of strip.children) {
      button.querySelector("img").src = "assets/miku/preview/stage-" + button.dataset.stageScene + ".webp";
    }
  }
  // Leave bandwidth for the collection until these four portraits approach the viewport.
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        loadPortraits();
      }
    }, {rootMargin: "240px"});
    observer.observe(strip);
  } else {
    loadPortraits();
  }

  function syncStudio() {
    const scene = theme.scene;
    for (const button of strip.children) {
      button.setAttribute("aria-pressed", String(theme.miku && button.dataset.stageScene === scene));
    }
  }
  function openLinkedStudio() {
    if (location.hash === "#miku-studio") theme.openStudio(document.querySelector(".site-header [data-open-studio]"));
  }
  document.addEventListener("migu:theme", syncStudio);
  window.addEventListener("hashchange", openLinkedStudio);
  syncStudio();
  openLinkedStudio();
})();
