const {before, after, test} = require("node:test");
const assert = require("node:assert/strict");
const {openBrowser} = require("./harness.cjs");

let app;
before(async () => { app = await openBrowser(); });
after(async () => { await app?.close(); });

test("first visits use Sakura and Moving grain, and the header switch carries a choice across routes and tabs", async t => {
  const context = await app.browser.newContext({viewport: {width: 320, height: 760}, reducedMotion: "reduce"});
  t.after(() => context.close());
  const dex = await context.newPage(), hub = await context.newPage();
  await dex.goto(app.base + "/pokedex.html");
  const toggle = dex.getByRole("switch", {name: "Miku mode"});
  assert.equal(await toggle.isChecked(), true);
  assert.match(await dex.locator("#hero-name").innerText(), /Miku/);
  await hub.goto(app.base);
  await hub.locator(".plate-name").filter({hasText: "Sakura Miku"}).waitFor();
  for (const file of ["index.html","pokedex.html","competitive.html","battle.html"]) {
    await hub.goto(app.base + "/" + file);
    assert.equal(await hub.locator("body").getAttribute("data-scene"), "sakura", file);
    assert.equal(await hub.locator("body").getAttribute("data-background-finish"), "moving", file);
  }
  await hub.goto(app.base);
  await toggle.focus();
  await dex.keyboard.press("Space");
  await hub.locator(".plate-name").filter({hasText: "Victini"}).waitFor();
  assert.equal(await dex.locator("#hero-name").innerText(), "Victini");
  for (const file of ["competitive.html","battle.html","pokedex.html","index.html"]) {
    await hub.goto(app.base + "/" + file);
    assert.equal(await hub.getByRole("switch", {name: "Miku mode"}).isChecked(), false);
    assert.equal(await hub.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, file);
    assert.equal(await hub.locator('link[rel="canonical"]').getAttribute("href"), app.base + "/" + file);
    assert.equal(await hub.locator(".experience-atmosphere").count(), 1);
  }
});

test("older settings retain their theme and studio scene when the universal switch is used", async t => {
  const page = await app.browser.newPage({reducedMotion:"reduce"});
  t.after(() => page.close());
  await page.goto(app.base);
  await page.evaluate(() => {
    localStorage.setItem("migudex-hub-theme","miku");
    localStorage.setItem("migudex-settings",JSON.stringify({miku:false,scene:"sakura",heroDisabled:true}));
  });
  await page.reload();
  const toggle = page.getByRole("switch", {name:"Miku mode"});
  assert.equal(await toggle.isChecked(),false);
  await toggle.click();
  await page.locator(".plate-name").filter({hasText:"Sakura Miku"}).waitFor();
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("migudex-settings"))),
    {miku:true,scene:"sakura",heroDisabled:true});
  assert.equal(await page.evaluate(() => localStorage.getItem("migudex-hub-theme")), "miku");
});

test("palette selection commits immediately while background motion is disabled", async t => {
  const page = await app.browser.newPage({reducedMotion: "no-preference"});
  t.after(() => page.close());
  await page.goto(app.base + "/battle.html");
  await page.locator(".experience-motion").click();
  const toggle = page.getByRole("switch", {name: "Miku mode"});
  await toggle.click();
  assert.equal(await toggle.isChecked(), false);
  assert.equal(await page.evaluate(() => window.MiguExperience.disabled), true);
  await toggle.click();
  assert.equal(await toggle.isChecked(), true);
});

test("changing the Pokédex hero setting preserves scene choices saved by another tab", async t => {
  const context = await app.browser.newContext({reducedMotion: "reduce"});
  t.after(() => context.close());
  const dex = await context.newPage(), other = await context.newPage();
  await dex.goto(app.base + "/pokedex.html");
  await other.goto(app.base);
  await other.evaluate(() => localStorage.setItem("migudex-settings", JSON.stringify({scene: "night", marker: 2})));
  await dex.locator("#hero-disable").check();
  const saved = await dex.evaluate(() => JSON.parse(localStorage.getItem("migudex-settings")));
  assert.deepEqual(saved, {scene: "night", marker: 2, heroDisabled: true});
});
