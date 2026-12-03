const { before, after, test } = require("node:test");
const assert = require("node:assert/strict");
const { openBrowser } = require("./harness.cjs");
const teamBackup = require("../../domain/team-backup.js");

let app;
before(async () => { app = await openBrowser(); });
after(async () => { await app?.close(); });

const routes = [
  ["index.html", "Home"],
  ["pokedex.html", "Pokédex"],
  ["competitive.html", "Team builder"],
  ["battle.html", "Battle room"],
];

test("all four destinations and the current page stay visible at phone width", async t => {
  const page = await app.browser.newPage({ viewport: { width: 320, height: 740 }, reducedMotion: "reduce" });
  t.after(() => page.close());
  for (const [path, label] of routes) {
    await page.goto(app.base + "/" + path, { waitUntil: "domcontentloaded" });
    const nav = page.getByRole("navigation", { name: "Main navigation" });
    assert.deepEqual(await nav.getByRole("link").allTextContents(), routes.map(([, name]) => name));
    assert.equal(await nav.locator('[aria-current="page"]').innerText(), label);
    const bounds = await nav.getByRole("link").evaluateAll(links => links.map(link => {
      const { left, right, top, bottom } = link.getBoundingClientRect();
      return { left, right, top, bottom };
    }));
    for (const [i, rect] of bounds.entries()) {
      assert.ok(rect.left >= 0 && rect.right <= 320 && rect.bottom > rect.top, label);
      if (i) assert.ok(rect.left >= bounds[i - 1].right, label + " links overlap");
    }
  }
});

test("a historical team survives the Team builder to Battle room round trip", async t => {
  const page = await app.browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  t.after(() => page.close());
  const format = "gen1ou";
  await page.goto(app.base);
  await page.evaluate(() => localStorage.setItem("migudex-benches-v2",
    JSON.stringify({ gen1ou: [{ species: "Tauros", moves: ["Body Slam"] }] })));
  await page.goto(app.base + "/competitive.html?gen=1&format=" + format + "&species=tauros#team");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const enter = nav.getByRole("link", { name: "Battle room" });
  await page.waitForFunction(fmt => document.querySelector("header [data-battle-link]").href.includes("format=" + fmt), format);
  await enter.click();
  await page.waitForFunction(fmt => document.querySelector("#battle-format")?.value === fmt, format);
  assert.equal(await page.locator("#source-0").inputValue(), "bench");
  assert.match(await page.locator("#team-sources").innerText(), /Tauros/);
  const back = nav.getByRole("link", { name: "Team builder" });
  const url = new URL(await back.getAttribute("href"), page.url());
  assert.equal(url.searchParams.get("format"), format);
  assert.equal(url.searchParams.get("gen"), "1");
  assert.equal(url.hash, "#team");
  await back.click();
  await page.waitForFunction(fmt => document.querySelector("#format")?.value === fmt, format);
  assert.equal(await page.locator("#generation").inputValue(), "1");
  assert.equal(new URL(page.url()).hash, "#team");
  assert.match(await page.locator("#team-slots").innerText(), /Tauros/);
});

test("phone Builds link clears both navigation bars and applies the chosen strategy by keyboard", async t => {
  const page = await app.browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  t.after(() => page.close());
  await page.goto(app.base + "/competitive.html?gen=9&format=gen9ou&species=dragonite");
  const use = page.locator("[data-use-plan]");
  await use.waitFor();
  const builds = page.locator('.builder-nav a[href="#strategy-panel"]');
  await builds.focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelector('.builder-nav [aria-current="location"]')?.hash === "#strategy-panel");
  const layout = await page.evaluate(() => {
    const bounds = selector => document.querySelector(selector).getBoundingClientRect();
    return {header: bounds(".site-header").top, gap: bounds("#strategy-panel").top - bounds(".builder-nav").bottom};
  });
  assert.equal(Math.round(layout.header), 0);
  assert.ok(layout.gap >= 0 && layout.gap < 24, JSON.stringify(layout));
  await page.locator("#plan-select").selectOption({index: 1});
  await use.focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => location.hash === "#build-area" && !document.querySelector("#add-build").disabled);
  assert.equal(await page.locator("#build-area").evaluate(el => el === document.activeElement), true);
});

test("doubles lineup, move, target and Tera choices resolve a turn from the battle controls", async t => {
  const page = await app.browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  t.after(() => page.close());
  await page.goto(app.base + "/battle.html?format=gen9doublesou");
  const commit = page.getByRole("button", {name: "Commit choice"});
  await page.getByRole("button", {name: "Start battle"}).click();
  await page.getByRole("combobox", {name: "Lead", exact: true}).selectOption("2");
  assert.equal(await page.getByRole("combobox", {name: "Position 2", exact: true}).inputValue(), "1");
  await commit.click();
  const rotom = page.getByRole("group", {name: "Rotom", exact: true});
  const rotomTab = page.getByRole("tab", {name: /^Rotom/});
  const dragoniteTab = page.getByRole("tab", {name: /^Dragonite/});
  const tera = group => group.getByRole("checkbox", {name: /^Terastallize/});
  assert.equal(await tera(rotom).isChecked(), false);
  await rotom.getByRole("radio", {name: /Hydro Pump/}).check();
  assert.equal(await rotom.getByLabel("Target").locator("option:checked").innerText(), "Garchomp");
  await rotom.getByLabel("Target").selectOption({label: "Corviknight"});
  await tera(rotom).check();
  assert.equal(await rotom.getByRole("radio", {name: /Hydro Pump/}).isChecked(), true);
  assert.equal(await rotom.getByLabel("Target").locator("option:checked").innerText(), "Corviknight");
  await rotomTab.focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await dragoniteTab.getAttribute("aria-selected"), "true");
  const dragonite = page.getByRole("group", {name: "Dragonite", exact: true});
  assert.equal(await tera(dragonite).isChecked(), false);
  await dragonite.getByRole("radio", {name: /Ice Spinner/}).check();
  await dragonite.getByLabel("Target").selectOption({label: "Corviknight"});
  await tera(dragonite).check();
  assert.match(await dragoniteTab.innerText(), /Tera · Ice Spinner/);
  await rotomTab.click();
  assert.equal(await tera(rotom).isChecked(), false);
  assert.equal(await rotom.getByLabel("Target").locator("option:checked").innerText(), "Corviknight");
  await commit.click();
  await page.waitForFunction(() => document.querySelector("#battle-heading").textContent === "Turn 2" ||
    /wins|replacement/.test(document.querySelector("#decision-title").textContent));
  assert.match(await page.locator("#events").textContent(), /Dragonite Terastallized into Normal/);
  assert.doesNotMatch(await page.locator("#events").textContent(), /Rotom Terastallized/);
});

test("forced doubles switches assign distinct reserves and allow a vacant position", async t => {
  const set = (species, ability, move, level = 100) => ({species, ability, nature: "Hardy", moves: [move], level, evs: {atk: 4}});
  const format = "gen9doublesou";
  const team = [set("Magikarp", "Swift Swim", "Splash", 1), set("Feebas", "Swift Swim", "Splash", 1),
    set("Dragonite", "Multiscale", "Extreme Speed"), set("Corviknight", "Pressure", "Brave Bird")];
  const opponent = [set("Garchomp", "Rough Skin", "Earthquake"), set("Rotom-Wash", "Levitate", "Protect")];
  for (const size of [3, 4]) {
    const page = await app.browser.newPage({viewport: {width: 320, height: 700}, reducedMotion: "reduce"});
    t.after(() => page.close());
    await page.addInitScript(([format, roster]) => localStorage.setItem("migudex-benches-v2", JSON.stringify({[format]: roster})), [format, team.slice(0, size)]);
    await page.goto(app.base + "/battle.html?format=" + format);
    await page.locator("#source-1").selectOption("file");
    await page.locator('input[type=file]').nth(1).setInputFiles({name: "opponent.json", mimeType: "application/json",
      buffer: Buffer.from(teamBackup.serialize(format, opponent))});
    await page.getByRole("button", {name: "Start battle"}).click();
    const commit = page.getByRole("button", {name: "Commit choice"});
    await commit.click();
    await page.getByRole("radio", {name: /Splash/}).waitFor();
    await commit.click();
    await page.getByRole("heading", {name: /choose a replacement/}).waitFor();
    const second = page.getByRole("tab", {name: /^Feebas/});
    assert.match(await second.innerText(), size === 3 ? /Pass this position/ : /Corviknight/);
    if (size === 4) {
      await second.click();
      await page.getByRole("radio", {name: "Dragonite"}).check();
      await commit.click();
      assert.match(await page.locator("#battle-status").textContent(), /reserve is already coming in/);
      assert.equal(await second.evaluate(tab => document.activeElement === tab), true);
      await page.getByRole("radio", {name: "Corviknight"}).check();
    }
    await commit.click();
    await page.getByRole("heading", {name: "Turn 2"}).waitFor();
    assert.match(await page.locator("#field").innerText(), /Dragonite/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  }
});

test("Victini opens in its latest standard competition era and its original playthrough era", async t => {
  const page = await app.browser.newPage({reducedMotion: "reduce"});
  t.after(() => page.close());
  await page.goto(app.base + "/pokedex.html");
  await page.locator("#search").fill("Victini");
  await page.locator('.art-open[data-open="494"]').click();
  await page.waitForFunction(() => document.querySelector(".dex-build-era")?.textContent.includes("Playthrough · Gen 5"));
  const target = async mode => new URL(await page.locator('[data-build-mode="' + mode + '"]').getAttribute("href"), page.url());
  const competitive = await target("competitive");
  const campaign = await target("games");
  assert.equal(competitive.searchParams.get("species"), "victini");
  assert.equal(competitive.searchParams.get("format"), "gen8ou");
  assert.equal(campaign.searchParams.get("gen"), "5");
  assert.equal(campaign.searchParams.get("mode"), "games");
});
