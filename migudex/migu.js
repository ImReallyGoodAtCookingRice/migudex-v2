// Preload animations; a failed GIF never replaces a working portrait.
const spriteLoads = new Map();
const spriteRequests = new WeakMap();
function safeSpriteSwap(img, src) {
  const request = (spriteRequests.get(img) || 0) + 1;
  spriteRequests.set(img, request);
  if (!src.endsWith(".gif")) {
    img.src = src;
    img.classList.remove("pixel");
    return;
  }
  if (!spriteLoads.has(src))
    spriteLoads.set(
      src,
      new Promise((resolve) => {
        const loader = new Image();
        loader.onload = () => resolve(true);
        loader.onerror = () => resolve(false);
        loader.src = src;
      }),
    );
  spriteLoads.get(src).then((ok) => {
    if (spriteRequests.get(img) !== request || !img.isConnected || !motionAllowed()) return;
    if (ok) {
      img.src = src;
      img.classList.add("pixel");
    } else {
      const id = img.dataset.pokemon || 494;
      img.src = imageSource(byId.get(Number(id)), false);
      img.classList.remove("pixel");
    }
  });
}
/* Prasant Baral | MIGUDEX theme and interactions */

const miguSettings = {
  disableAnimations: false,
  heroDisabled: false,
  ...window.MiguTheme.settings(),
  miku: window.MiguTheme.miku,
};
function saveMiguSettings(changes) {
  try {
    localStorage.setItem("migudex-settings", JSON.stringify({...window.MiguTheme.settings(), ...changes}));
  } catch {
    /* Collection export remains available. */
  }
}
function motionAllowed() {
  return window.MiguExperience.enabled();
}
function applyMotion() {
  miguSettings.disableAnimations = window.MiguExperience.disabled;
  state.disableAnimations = !motionAllowed();
  $("#disable-animations").checked = Boolean(miguSettings.disableAnimations);
  $("#hero-disable").checked = Boolean(miguSettings.heroDisabled);
  $("#hero-stage").classList.toggle(
    "hero-still",
    miguSettings.heroDisabled || !motionAllowed(),
  );
  document
    .querySelectorAll("img[data-pokemon]")
    .forEach((img) => setSprite(img, false));
  setHeroSprite(false);
}
function setSprite(img, active) {
  const p = byId.get(Number(img.dataset.pokemon));
  if (!p) return;
  const src = imageSource(p, active && motionAllowed());
  safeSpriteSwap(img, src);
}
function cardFrom(target) {
  return target instanceof Element ? target.closest(".pokemon-card") : null;
}
for (const [enter, leave] of [
  ["pointerover", "pointerout"],
  ["focusin", "focusout"],
]) {
  $("#grid").addEventListener(enter, (event) => {
    const card = cardFrom(event.target);
    if (!card || card === cardFrom(event.relatedTarget)) return;
    const img = card.querySelector("img[data-pokemon]");
    if (img) setSprite(img, true);
  });
  $("#grid").addEventListener(leave, (event) => {
    const card = cardFrom(event.target);
    if (!card || card === cardFrom(event.relatedTarget)) return;
    const img = card.querySelector("img[data-pokemon]");
    if (img) setSprite(img, false);
  });
}
function setHeroSprite(active) {
  const img = $("#hero-image");
  const allowed = active && motionAllowed() && !miguSettings.heroDisabled;
  $("#hero-stage").classList.toggle("hero-hover", allowed);
  if (miguSettings.miku) {
    spriteRequests.set(img, (spriteRequests.get(img) || 0) + 1);
    const scene = ["classic", "sakura", "snow", "night"].includes(miguSettings.scene) ? miguSettings.scene : "classic";
    $("#hero-preview").srcset = `assets/miku/preview/stage-${scene}.webp`;
    img.src = `assets/miku/stage-${scene}.webp`;
    img.classList.remove("pixel");
    return;
  }
  $("#hero-preview").removeAttribute("srcset");
  safeSpriteSwap(img, imageSource(byId.get(494), allowed));
}
$(".hero-hitbox").addEventListener("pointerenter", () => setHeroSprite(true));
$(".hero-hitbox").addEventListener("pointerleave", () => setHeroSprite(false));
$(".hero-hitbox").addEventListener("focus", () => setHeroSprite(true));
$(".hero-hitbox").addEventListener("blur", () => setHeroSprite(false));
$("#hero-disable").addEventListener("change", (event) => {
  miguSettings.heroDisabled = event.target.checked;
  applyMotion();
  saveMiguSettings({heroDisabled: miguSettings.heroDisabled});
});
document.addEventListener("migu:motion", applyMotion);
function applyTheme() {
  const miku = window.MiguTheme.miku;
  miguSettings.miku = miku;
  $("#hero-name").textContent = miku ? "Hatsune Miku" : "Victini";
  $(".art-coordinate").firstChild.textContent = miku
    ? "VOCALOID / "
    : "DEX NUMBER / ";
  $("#hero-number").textContent = miku ? "01" : "0494";
  if (miku) {
    const scene = document.createElement("span");
    scene.className = "tag";
    scene.style.setProperty("--type", "var(--lime)");
    scene.textContent = ["classic", "sakura", "snow", "night"].includes(miguSettings.scene)
      ? title(miguSettings.scene) + " studio"
      : "Studio portrait";
    $("#hero-tags").replaceChildren(scene);
  } else {
    $("#hero-tags").innerHTML = tags(byId.get(494));
  }
  $("#hero-image").alt = miku ? "Hatsune Miku" : "Victini";
  $("#hero-open").hidden = miku;
  setHeroSprite(false);
}
document.addEventListener("migu:theme", applyTheme);

// Local entries stay available offline; each visit starts with a different one.
let factIndex = -1;
function randomFact() {
  const facts = window.MIGU_FACTS || [];
  if (!facts.length) {
    $("#fact-text").textContent = "Pokédex entries are unavailable.";
    return;
  }
  let next = Math.floor(Math.random() * facts.length);
  if (next === factIndex) next = (next + 1) % facts.length;
  factIndex = next;
  const entry = facts[next];
  $("#fact-text").textContent = entry.text;
  $("#fact-pokemon").textContent =
    `${entry.name} · ${number(entry.id)} · Pokémon ${title(entry.version)}`;
  $("#fact-pokemon").insertAdjacentHTML("beforeend", " " + dexIcon("arrow-up-right"));
  $("#fact-pokemon").dataset.open = entry.id;
  if (motionAllowed())
    window.MiguExperience.animate($(".dex-fact"),
      [
        { opacity: 0.25, transform: "translateY(5px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 350, easing: "ease-out" },
    );
}
$("#new-fact").addEventListener("click", randomFact);

// Keep native selects as the source of truth behind accessible popovers.
const customSelects = [];
function syncSelects() {
  customSelects.forEach(({ select, trigger, list }) => {
    trigger.querySelector("span").textContent =
      select.selectedOptions[0]?.textContent || "";
    [...list.children].forEach((option) =>
      option.setAttribute(
        "aria-selected",
        option.dataset.value === select.value,
      ),
    );
  });
}
function closeSelects(except) {
  customSelects.forEach((item) => {
    if (item !== except) {
      item.list.hidden = true;
      item.trigger.setAttribute("aria-expanded", "false");
    }
  });
}
for (const id of ["generation", "sort"]) {
  const select = $("#" + id),
    wrapper = document.createElement("div");
  wrapper.className = "fancy-select";
  const label = select.parentElement.querySelector("span").textContent;
  select.parentElement.replaceWith(wrapper);
  select.hidden = true;
  wrapper.append(select);
  const small = document.createElement("span");
  small.className = "select-caption";
  small.textContent = label;
  wrapper.append(small);
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "select-trigger";
  trigger.id = id + "-trigger";
  trigger.setAttribute("role", "combobox");
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-label", select.getAttribute("aria-label"));
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-controls", id + "-list");
  trigger.innerHTML =
    '<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const list = document.createElement("div");
  list.className = "select-menu";
  list.id = id + "-list";
  list.hidden = true;
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", select.getAttribute("aria-label"));
  [...select.options].forEach((option, index) => {
    const item = document.createElement("button");
    item.type = "button";
    item.role = "option";
    item.tabIndex = -1;
    item.dataset.value = option.value;
    item.innerHTML = `<span class="option-number">${String(index).padStart(2, "0")}</span><span>${esc(option.textContent)}</span><span class="option-check">✓</span>`;
    item.addEventListener("click", () => {
      select.value = option.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      syncSelects();
      closeSelects();
      trigger.focus();
    });
    list.append(item);
  });
  wrapper.append(trigger, list);
  const config = { select, trigger, list };
  customSelects.push(config);
  function open() {
    closeSelects(config);
    list.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    syncSelects();
  }
  trigger.addEventListener("click", () => {
    if (list.hidden) open();
    else closeSelects();
  });
  wrapper.addEventListener("keydown", (event) => {
    const options = [...list.children],
      current = options.indexOf(document.activeElement);
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      open();
      let index =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? options.length - 1
            : current < 0
              ? Math.max(0, select.selectedIndex)
              : (current +
                  (event.key === "ArrowDown" ? 1 : -1) +
                  options.length) %
                options.length;
      options[index].focus();
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeSelects();
      trigger.focus();
    }
    if (event.key === "Tab") closeSelects();
    if (event.key.length === 1 && /[a-z]/i.test(event.key)) {
      const match = options.find((o) =>
        o.textContent
          .trim()
          .slice(2)
          .trim()
          .toLowerCase()
          .startsWith(event.key.toLowerCase()),
      );
      if (match) {
        open();
        match.focus();
      }
    }
  });
}
document.addEventListener("click", (event) => {
  if (!event.target.closest(".fancy-select")) closeSelects();
  queueMicrotask(syncSelects);
});
syncSelects();

document
  .querySelectorAll(".wave-bars i,.installation-eq i")
  .forEach((bar, index) => {
    bar.style.setProperty("--i", index);
    bar.style.setProperty("--height", `${12 + ((index * 17) % 43)}px`);
  });
$("#discord-copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText("imreallygoodatcookingrice");
    toast("Discord username copied: imreallygoodatcookingrice");
  } catch {
    toast("Discord: imreallygoodatcookingrice");
  }
});
applyTheme();
applyMotion();
randomFact();
/* github: ImReallyGoodAtCookingRice | discord: imreallygoodatcookingrice */
