/* Prasant Baral | Shared motion preferences and cinematic interactions */
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const body = document.body;
  const root = document.documentElement;
  const effects = new Set();
  let lastEnabled;

  function settings(key) {
    try { return JSON.parse(localStorage.getItem(key) || "{}") || {}; }
    catch { return {}; }
  }
  function readMotionSettings() {
    const saved = settings("migudex-settings");
    return {
      disabled: typeof saved.disableAnimations === "boolean" ? saved.disableAnimations : settings("migudex-effects-v1").disabled === true,
    };
  }
  let {disabled} = readMotionSettings();
  let pageActive = true;
  const enabled = () => !disabled && !reduced.matches && !body.classList.contains("motion-off");
  const header = document.querySelector(".hub-header, .topbar");
  const tools = document.createElement("div");
  tools.className = "experience-tools";
  tools.innerHTML = '<button class="experience-motion" type="button"><span class="motion-symbol" aria-hidden="true"></span><span class="motion-label">Motion</span></button>';
  (header?.querySelector(".home-tools") || header)?.append(tools);
  const motionButton = tools.querySelector("button");
  const box = document.querySelector("#disable-animations");
  const atmosphere = document.createElement("div");
  atmosphere.className = "experience-atmosphere";
  atmosphere.setAttribute("aria-hidden", "true");
  body.prepend(atmosphere);

  function syncGrain() {
    const paused = !pageActive || document.hidden;
    const movingGrain = body.dataset.backgroundFinish === "moving";
    atmosphere.toggleAttribute("data-paused", paused);
    atmosphere.toggleAttribute("data-grain-running", movingGrain && enabled() && !paused);

    const hint = document.getElementById("studio-grain-hint");
    if (!hint) return;
    let message = "";
    if (movingGrain && !enabled()) {
      message = reduced.matches ? "Paused by your device's reduced motion setting." : "Paused while Motion is off.";
    }
    hint.hidden = !message;
    if (hint.textContent !== message) hint.textContent = message;
  }
  document.addEventListener("migu:background", syncGrain);
  function restoreMotionSettings() {
    const saved = readMotionSettings();
    if (disabled !== saved.disabled) {
      disabled = saved.disabled;
      body.classList.toggle("motion-off", disabled);
    }
    sync();
  }
  document.addEventListener("visibilitychange", syncGrain);
  window.addEventListener("pagehide", () => {
    pageActive = false;
    syncGrain();
  });
  window.addEventListener("pageshow", event => {
    pageActive = true;
    if (event.persisted) restoreMotionSettings();
    else syncGrain();
  });
  window.addEventListener("storage", event => {
    if (!event.key || event.key === "migudex-settings" || event.key === "migudex-effects-v1") restoreMotionSettings();
  });

  function animate(element, frames, options) {
    if (!enabled() || !element?.animate) return null;
    const animation = element.animate(frames, options);
    effects.add(animation);
    animation.finished.catch(() => {}).finally(() => effects.delete(animation));
    return animation;
  }

  function sparkBurst(element, count = 9) {
    if (!enabled()) return;
    for (let i = 0; i < count; i++) {
      const spark = document.createElement("span");
      spark.className = "hover-spark";
      spark.textContent = i % 2 ? "\u2726" : "\u2727";
      spark.setAttribute("aria-hidden", "true");
      spark.style.left = `${10 + Math.random() * 80}%`;
      spark.style.top = `${10 + Math.random() * 75}%`;
      element.append(spark);
      const x = (Math.random() - 0.5) * 100,
        y = -25 - Math.random() * 65;
      const effect = animate(spark,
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
  for (const element of document.querySelectorAll(".site-header :is(.brand, .hub-brand), .dex-page :is(footer .brand, .feature-label, h1 em, #collection-title)")) {
    element.addEventListener("pointerenter", event => { if (event.pointerType !== "touch") sparkBurst(element); });
    element.addEventListener("focus", () => { if (element.matches(":focus-visible")) sparkBurst(element); });
  }

  // A field preview owns one animation per element. Offscreen and background tabs
  // freeze the timeline; the DOM always contains the committed final values.
  const previews = new Map();
  function updatePreview(element, record) {
    if (document.hidden || !record.visible) record.animation.pause();
    else record.animation.play();
  }
  const visibility = window.IntersectionObserver && new IntersectionObserver(entries => {
    for (const entry of entries) {
      const record = previews.get(entry.target);
      if (record && !entry.target.isConnected) { record.animation.cancel(); continue; }
      if (record) {
        record.visible = entry.isIntersecting;
        updatePreview(entry.target, record);
      }
    }
  });
  document.addEventListener("visibilitychange", () => {
    for (const [element, record] of previews) updatePreview(element, record);
  });
  function preview(element, frames, options) {
    for (const [target, record] of previews) if (!target.isConnected) record.animation.cancel();
    previews.get(element)?.animation.cancel();
    const animation = animate(element, frames, options);
    if (!animation) return null;
    const record = { animation, visible: true };
    previews.set(element, record);
    visibility?.observe(element);
    if (document.hidden) animation.pause();
    animation.finished.catch(() => {}).finally(() => {
      if (previews.get(element) === record) {
        visibility?.unobserve(element);
        previews.delete(element);
      }
    });
    return animation;
  }

  function sync() {
    const on = enabled();
    root.classList.toggle("experience-still", !on);
    motionButton.setAttribute("aria-pressed", String(on));
    motionButton.disabled = reduced.matches;
    motionButton.title = reduced.matches ? "System reduced motion is on" : on ? "Turn motion off" : "Turn motion on";
    motionButton.setAttribute("aria-label", motionButton.title);
    if (box) box.checked = disabled;
    syncGrain();
    if (lastEnabled !== on) {
      lastEnabled = on;
      if (!on) {
        effects.forEach(animation => animation.cancel());
      }
      document.dispatchEvent(new CustomEvent("migu:motion", { detail: { enabled: on, disabled } }));
    }
  }
  function setMotion(value) {
    disabled = value;
    body.classList.toggle("motion-off", disabled);
    try {
      localStorage.setItem("migudex-effects-v1", JSON.stringify({ disabled }));
      localStorage.setItem("migudex-settings", JSON.stringify({ ...settings("migudex-settings"), disableAnimations: disabled }));
    } catch {}
    sync();
  }
  body.classList.toggle("motion-off", disabled || body.classList.contains("motion-off"));
  motionButton.addEventListener("click", () => setMotion(enabled()));
  box?.addEventListener("change", () => setMotion(box.checked));
  reduced.addEventListener("change", sync);
  new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ["class"] });

  const progress = document.createElement("div");
  progress.className = "experience-progress";
  progress.setAttribute("aria-hidden", "true");
  body.append(progress);
  // A scene supplies the timeline; the moving layer never supplies its geometry.
  // Controls, the species portrait and its caption keep their actual hit boxes.
  const scenes = Array.from(document.querySelectorAll("[data-scroll-scene]"));
  const nativeTimeline = CSS.supports("view-timeline-name: --migu-scene") &&
    CSS.supports("animation-timeline: --migu-scene");
  const measuredScenes = nativeTimeline ? [] : scenes.map(scene => ({
    scene, layers: scene.querySelectorAll("[data-scroll-layer]"), start: 0, span: 1, offset: null,
  }));
  if (scenes.length) root.dataset.scrollDriver = nativeTimeline ? "native" : "measured";

  // Reveal once on entry. Until then content is already legible and focusable.
  if (window.IntersectionObserver && document.querySelector("[data-scroll-reveal]")) {
    const arrivals = new WeakMap();
    const easing = "cubic-bezier(.2,.8,.2,1)";
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (!entry.target.matches(":focus-within") && !document.hidden) {
          const animation = animate(entry.target,
            [{ opacity: .82, translate: "0 10px" }, { opacity: 1, translate: "0 0" }],
            { duration: 320, easing });
          if (animation) arrivals.set(entry.target, animation);
        }
      }
    });
    document.querySelectorAll("[data-scroll-reveal]").forEach(element => observer.observe(element));
    document.addEventListener("focusin", event => {
      const section = event.target.closest?.("[data-scroll-reveal]");
      if (section) arrivals.get(section)?.cancel();
    });
  }
  let scrollFrame = 0, maxScroll = 0;
  function updateScroll() {
    scrollFrame = 0;
    const top = window.scrollY;
    progress.style.scale = `${maxScroll > 0 ? Math.min(1, top / maxScroll) : 0} 1`;
    body.classList.toggle("has-scrolled", top > 18);
    if (!measuredScenes.length || document.hidden || !enabled()) return;
    for (const record of measuredScenes) {
      const fraction = Math.min(1, Math.max(0, (top - record.start) / record.span));
      const offset = (24 * fraction - 12).toFixed(2);
      if (record.offset === offset) continue;
      record.offset = offset;
      record.layers.forEach(layer => layer.style.setProperty("--scene-y", offset + "px"));
    }
  }
  function measure() {
    const viewport = window.innerHeight;
    const top = window.scrollY;
    maxScroll = root.scrollHeight - viewport;
    for (const record of measuredScenes) {
      const bounds = record.scene.getBoundingClientRect();
      record.start = top + bounds.top - viewport;
      record.span = viewport + bounds.height;
    }
    surface = null;
    updateScroll();
  }
  let surface = null, rect, x, y, pointerFrame = 0;
  const pointerSelector = "[data-depth], #collection-title, .profile-card";
  document.addEventListener("pointermove", event => {
    if (!enabled() || !fine.matches || event.pointerType === "touch") return;
    const next = event.target.closest?.(pointerSelector);
    if (surface !== next) {
      if (surface) { surface.style.removeProperty("--art-tilt-x"); surface.style.removeProperty("--art-tilt-y"); }
      surface = next;
      rect = next?.getBoundingClientRect();
    }
    if (!surface || !rect.width || !rect.height) return;
    x = (event.clientX - rect.left) / rect.width;
    y = (event.clientY - rect.top) / rect.height;
    if (!pointerFrame) pointerFrame = requestAnimationFrame(() => {
      pointerFrame = 0;
      if (!surface || !enabled()) return;
      surface.style.setProperty("--mx", `${x * 100}%`);
      surface.style.setProperty("--my", `${y * 100}%`);
      surface.style.setProperty("--art-tilt-x", `${(y - .5) * -6}deg`);
      surface.style.setProperty("--art-tilt-y", `${(x - .5) * 7}deg`);
    });
  }, { passive: true });
  window.addEventListener("scroll", () => {
    surface = null;
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
  }, { passive: true });
  window.addEventListener("resize", measure, { passive: true });
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    measuredScenes.forEach(record => observer.observe(record.scene));
  }
  if (measuredScenes.length) {
    document.addEventListener("migu:motion", updateScroll);
    document.addEventListener("visibilitychange", updateScroll);
    window.addEventListener("pageshow", measure);
  }

  function burst(x, y) {
    if (!enabled()) return;
    const ring = document.createElement("i");
    ring.className = "experience-ripple";
    ring.setAttribute("aria-hidden", "true");
    ring.style.left = x + "px";
    ring.style.top = y + "px";
    body.append(ring);
    const ripple = animate(ring, [{ opacity: .65, scale: .4 }, { opacity: 0, scale: 2 }], { duration: 300, easing: "ease-out" });
    if (ripple) ripple.finished.catch(() => {}).finally(() => ring.remove());
    else ring.remove();
  }
  document.addEventListener("click", event => {
    if (!body.classList.contains("home-cinematic") && event.detail && event.target.closest?.("button:not(:disabled), a[href], summary") && !tools.contains(event.target))
      burst(event.clientX, event.clientY);
  });
  document.addEventListener("migu:studioopen", syncGrain);
  document.addEventListener("toggle", event => {
    if (event.target instanceof HTMLDialogElement && event.target.open)
      animate(event.target, [{ opacity: .4, translate: "0 8px" }, { opacity: 1, translate: "0 0" }], { duration: 180 });
  }, true);


  // Restore only the old effects, not the old palette state or navigation.
  const ribbonFields = new Map();
  let ribbonMotion, portalMotion, portalInFlight = false;

  function lightField(miku) {
    if (!window.Worker || !window.OffscreenCanvas) return Promise.resolve(null);
    if (!ribbonFields.has(miku)) ribbonFields.set(miku, new Promise(resolve => {
      let worker;
      try { worker = new Worker("theme-ribbon-worker.js"); }
      catch { resolve(null); return; }
      const finish = bitmap => {
        clearTimeout(deadline);
        worker.terminate();
        resolve(bitmap);
      };
      const deadline = setTimeout(() => finish(null), 1800);
      worker.onmessage = event => finish(event.data);
      worker.onerror = () => finish(null);
      worker.postMessage(miku);
    }));
    return ribbonFields.get(miku);
  }

  function ribbon(next) {
    const band = document.createElement("div");
    band.className = "theme-ribbon";
    band.setAttribute("aria-hidden", "true");
    body.append(band);
    const motion = animate(band, [
      {opacity: 0, transform: "translate3d(-34%,11%,0) rotate(-10deg)"},
      {opacity: .86, offset: .35},
      {opacity: 0, transform: "translate3d(32%,-12%,0) rotate(-5deg)"}
    ], {duration: 470, easing: "cubic-bezier(.18,.56,.33,1)"});
    if (!motion) { band.remove(); return; }
    ribbonMotion = motion;
    motion.finished.catch(() => {}).finally(() => {
      band.remove();
      if (ribbonMotion === motion) ribbonMotion = null;
    });
    lightField(next).then(image => {
      if (!image || !band.isConnected || ribbonMotion !== motion || motion.currentTime > 150) return;
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(image, 0, 0);
      band.append(canvas);
    });
  }

  // Give the selected portrait a short chance to decode under the covered
  // frame. Unrelated pages, missing art, and reduced motion never block a switch.
  function settlePortrait(next) {
    const img = document.querySelector(".plate-image, #hero-image");
    if (!img) return Promise.resolve();
    const expected = next ? "stage-" + window.MiguTheme.scene + ".webp" : "/494.webp";
    return new Promise(resolve => {
      const finish = () => { observer.disconnect(); clearTimeout(deadline); resolve(); };
      function check() {
        if (img.getAttribute("src")?.endsWith(expected)) img.decode().then(finish, finish);
      }
      const observer = new MutationObserver(check);
      const deadline = setTimeout(finish, 250);
      observer.observe(img, {attributes: true, attributeFilter: ["src"]});
      check();
    });
  }

  async function switchPalette(style, next, button, change) {
    if (portalInFlight) return;
    ribbonMotion?.cancel();
    if (!enabled() || document.hidden || style === "none") { change(); return; }
    if (style !== "portal") { change(); ribbon(next); return; }
    portalInFlight = true;
    button.setAttribute("aria-busy", "true");
    const overlay = document.createElement("div");
    overlay.id = "theme-transition";
    overlay.className = "transition-active" + (next ? "" : " to-victini");
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML = '<div class="transition-slice slice-a"></div><div class="transition-slice slice-b"></div><div class="transition-ring"></div><img src="assets/miku/miku-logo.svg" alt=""><div class="transition-streaks"></div>';
    const rect = button.getBoundingClientRect();
    const origin = (rect.left + rect.width / 2) + "px " + (rect.top + rect.height / 2) + "px";
    overlay.style.clipPath = "circle(0px at " + origin + ")";
    body.append(overlay);
    let applied = false;
    function commit() { if (!applied) { applied = true; change(); } }
    try {
      portalMotion = animate(overlay, [
        { clipPath: "circle(0px at " + origin + ")", opacity: 1 },
        { clipPath: "circle(" + Math.hypot(innerWidth, innerHeight) + "px at " + origin + ")", opacity: 1 },
      ], {duration: 380, easing: "ease-in-out", fill: "forwards"});
      if (!portalMotion) return;
      await portalMotion.finished;
      commit();
      await settlePortrait(next);
      if (document.hidden || !enabled() || !overlay.isConnected) return;
      portalMotion = animate(overlay, [
        { opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.06)" },
      ], {duration: 300, easing: "ease-out", fill: "forwards"});
      await portalMotion?.finished;
    } catch {
      // The finally block commits even when the user disables motion mid-wipe.
    } finally {
      commit();
      overlay.getAnimations().forEach(animation => animation.cancel());
      overlay.remove();
      portalMotion = null;
      button.removeAttribute("aria-busy");
      portalInFlight = false;
    }
  }

  function hidePaletteEffects() {
    ribbonMotion?.cancel();
    portalMotion?.cancel();
    document.getElementById("theme-transition")?.remove();
  }
  window.addEventListener("pagehide", hidePaletteEffects);
  document.addEventListener("visibilitychange", () => { if (document.hidden) hidePaletteEffects(); });

  window.MiguExperience = { enabled, animate, preview, burst, switchPalette, get disabled() { return disabled; } };
  // ResizeObserver delivers the first measurement after layout.
  if (!window.ResizeObserver) measure();
  sync();
})();
/* github: ImReallyGoodAtCookingRice | discord: imreallygoodatcookingrice */
