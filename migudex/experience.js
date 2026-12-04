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
  const initial = settings("migudex-settings").disableAnimations;
  let disabled = typeof initial === "boolean" ? initial : settings("migudex-effects-v1").disabled === true;
  const enabled = () => !disabled && !reduced.matches && !body.classList.contains("motion-off");
  const header = document.querySelector(".hub-header, .topbar");
  const tools = document.createElement("div");
  tools.className = "experience-tools";
  tools.innerHTML = '<button class="experience-motion" type="button"><span class="motion-symbol" aria-hidden="true"></span><span class="motion-label">Motion</span></button>';
  (header?.querySelector(".home-tools") || header)?.append(tools);
  const motionButton = tools.querySelector("button");
  const box = document.querySelector("#disable-animations");
  // Two tiled grain planes slide independently. Between them, a handful of
  // larger grains follow their own paths. The compositor owns all idle motion.
  const atmosphere = document.createElement("div");
  atmosphere.className = "experience-atmosphere";
  atmosphere.setAttribute("aria-hidden", "true");
  const fragments = document.createDocumentFragment();
  for (let i = 0; i < 34; i++) {
    const grain = document.createElement("i");
    // A deterministic low-discrepancy sequence distributes specks at every width.
    grain.style.left = (100 * ((.12 + i * .754877666) % 1)) + "%";
    grain.style.top = (100 * ((.44 + i * .569840296) % 1)) + "%";
    grain.style.setProperty("--dx", (49 + (i * 19) % 78) + "px");
    grain.style.setProperty("--dy", (24 + (i * 13) % 51) + "px");
    grain.style.setProperty("--period", (5 + (i * 7) % 6) + "s");
    grain.style.animationDelay = "-" + ((i * 3.73) % 17).toFixed(2) + "s";
    fragments.append(grain);
  }
  atmosphere.append(fragments);
  body.prepend(atmosphere);

  let lastScroll = window.scrollY, lift = 0, settling;
  function settleGrain() {
    clearTimeout(settling);
    lift = 0;
    atmosphere.removeAttribute("data-scrolling");
    atmosphere.style.removeProperty("transform");
  }
  function scrollGrain(top) {
    const delta = top - lastScroll;
    lastScroll = top;
    if (!delta || !enabled() || document.hidden) return;
    lift = Math.max(-16, Math.min(16, lift - delta * .11));
    atmosphere.setAttribute("data-scrolling", "");
    atmosphere.style.transform = "translate3d(0," + lift.toFixed(2) + "px,0)";
    clearTimeout(settling);
    settling = setTimeout(settleGrain, 100);
  }
  function pauseGrain(paused) {
    atmosphere.toggleAttribute("data-paused", paused);
    if (paused) settleGrain();
  }
  document.addEventListener("visibilitychange", () => pauseGrain(document.hidden));
  window.addEventListener("pagehide", () => pauseGrain(true));
  window.addEventListener("pageshow", () => {
    lastScroll = window.scrollY;
    pauseGrain(document.hidden);
  });
  document.addEventListener("migu:motion", () => { if (!enabled()) settleGrain(); });

  function animate(element, frames, options) {
    if (!enabled() || !element?.animate) return null;
    const animation = element.animate(frames, options);
    effects.add(animation);
    animation.finished.catch(() => {}).finally(() => effects.delete(animation));
    return animation;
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
    scrollGrain(top);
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
  document.addEventListener("toggle", event => {
    if (event.target instanceof HTMLDialogElement && event.target.open)
      animate(event.target, [{ opacity: .4, translate: "0 8px" }, { opacity: 1, translate: "0 0" }], { duration: 180 });
  }, true);

  window.MiguExperience = { enabled, animate, preview, burst, get disabled() { return disabled; } };
  // ResizeObserver delivers the first measurement after layout.
  if (!window.ResizeObserver) measure();
  sync();
})();
/* github: ImReallyGoodAtCookingRice | discord: imreallygoodatcookingrice */
