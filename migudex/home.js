/* Prasant Baral | Shared theme selection and home counts */
(() => {
  "use strict";
  // Some touch browsers synthesize :active only after release. Implicit touch
  // capture on the hit element also delivers cancellation when a scroll starts.
  for (const link of document.querySelectorAll(".field-link")) {
    link.addEventListener("pointerdown", event => {
      if (event.isPrimary && event.pointerType === "touch") link.dataset.pressed = "";
    });
    function release(event) {
      if (event.isPrimary) delete link.dataset.pressed;
    }
    link.addEventListener("pointerup", release);
    link.addEventListener("pointercancel", release);
    link.addEventListener("lostpointercapture", release);
  }
  const generationCount = document.querySelector("#home-generations");
  if (generationCount) generationCount.textContent = String(window.MiguGenerations.length).padStart(2, "0");
  const count = document.querySelector("#set-count");
  const retry = document.querySelector("#retry-build-count");
  async function loadCount() {
    retry.hidden = true;
    count.dataset.state = "loading";
    count.textContent = "Loading…";
    try {
      const meta = await window.MiguData.request("hub", "meta", window.MiguData.records.meta);
      count.dataset.state = meta.availableSets ? "ready" : "empty";
      count.textContent = meta.availableSets.toLocaleString();
      const snapshot = document.getElementById("source-snapshot");
      if (snapshot && /^[a-f0-9]{40}$/i.test(meta.provenance?.revision)) {
        snapshot.href = "https://github.com/pkmn/smogon/tree/" + meta.provenance.revision;
        const date = new Date(meta.provenance.retrieved);
        snapshot.textContent = Number.isNaN(date.getTime()) ? "View the moveset snapshot" :
          "Moveset snapshot · " + date.toLocaleDateString(undefined, {year: "numeric", month: "short", day: "numeric"});
      }
      const rules = document.getElementById("rules-engine");
      if (rules && meta.engine) rules.textContent = meta.engine;
    } catch {
      count.dataset.state = "error";
      count.textContent = "Unavailable";
      retry.hidden = false;
    }
  }
  if (count) {
    retry.addEventListener("click", loadCount);
    loadCount();
  }
})();
