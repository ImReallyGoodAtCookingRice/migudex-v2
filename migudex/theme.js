/* Read the player's palette before any visible page content is parsed. */
(() => {
  "use strict";
  const key = "migudex-settings";
  const legacy = "migudex-hub-theme";
  function settings() {
    try {
      const data = JSON.parse(localStorage.getItem(key));
      if (data && typeof data === "object" && !Array.isArray(data)) return data;
    } catch {}
    return {};
  }
  function preference() {
    const saved = settings().miku;
    if (typeof saved === "boolean") return saved;
    try { return localStorage.getItem(legacy) !== "victini"; }
    catch { return true; }
  }
  let miku;
  function reflect() {
    const button = document.querySelector("[data-theme-switch]");
    button?.setAttribute("aria-checked", String(miku));
    if (button) button.title = miku ? "Switch to Victini colors" : "Switch to Miku colors";
  }
  function set(next, persist = false) {
    if (persist) {
      try {
        localStorage.setItem(key, JSON.stringify({...settings(), miku: next}));
        localStorage.setItem(legacy, next ? "miku" : "victini");
      } catch {}
    }
    if (miku === next) return;
    miku = next;
    document.body.classList.toggle("miku-colors", miku);
    if (document.body.classList.contains("dex-page")) document.body.classList.toggle("miku-mode", miku);
    document.querySelector('meta[name="theme-color"]').content = miku ? "#090f20" : "#0d1113";
    reflect();
    document.dispatchEvent(new CustomEvent("migu:theme", {detail: {miku}}));
  }
  window.MiguTheme = {get miku() { return miku; }, set, settings};
  set(preference());
  document.addEventListener("DOMContentLoaded", reflect, {once: true});
  document.addEventListener("click", event => {
    if (!event.target.closest?.("[data-theme-switch]")) return;
    const next = !miku;
    const update = () => set(next, true);
    if (window.MiguExperience) window.MiguExperience.theme(update);
    else update();
  });
  window.addEventListener("storage", e => {
    if (!e.key || e.key === key || e.key === legacy) set(preference());
  });
  window.addEventListener("pageshow", e => { if (e.persisted) set(preference()); });
})();
