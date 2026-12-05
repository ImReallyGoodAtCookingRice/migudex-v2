/* Resolve both legacy preference keys before the first visible page content. */
(() => {
  "use strict";
  const key = "migudex-settings";
  const legacy = "migudex-hub-theme";
  const scenes = [
    {id: "classic", name: "Classic", ground: "#090f20"},
    {id: "sakura", name: "Sakura", ground: "#1b121c"},
    {id: "snow", name: "Snow", ground: "#0b1925"},
    {id: "night", name: "Night", ground: "#111226"},
  ];
  const finishes = [
    {id: "solid", name: "Solid"},
    {id: "matte", name: "Matte grain"},
    {id: "moving", name: "Moving grain"},
  ];
  let miku, scene, finish, dialog, opener, encoreTimer;
  function settings() {
    try {
      const data = JSON.parse(localStorage.getItem(key));
      if (data && typeof data === "object" && !Array.isArray(data)) return data;
    } catch {}
    return {};
  }
  function read() {
    const saved = settings();
    // Only an explicitly saved switch carries an older user's preference.
    const choice = finishes.find(item => item.id === saved.backgroundFinish)?.id;
    applyFinish(choice || (saved.movingGrain === true ? "moving" : saved.movingGrain === false ? "matte" : "solid"));
    let mode = saved.miku;
    if (typeof mode !== "boolean") {
      try { mode = localStorage.getItem(legacy) !== "victini"; }
      catch { mode = true; }
    }
    apply(mode, scenes.find(item => item.id === saved.scene)?.id || "classic");
  }
  function reflect() {
    const toggle = document.querySelector("[data-theme-switch]");
    if (toggle) {
      toggle.setAttribute("aria-checked", String(miku));
      toggle.title = miku ? "Switch to Victini colors" : "Switch to Miku colors";
    }
    const trigger = document.querySelector(".site-header [data-open-studio]");
    const current = scenes.find(item => item.id === scene);
    if (trigger) {
      trigger.title = "Customize appearance · " + (miku ? current.name : "Victini") + " · " + finishes.find(item => item.id === finish).name;
      trigger.dataset.scene = scene;
    }
    dialog?.querySelectorAll("[data-studio-scene]").forEach(button => {
      button.setAttribute("aria-pressed", String(miku && button.dataset.studioScene === scene));
    });
    if (dialog) dialog.querySelector(".studio-current").textContent = miku ? current.name + " is active" : "Victini colors are active";
  }
  function applyFinish(choice) {
    if (finish === choice) return;
    finish = choice;
    document.body.dataset.backgroundFinish = choice;
    dialog?.querySelectorAll('input[name="background-finish"]').forEach(input => {
      input.checked = input.value === choice;
    });
    if (scene) reflect();
    document.dispatchEvent(new Event("migu:background"));
  }
  function setFinish(choice) {
    if (!finishes.some(item => item.id === choice)) return;
    try { localStorage.setItem(key, JSON.stringify({...settings(), backgroundFinish: choice})); } catch {}
    applyFinish(choice);
  }
  function apply(mode, choice, explicitChoice = false) {
    if (miku === mode && scene === choice && !explicitChoice) return;
    miku = mode;
    scene = choice;
    document.body.classList.toggle("miku-colors", miku);
    if (document.body.classList.contains("dex-page")) document.body.classList.toggle("miku-mode", miku);
    document.body.dataset.scene = scene;
    document.querySelector('meta[name="theme-color"]').content = miku ? scenes.find(item => item.id === scene).ground : "#0d1113";
    reflect();
    document.dispatchEvent(new CustomEvent("migu:theme", {detail: {miku, scene}}));
  }
  function persist(mode, choice) {
    try {
      const next = {...settings(), miku: mode};
      if (choice) next.scene = choice;
      localStorage.setItem(key, JSON.stringify(next));
      localStorage.setItem(legacy, mode ? "miku" : "victini");
    } catch {}
  }
  function set(mode, save = false) {
    if (save) persist(mode);
    apply(mode, scene);
  }
  function setScene(choice) {
    if (!scenes.some(item => item.id === choice)) return;
    persist(true, choice);
    // An explicit selection also restores a Home carousel browsing a different preview.
    apply(true, choice, true);
  }
  function sticker() {
    if (!dialog) return;
    const img = dialog.querySelector("#miku-encore img");
    const visible = dialog.open && !document.hidden;
    const pose = visible && encoreTimer ? "party" : "dance";
    const extension = visible && window.MiguExperience?.enabled() ? ".gif" : "-still.webp";
    const src = "assets/miku/" + pose + extension;
    if (img.getAttribute("src") !== src) img.src = src;
  }
  function closeStudio() {
    dialog.close();
    clearTimeout(encoreTimer);
    encoreTimer = 0;
    sticker();
  }
  function makeDialog() {
    dialog = document.createElement("dialog");
    dialog.id = "miku-studio";
    dialog.className = "scene-studio";
    dialog.setAttribute("aria-labelledby", "studio-title");
    dialog.innerHTML = `<header class="studio-panel-head"><div><h2 id="studio-title">Miku studio</h2>
        <p class="studio-current" role="status"></p></div>
        <button type="button" class="studio-close" aria-label="Close Miku studio"><svg class="ui-icon" aria-hidden="true"><use href="assets/ui-icons.svg#cross"></use></svg></button></header>
      <fieldset class="studio-finishes"><legend>Background</legend>
        <div class="studio-finish-choices">${finishes.map(item =>
          `<label class="studio-finish" data-finish="${item.id}">
            <input type="radio" name="background-finish" value="${item.id}" ${item.id === finish ? "checked" : ""}${item.id === "moving" ? ' aria-describedby="studio-grain-hint"' : ""}>
            <img src="assets/finishes/${item.id}.webp" alt="" width="64" height="64" decoding="async">
            <span>${item.name}</span></label>`).join("")}</div>
        <p id="studio-grain-hint" hidden></p></fieldset>
      <h3 class="studio-group-title" id="studio-scene-label">Miku scene</h3>
      <div class="studio-scenes studio-choices" role="group" aria-labelledby="studio-scene-label">${scenes.map(item =>
        `<button type="button" class="studio-choice" data-studio-scene="${item.id}" data-scene="${item.id}" aria-pressed="false">
          <img src="assets/miku/preview/stage-${item.id}.webp" alt="" width="240" height="142" decoding="async">
          <span class="scene-caption">${item.name}<svg class="ui-icon" aria-hidden="true"><use href="assets/ui-icons.svg#check"></use></svg></span></button>`).join("")}</div>
      <div class="studio-controls"><button type="button" id="miku-encore"><img class="sticker-image" alt="" src="assets/miku/dance-still.webp" width="38" height="38"><span>Encore!</span></button>
        <button type="button" class="studio-done">Done</button></div>`;
    document.body.append(dialog);
    dialog.addEventListener("change", event => {
      if (event.target.matches('input[name="background-finish"]:checked')) setFinish(event.target.value);
    });
    dialog.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (button?.matches(".studio-close, .studio-done")) closeStudio();
      else if (button?.hasAttribute("data-studio-scene")) setScene(button.dataset.studioScene);
      else if (button?.id === "miku-encore") {
        clearTimeout(encoreTimer);
        encoreTimer = setTimeout(() => { encoreTimer = 0; sticker(); }, 3500);
        sticker();
        if (window.MiguExperience?.enabled()) {
          const rect = button.getBoundingClientRect();
          window.MiguExperience.burst(rect.x + rect.width / 2, rect.y + rect.height / 2);
        }
      } else if (event.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) closeStudio();
      }
    });
    dialog.addEventListener("cancel", event => {
      event.preventDefault();
      closeStudio();
    });
    dialog.addEventListener("close", () => {
      if (dialog.open) return;
      clearTimeout(encoreTimer);
      encoreTimer = 0;
      sticker();
      if (opener?.isConnected) opener.focus({preventScroll: true});
      opener = null;
    });
    document.addEventListener("visibilitychange", sticker);
    document.addEventListener("migu:motion", sticker);
  }
  function openStudio(from, preview) {
    if (!dialog) makeDialog();
    if (dialog.open) return;
    opener = from?.focus ? from : document.activeElement;
    reflect();
    document.dispatchEvent(new Event("migu:studioopen"));
    dialog.showModal();
    const initial = scenes.some(item => item.id === preview)
      ? dialog.querySelector(`[data-studio-scene="${preview}"]`)
      : dialog.querySelector('input[name="background-finish"]:checked');
    initial.focus({preventScroll: true});
    sticker();
  }
  window.MiguTheme = {get miku() { return miku; }, get scene() { return scene; }, scenes, set, setScene, openStudio, settings};
  read();
  document.addEventListener("DOMContentLoaded", reflect, {once: true});
  document.addEventListener("click", event => {
    const trigger = event.target.closest?.("[data-open-studio]");
    if (trigger) { openStudio(trigger); return; }
    if (event.target.closest?.("[data-theme-switch]")) set(!miku, true);
  });
  window.addEventListener("storage", e => { if (!e.key || e.key === key || e.key === legacy) read(); });
  window.addEventListener("pageshow", e => { if (e.persisted) read(); });
})();
