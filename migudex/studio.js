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
    document.body.style.setProperty("--miku-scene-full", 'url("assets/miku/stage-' + scene + '.webp")');
    document.body.style.setProperty("--miku-scene-preview", 'url("assets/miku/preview/stage-' + scene + '.webp")');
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
function sparkBurst(element, count = 9) {
  if (!motionAllowed()) return;
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("span");
    spark.className = "hover-spark";
    spark.textContent = i % 2 ? "✧" : "✦";
    spark.setAttribute("aria-hidden", "true");
    spark.style.left = `${10 + Math.random() * 80}%`;
    spark.style.top = `${10 + Math.random() * 75}%`;
    element.append(spark);
    const x = (Math.random() - 0.5) * 100,
      y = -25 - Math.random() * 65;
    const effect = window.MiguExperience.animate(spark,
        [
          { opacity: 0, transform: "translate(0,0) scale(.2) rotate(0deg)" },
          { opacity: 1, offset: 0.25 },
          {
            opacity: 0,
            transform: `translate(${x}px,${y}px) scale(1.2) rotate(90deg)`,
          },
        ],
        { duration: 900, delay: i * 35, easing: "ease-out" },
      );
    if (effect) effect.finished.catch(() => {}).finally(() => spark.remove());
    else spark.remove();
  }
}
for (const element of document.querySelectorAll(
  ".brand, .feature-label, h1 em, #collection-title",
)) {
  element.addEventListener("pointerenter", () => sparkBurst(element));
  element.addEventListener("focus", () => sparkBurst(element));
}
