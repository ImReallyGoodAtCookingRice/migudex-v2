/* Prasant Baral | Local battle setup, private turn handoffs and public battle record. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const api = window.MiguWorkbenchApi, backups = window.MiguTeamBackup, practice = window.MiguPractice;
  const teams = [null, null];
  let bench = [], worker, timer, state, setupId = 0, mode, formats = [], health = new Map();
  function el(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  }
  function button(text, action) {
    const element = el("button", text, "primary");
    element.type = "button";
    element.onclick = action;
    return element;
  }
  function option(select, value, text, disabled = false) {
    const opt = new Option(text, value);
    opt.disabled = disabled;
    select.append(opt);
    return opt;
  }
  const spriteCatalogs = new Map();
  function speciesIndex(gen) {
    if (!spriteCatalogs.has(gen)) {
      const request = api.request("/api/catalog?gen=" + gen).then(rows =>
        new Map(rows.map(row => [row.id, row.num]))
      ).catch(() => {
        spriteCatalogs.delete(gen);
        return new Map();
      });
      spriteCatalogs.set(gen, request);
    }
    return spriteCatalogs.get(gen);
  }
  const battleAssets = new Map();
  function paintFighter(image) {
    const {num, shiny} = image.dataset;
    if (!/^[1-9][0-9]{0,5}$/.test(num)) return;
    const still = shiny === "true" ? "shiny" : "art";
    const motion = shiny === "true" ? "animated-shiny" : "animated";
    const pack = window.MiguExperience.enabled() && battleAssets.get(motion)?.has(Number(num)) ? motion : still;
    const fallback = "assets/" + still + "/" + num + ".webp";
    const src = pack === still ? fallback : "assets/" + pack + "/" + num + ".gif";
    if (image.getAttribute("src") === src) return;
    image.hidden = false;
    image.onerror = () => {
      if (image.getAttribute("src") !== fallback) image.src = fallback;
      else image.hidden = true;
    };
    image.src = src;
  }
  function repaintFighters() {
    $("field").querySelectorAll("img[data-num]").forEach(paintFighter);
  }
  api.request("/api/battle-visuals").then(({assets}) => {
    for (const [name, ids] of Object.entries(assets)) battleAssets.set(name, new Set(ids));
    repaintFighters();
  }).catch(() => {}); // An older server still renders static artwork.
  document.addEventListener("migu:motion", repaintFighters);
  function readiness() {
    $("start-battle").disabled = !teams.every(team => team?.length);
  }
  function updateSideNames() {
    const local = $("battle-mode").value === "local";
    document.querySelectorAll(".room-side-title").forEach((title, i) => {
      title.textContent = i ? (local ? "Player 2" : "CPU trainer") : (local ? "Player 1" : "Your team");
    });
  }
  function configureTeams() {
    const current = ++setupId;
    const format = $("battle-format").value;
    const definition = formats.find(row => row.id === format);
    const portraits = speciesIndex(definition.gen);
    const sample = practice.formats.includes(format);
    const builderURL = "competitive.html?gen=" + definition.gen + "&format=" + encodeURIComponent(format) + "#team";
    document.querySelectorAll("[data-builder-link]").forEach(link => { link.href = builderURL; });
    let storageProblem = "";
    try { bench = backups.validateTeam(backups.readStore(localStorage)[format] || []); }
    catch (error) { bench = []; storageProblem = " " + error.message; }
    $("setup-status").textContent = (sample ? "Both lineups will be checked before play." :
      "Load a saved team or import a backup for each trainer.") + storageProblem;
    $("team-sources").setAttribute("aria-busy", "false");
    $("team-sources").replaceChildren();
    for (let i = 0; i < 2; i++) {
      const panel = el("section", undefined, "room-team");
      const title = el("h2", undefined, "room-side-title");
      const heading = el("div", undefined, "roster-heading"), size = el("span", undefined, "roster-size");
      heading.append(title, size);
      const stage = el("div", undefined, "roster-art");
      const lineup = el("ol", undefined, "room-lineup");
      const label = el("label", "Team source"), select = el("select");
      const fileLabel = el("label", "Team backup (.json)"), file = el("input"), info = el("p", "", "room-import-status");
      select.id = "source-" + i;
      file.type = "file"; file.accept = ".json,application/json";
      fileLabel.append(file); info.setAttribute("role", "status");
      option(select, "practice", "Practice roster", !sample);
      option(select, "bench", bench.length ? "Saved team" : "Saved team (empty)", !bench.length);
      option(select, "file", "Import backup");
      select.value = sample ? "practice" : bench.length ? "bench" : "file";
      if (i === 0 && bench.length) select.value = "bench";

      function renderTeam() {
        const team = teams[i] || [];
        size.textContent = team.length ? team.length + (team.length === 1 ? " member" : " members") : "";
        lineup.replaceChildren(...team.map(row => el("li", row.species)));
        stage.replaceChildren();
        stage.hidden = !team.length;
        // Species names remain usable when optional artwork is unavailable.
        portraits.then(index => {
          if (setupId !== current || teams[i] !== team || !panel.isConnected) return;
          const images = [];
          for (const row of team.slice(0, 2)) {
            const num = index.get(row.species.toLowerCase().replace(/[^a-z0-9]/g, ""));
            if (!num) continue;
            const image = el("img");
            image.width = 180; image.height = 180; image.alt = "";
            image.src = "assets/" + (row.shiny ? "shiny/" : "art/") + num + ".webp";
            image.onerror = () => { image.hidden = true; };
            images.push(image);
          }
          stage.replaceChildren(...images);
        });
        readiness();
      }
      function sync() {
        teams[i] = select.value === "bench" ? bench : select.value === "practice" ? practice.teams[i] : null;
        fileLabel.hidden = select.value !== "file";
        file.value = "";
        info.textContent = teams[i] ? "" : "Choose a MIGUDEX team file for this format.";
        renderTeam();
      }
      select.onchange = sync;
      let fileRead = 0;
      file.onchange = async () => {
        const ticket = ++fileRead, selected = file.files[0];
        teams[i] = null; renderTeam();
        if (!selected) { sync(); return; }
        info.textContent = "Reading team backup…";
        try {
          if (selected.size > backups.maxBytes) throw Error("Team backups must fit within 60 KB.");
          const parsed = backups.parse(await selected.text(), format);
          if (ticket !== fileRead || current !== setupId || select.value !== "file" || file.files[0] !== selected) return;
          if (!parsed.length) throw Error("This backup has no Pokémon.");
          teams[i] = parsed; info.textContent = "";
        } catch (error) {
          if (ticket === fileRead && current === setupId && select.value === "file" && file.files[0] === selected) info.textContent = error.message;
        }
        if (current === setupId) renderTeam();
      };
      label.append(select);
      panel.append(heading, stage, lineup, label, fileLabel, info);
      $("team-sources").append(panel);
      sync();
    }
    updateSideNames();
  }
  async function loadFormats() {
    $("retry-setup").hidden = true;
    $("team-sources").setAttribute("aria-busy", "true");
    $("setup-status").textContent = "Loading battle formats…";
    try {
      const metadata = await api.request("/api/meta");
      formats = metadata.formats.filter(f => ["singles", "doubles", "triples"].includes(f.gameType));
      if (!formats.length) throw Error("No supported battle formats are installed.");
      const select = $("battle-format");
      select.replaceChildren();
      const groups = new Map();
      for (const format of [...formats].sort((a, b) => b.gen - a.gen || a.name.localeCompare(b.name))) {
        if (!groups.has(format.gen)) {
          const group = el("optgroup"); group.label = "Generation " + format.gen; select.append(group); groups.set(format.gen, group);
        }
        option(groups.get(format.gen), format.id, format.name);
      }
      const selected = new URLSearchParams(location.search).get("format");
      select.value = [selected, "gen9ou", formats[0].id].find(id => formats.some(f => f.id === id));
      select.disabled = false; configureTeams();
    } catch (error) {
      $("team-sources").setAttribute("aria-busy", "false");
      $("setup-status").textContent = error.message; $("retry-setup").hidden = false;
    }
  }
  function stop() {
    clearTimeout(timer);
    worker?.terminate(); worker = null;
  }
  function enableSetup() {
    $("battle-format").disabled = false; $("battle-mode").disabled = false;
    for (const node of $("team-sources").querySelectorAll("select,input")) node.disabled = false;
    readiness();
  }
  function failure(message) {
    stop(); state = null;
    $("setup").hidden = false; $("arena").hidden = true;
    $("setup-status").textContent = message; enableSetup(); $("start-battle").focus();
  }
  function send(data) {
    clearTimeout(timer);
    timer = setTimeout(() => failure("The simulator took too long to reply. Start the battle again."), 30000);
    worker.postMessage(data);
  }
  async function start() {
    stop(); state = null; health.clear(); $("events").replaceChildren(); $("last-move").textContent = "";
    const selected = $("battle-format").value;
    mode = $("battle-mode").value;
    $("start-battle").disabled = true; $("battle-format").disabled = true; $("battle-mode").disabled = true;
    for (const node of $("team-sources").querySelectorAll("select,input")) node.disabled = true;
    $("setup-status").textContent = "Checking both teams against the selected rules…";
    try {
      const checked = await Promise.all(teams.map(team => api.request("/api/team", {format: selected, team})));
      const errors = checked.flatMap((r, i) => r.valid ? [] : r.errors.map(error => (i ? "Opponent: " : "Player 1: ") + error));
      if (errors.length) throw Error(errors.join("\n"));
      $("setup-status").textContent = "Loading the simulator on this device…";
      $("rules-label").textContent = formats.find(f => f.id === selected).name + (mode === "cpu" ? " · CPU practice" : " · Pass and play");
      worker = new Worker("battle-worker.js");
      worker.onerror = () => failure("The local simulator could not load. Check that the MIGUDEX server is running and start again.");
      worker.onmessageerror = () => failure("The browser could not read this battle turn. Start the battle again.");
      worker.onmessage = ({data}) => {
        clearTimeout(timer);
        if (data.type === "error") { failure("Battle stopped. " + data.error); return; }
        if (data.type === "rejected") {
          state.prompt = data.prompt; showChoices(); $("battle-status").textContent = data.error; return;
        }
        const entering = $("arena").hidden;
        $("setup").hidden = true; $("arena").hidden = false;
        if (entering) window.scrollTo({top: 0, behavior: "instant"});
        const differentPlayer = state?.player !== data.player;
        state = data; renderBattle(mode === "local" && differentPlayer);
      };
      send({type:"start", format:selected, teams:checked.map(r => r.team), mode});
    } catch (error) { failure(error.message); }
  }
  const plain = text => (text || "").replace(/^p[1-4][a-f]?: /, "").replace(/^(move|ability|item): /, "");
  const statusNames = {brn: "Burned", frz: "Frozen", par: "Paralyzed", psn: "Poisoned", tox: "Badly poisoned", slp: "Asleep", fnt: "Fainted"};
  function describe(line) {
    const [, event, actor, detail, extra] = line.split("|");
    const name = plain(actor), value = plain(detail);
    switch (event) {
      case "turn": return "Turn " + actor;
      case "switch": case "drag": return name + " enters the field.";
      case "move": return name + " used " + detail + (extra ? " → " + plain(extra) : "") + ".";
      case "faint": return name + " fainted.";
      case "-damage": case "-heal": return name + " · " + detail + " HP" + (extra ? " · " + plain(extra.replace("[from] ", "")) : "");
      case "-status": case "-curestatus": return name + (event === "-status" ? " gained " : " recovered from ") + detail + ".";
      case "-boost": case "-unboost": return name + " · " + detail + (event === "-boost" ? " +" : " −") + extra;
      case "-ability": case "-item": case "-enditem": case "-activate": case "-start": case "-end": case "-immune":
        return [name, value, plain(extra)].filter(Boolean).join(" · ") + (event === "-end" ? " ended" : "");
      case "-weather": case "-fieldstart": case "-fieldend": return [name, value].filter(Boolean).join(" · ");
      case "-sidestart": case "-sideend": return name + " · " + value + (event === "-sideend" ? " ended" : "");
      case "-terastallize": return name + " Terastallized into " + detail + ".";
      case "win": return actor + " won the battle.";
      case "tie": return "The battle ended in a tie.";
      default: return "";
    }
  }
  function traceHit(field, portraits, hit) {
    if (!hit || !window.MiguExperience.enabled() || document.hidden) return;
    const source = portraits.get(hit.source), target = portraits.get(hit.target);
    if (!source || !target) return;
    // Sample committed positions once. Translation and fade run on the compositor.
    const origin = field.getBoundingClientRect(), from = source.getBoundingClientRect(), to = target.getBoundingClientRect();
    const x = from.left + from.width / 2, y = from.top + from.height / 2;
    const dx = to.left + to.width / 2 - x, dy = to.top + to.height / 2 - y;
    // Match the actual visible battlers, including the second slot in doubles.
    // Leave the compositor trail available until the 3D stage has drawn a frame.
    const stage = field.parentElement;
    if (stage.classList.contains("world-ready")) {
      const rect = stage.getBoundingClientRect();
      stage.dispatchEvent(new CustomEvent("migu:arena-hit", {detail: {
        x: (x - rect.left) / rect.width, y: 1 - (y - rect.top) / rect.height,
        dx: dx / rect.width, dy: -dy / rect.height, type: hit.moveType,
      }}));
      if (hit.style !== "contact") return;
    }
    const streak = el("i", undefined, "battle-streak");
    streak.setAttribute("aria-hidden", "true");
    streak.dataset.moveType = (hit.moveType || "").toLowerCase();
    if (hit.style === "contact") streak.dataset.effect = "contact";
    streak.style.left = (x - origin.left) + "px"; streak.style.top = (y - origin.top) + "px";
    const angle = Math.atan2(dy, dx) + "rad";
    field.append(streak);
    const animation = window.MiguExperience.animate(streak, [
      {transform: "rotate(" + angle + ") scaleX(.3)", opacity: 0},
      {opacity: .95, offset: .23},
      {transform: "translate(" + dx + "px," + dy + "px) rotate(" + angle + ") scaleX(.65)", opacity: 0},
    ], {duration: 270, easing: "cubic-bezier(.2,.58,.49,1)"});
    if (animation) animation.finished.then(() => streak.remove(), () => streak.remove());
    else streak.remove();
  }
  function drawField() {
    const field = $("field");
    field.replaceChildren();
    field.dataset.formation = state.gameType;
    const activity = new Map();
    for (const line of state.newLog) {
      const [, event, actor] = line.split("|");
      if (!["move", "-damage", "-heal", "-status", "-terastallize"].includes(event)) continue;
      if (!activity.has(actor)) activity.set(actor, new Set());
      activity.get(actor).add(event);
    }
    field.dataset.weather = state.weather || "";
    field.dataset.terrain = state.terrain || "";
    const lastMove = state.newLog.filter(line => line.startsWith("|move|")).at(-1);
    if (lastMove) $("last-move").textContent = describe(lastMove);
    const transitions = [], portraits = new Map();
    const cues = new Map((state.moveCues || []).map(cue => [cue.source, cue]));
    state.sides.forEach((side, s) => {
      const team = el("article", undefined, "room-side"), line = el("div", undefined, "active-line");
      team.append(el("h2", side.name), line);
      if (!side.active.some(Boolean)) line.append(el("small", "Choosing a lead"));
      side.active.forEach((mon, index) => {
        if (!mon) return;
        const row = el("div", undefined, "room-member"), portrait = el("div", undefined, "fighter-art"), img = el("img");
        portrait.append(img);
        img.width = 140; img.height = 140; img.alt = "";
        img.dataset.num = mon.num; img.dataset.shiny = mon.shiny === true;
        paintFighter(img);
        const values = el("div", undefined, "fighter-hud"), track = el("div", undefined, "room-health"), fill = el("i");
        track.setAttribute("aria-hidden","true");
        const key = s + ":" + index, old = health.get(key);
        const end = `scaleX(${mon.hp / 100})`; fill.style.transform = end; track.append(fill);
        values.append(el("strong", mon.name), track, el("small", [mon.hp + "% HP", "Lv. " + mon.level, statusNames[mon.status] || mon.status, mon.tera && "Tera " + mon.tera].filter(Boolean).join(" · ")));
        row.append(portrait, values); line.append(row);
        if (old?.name === mon.name && old.hp !== mon.hp) transitions.push([fill,
          [{transform:`scaleX(${old.hp / 100})`}, {transform:end}], 230]);
        // Public log identifiers combine battlefield position and displayed name.
        // A replacement in the same position should never inherit its predecessor's effect.
        const actor = "p" + (s + 1) + String.fromCharCode(97 + index) + ": " + mon.name;
        portraits.set(actor, portrait);
        const events = activity.get(actor);
        if (events?.has("move")) {
          const cue = cues.get(actor);
          const style = cue?.style || "ranged";
          const direction = s ? -1 : 1;
          const pose = style === "contact" ? "translate(" + direction * 19 + "px,-5px) rotate(" + direction * 5 + "deg)" :
            style === "status" ? "translateY(-7px) scale(1.06)" : "translate(" + direction * -5 + "px,-3px) scale(.97)";
          transitions.push([img, [{transform:"none"}, {transform:pose, offset:.42}, {transform:"none"}], 325]);
          if (style === "status" && !events.has("-damage") && window.MiguExperience.enabled()) {
            const aura = el("i", undefined, "battle-impact");
            aura.dataset.effect = "stance"; aura.setAttribute("aria-hidden", "true"); portrait.append(aura);
            transitions.push([aura, [{transform:"scale(.72)",opacity:0}, {opacity:.64,offset:.38},
              {transform:"scale(1.10)",opacity:0}], 360]);
          }
        }
        if (events) {
          const change = ["-terastallize", "-heal", "-damage", "-status"].find(event => events.has(event));
          if (change) {
            const ring = el("i", undefined, "battle-impact");
            ring.dataset.effect = change.slice(1); ring.setAttribute("aria-hidden", "true"); portrait.append(ring);
            transitions.push([ring, [
              {transform:"scale(.4)", opacity:0}, {opacity:.85, offset:.2}, {transform:"scale(1.15)", opacity:0},
            ], 380]);
          }
        }
        health.set(key, mon);
      });
      field.append(team);
    });
    $("conditions").textContent = [state.weather && "Weather · " + (state.weatherLabel || state.weather), state.terrain && (state.terrainLabel || state.terrain),
      ...state.sides.filter(s => s.tailwind).map(s => s.name + " · Tailwind")].filter(Boolean).join("   ");
    field.parentElement.dispatchEvent(new Event("migu:arena-turn"));
    const hit = state.lastHit;
    traceHit(field, portraits, hit && {...hit, style: cues.get(hit.source)?.style});
    for (const [element, frames, duration] of transitions) {
      window.MiguExperience.preview(element, frames, {duration, easing:"cubic-bezier(.22,.61,.36,1)"});
    }
  }
  function actionPicker(slot, index, chooseTera, updateSummary, initial) {
    const box = el("fieldset", undefined, "room-order");
    box.append(el("legend", slot.name));
    const categories = new Map();
    for (const action of slot.options) {
      if (!categories.has(action.group)) categories.set(action.group, new Map());
      const moves = categories.get(action.group);
      const key = /^move [0-9]+/.exec(action.value)?.[0] || action.value;
      if (!moves.has(key)) moves.set(key, []);
      moves.get(key).push(action);
    }
    const teraName = [...categories.keys()].find(name => name.startsWith("Tera "));
    const controls = el("div", undefined, "order-tools");
    const groupLabel = el("label", "Action type"), group = el("select");
    for (const key of categories.keys()) if (key !== teraName) option(group, key, key);
    if (initial) group.value = initial.group;
    groupLabel.append(group);
    groupLabel.hidden = group.options.length < 2;

    const teraLabel = el("label", undefined, "tera-choice"), tera = el("input");
    tera.type = "checkbox";
    teraLabel.append(tera, el("span", teraName ? "Terastallize · " + teraName.slice(5) : "Terastallize"));
    controls.append(groupLabel, teraLabel);
    const list = el("div", undefined, "room-action-list");
    const targetLabel = el("label", "Target"), target = el("select");
    targetLabel.append(target);
    let value, selectedMove = initial?.value;
    const read = () => value;

    function selectAction(actions, retainTarget) {
      const first = actions[0];
      // Aim at the same target when Tera changes, using the exact command the
      // current Worker prompt exposes. All legal ally targets remain selectable.
      const oldAim = retainTarget && value && /^move \d+ (-?\d+)/.exec(value)?.[1];
      const chosen = actions.find(a => oldAim && /^move \d+ (-?\d+)/.exec(a.value)?.[1] === oldAim) || first;
      value = chosen.value;
      target.replaceChildren();
      targetLabel.hidden = !first.label.includes(" → ") || !first.value.startsWith("move ");
      if (!targetLabel.hidden) {
        for (const action of actions) {
          const name = action.label.slice(action.label.indexOf(" → ") + 3).replace(/ · \d+ PP$/, "");
          option(target, action.value, name);
        }
        target.value = value;
      }
      updateSummary();
    }

    function showGroup(retain = false) {
      teraLabel.hidden = !teraName || group.value !== "Moves";
      if (teraLabel.hidden) tera.checked = false;
      const choices = categories.get(tera.checked ? teraName : group.value);
      const preferred = retain && choices.has(selectedMove) ? selectedMove : choices.keys().next().value;
      list.replaceChildren();
      for (const [key, actions] of choices) {
        const label = el("label", undefined, "room-action-option"), radio = el("input");
        radio.type = "radio"; radio.name = "battle-choice-" + index; radio.value = key;
        const action = actions[0], move = action.value.startsWith("move ");
        const text = move ? action.label.split(" → ")[0].replace(/ · \d+ PP$/, "") : action.label;
        label.append(radio, el("strong", text));
        const pp = move && / · (\d+ PP)$/.exec(action.label);
        if (pp) label.append(el("small", pp[1]));
        if (action.moveType) label.dataset.moveType = action.moveType.toLowerCase();
        if (key === preferred) {
          radio.checked = true; selectedMove = key; selectAction(actions, retain);
        }
        radio.onchange = () => { selectedMove = key; selectAction(actions, false); };
        list.append(label);
      }
      updateSummary();
    }
    group.onchange = () => showGroup();
    target.onchange = () => { value = target.value; };
    tera.onchange = () => {
      if (tera.checked) chooseTera(index);
      showGroup(true);
    };
    box.append(controls, list, targetLabel);
    showGroup(true);
    return {
      box, read,
      summary: () => (tera.checked ? "Tera · " : "") + (list.querySelector("input:checked")?.nextElementSibling?.textContent || ""),
      releaseTera() {
        if (tera.checked) { tera.checked = false; showGroup(true); }
      },
    };
  }

  function turnOrders(host, prompt, read) {
    const {slots} = prompt;
    const orders = el("div", undefined, "room-orders");
    const tablist = el("div", undefined, "order-tabs");
    tablist.setAttribute("role", "tablist");
    tablist.setAttribute("aria-label", "Choose an active Pokémon");
    const pickers = [], tabs = [];
    function activate(index, focus = false) {
      pickers.forEach(({box}, i) => { box.hidden = i !== index; });
      tabs.forEach((tab, i) => {
        tab.setAttribute("aria-selected", String(i === index));
        tab.tabIndex = i === index ? 0 : -1;
      });
      if (focus) tabs[index].focus();
    }
    slots.forEach((slot, index) => {
      const tab = el("button"), summary = el("small");
      tab.type = "button"; tab.id = "order-tab-" + index;
      tab.setAttribute("role", "tab"); tab.setAttribute("aria-controls", "order-panel-" + index);
      tab.append(el("strong", slot.name), summary);
      const update = () => { if (pickers[index]) summary.textContent = pickers[index].summary(); };
      const onlyTera = chosen => pickers.forEach((other, i) => { if (i !== chosen) other.releaseTera(); });
      // Assign different available reserves when two or more positions need a
      // replacement. Showdown offers Pass when there are fewer reserves than vacancies.
      const initial = prompt.kind === "switch" && slot.options.find(option =>
        option.value === "pass" || !read.some(getChoice => getChoice() === option.value));
      const picker = actionPicker(slot, index, onlyTera, update, initial);
      picker.box.id = "order-panel-" + index;
      pickers.push(picker); read.push(picker.read); update();
      if (slots.length > 1) {
        // Keep the fieldset's native group and legend for assistive technology.
        const panel = el("div");
        panel.id = picker.box.id; picker.box.removeAttribute("id");
        panel.setAttribute("role", "tabpanel"); panel.setAttribute("aria-labelledby", tab.id);
        panel.append(picker.box); picker.box = panel;
        tab.onclick = () => activate(index);
        tab.onkeydown = event => {
          const keys = {ArrowRight: (index + 1) % slots.length, ArrowLeft: (index + slots.length - 1) % slots.length, Home: 0, End: slots.length - 1};
          if (Object.hasOwn(keys, event.key)) { event.preventDefault(); activate(keys[event.key], true); }
        };
        tabs.push(tab); tablist.append(tab);
      }
      orders.append(picker.box);
    });
    if (slots.length > 1) {
      host.append(tablist);
      const firstActive = slots.findIndex(slot => slot.options.some(option => option.value !== "pass"));
      activate(Math.max(0, firstActive));
    }
    host.append(orders);
    return activate;
  }
  function showChoices() {
    const host = $("choices"); host.replaceChildren();
    const prompt = state.prompt, player = state.player === "p1" ? "Player 1" : "Player 2";
    $("battle-status").textContent = "";
    const verbs = {preview:"choose your lineup", switch:"choose a replacement", move:"choose your turn"};
    $("decision-title").textContent = player + " · " + verbs[prompt.kind];
    const read = [];
    let showOrder;
    if (prompt.kind === "preview") {
      host.append(el("p", "Across the field: " + prompt.opponent.join(" · "), "opposing-lineup"));
      const lineup = el("div", undefined, "lineup-orders");
      const selects = [];
      const order = [];
      for (let i = 0; i < prompt.count; i++) {
        const label = el("label", i === 0 ? "Lead" : "Position " + (i + 1)), select = el("select");
        prompt.roster.forEach((member, j) => option(select, j + 1, member));
        select.selectedIndex = i;
        order.push(select.value); selects.push(select);
        select.onchange = () => {
          const other = order.indexOf(select.value);
          if (other >= 0 && other !== i) {
            selects[other].value = order[i];
            order[other] = order[i];
          }
          order[i] = select.value;
        };
        label.append(select); lineup.append(label); read.push(() => select.value);
      }
      host.append(lineup);
    } else {
      showOrder = turnOrders(host, prompt, read);
    }
    host.append(button("Commit choice", () => {
      const selections = read.map(value => value());
      if (prompt.kind === "preview" && new Set(selections).size !== selections.length) {
        $("battle-status").textContent = "Choose each team member once."; return;
      }
      const conflict = selections.findIndex((value, index) => value.startsWith("switch ") && selections.indexOf(value) < index);
      if (conflict >= 0) {
        showOrder(conflict, true);
        $("battle-status").textContent = "This reserve is already coming in. Choose a different order for " + prompt.slots[conflict].name + ".";
        return;
      }
      const choice = prompt.kind === "preview" ? "team " + selections.join("") : selections.join(", ");
      host.replaceChildren(); $("battle-status").textContent = "Resolving choice…";
      send({type:"choose", revision:state.revision, player:state.player, choice});
    }));
    $("decision-title").focus({preventScroll:true});
  }
  function renderBattle(handoff) {
    drawField();
    $("battle-heading").textContent = state.ended ? "Battle complete" : state.turn ? "Turn " + state.turn : "Team preview";
    const events = $("events");
    state.newLog.map(describe).filter(Boolean).forEach(text => events.prepend(el("li", text)));
    while (events.childElementCount > 240) events.lastElementChild.remove();
    if (state.ended) {
      $("choices").replaceChildren(); $("battle-status").textContent = "Both teams passed the rules check. This practice match is complete.";
      $("decision-title").textContent = state.winner ? state.winner + " wins" : "The battle ended in a tie";
      $("decision-title").focus({preventScroll:true}); stop(); return;
    }
    if (handoff) {
      $("decision-title").textContent = "Pass the device to " + (state.player === "p1" ? "Player 1" : "Player 2");
      $("choices").replaceChildren(button("Reveal my choices", showChoices));
      $("battle-status").textContent = "Only the active trainer should reveal this turn.";
      $("decision-title").focus({preventScroll:true});
    } else showChoices();
  }
  $("back-setup").onclick = () => {
    if (state && !state.ended && !confirm("Leave this unfinished battle and return to setup?")) return;
    stop(); state = null; $("arena").hidden = true; $("setup").hidden = false; enableSetup();
    $("setup-status").textContent = "Choose your teams for another battle."; $("start-battle").focus();
  };
  $("battle-mode").onchange = updateSideNames;
  $("battle-format").onchange = configureTeams;
  $("start-battle").onclick = start;
  $("retry-setup").onclick = loadFormats;
  window.addEventListener("pagehide", stop);
  window.addEventListener("pageshow", event => {
    if (event.persisted && state && !state.ended) failure("The browser paused this battle. Your saved teams are ready for a new match.");
  });
  loadFormats();
})();
