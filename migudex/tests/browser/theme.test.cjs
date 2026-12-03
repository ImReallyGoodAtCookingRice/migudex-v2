const {before, after, test} = require("node:test");
const assert = require("node:assert/strict");
const {openBrowser} = require("./harness.cjs");

let app;
before(async () => { app = await openBrowser(); });
after(async () => { await app?.close(); });

test("first visits use Miku, and the header switch carries a choice across routes and tabs", async t => {
  const context = await app.browser.newContext({viewport: {width: 320, height: 760}, reducedMotion: "reduce"});
  t.after(() => context.close());
  const dex = await context.newPage(), hub = await context.newPage();
  await dex.goto(app.base + "/pokedex.html");
  const toggle = dex.getByRole("switch", {name: "Miku mode"});
  assert.equal(await toggle.isChecked(), true);
  assert.match(await dex.locator("#hero-name").innerText(), /Miku/);
  await hub.goto(app.base);
  await hub.locator(".plate-name").filter({hasText: "Classic Miku"}).waitFor();
  await toggle.focus();
  await dex.keyboard.press("Space");
  await hub.locator(".plate-name").filter({hasText: "Victini"}).waitFor();
  assert.equal(await dex.locator("#hero-name").innerText(), "Victini");
  for (const file of ["competitive.html","battle.html","pokedex.html","index.html"]) {
    await hub.goto(app.base + "/" + file);
    assert.equal(await hub.getByRole("switch", {name: "Miku mode"}).isChecked(), false);
    assert.equal(await hub.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, file);
    assert.equal(await hub.locator('link[rel="canonical"]').getAttribute("href"), app.base + "/" + file);
    assert.equal(await hub.locator(".theme-ribbon").count(), 0);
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

test("theme switches commit immediately and turning motion off cancels an in-flight sweep", async t => {
  const page = await app.browser.newPage({reducedMotion: "no-preference"});
  t.after(() => page.close());
  await page.goto(app.base + "/battle.html");
  const states = await page.evaluate(() => {
    const toggle = document.querySelector("[data-theme-switch]");
    toggle.click();
    const first = [toggle.getAttribute("aria-checked"), Boolean(document.querySelector(".theme-ribbon"))];
    toggle.click();
    document.querySelector(".experience-motion").click();
    return {first, checked: toggle.getAttribute("aria-checked"), disabled: window.MiguExperience.disabled};
  });
  assert.deepEqual(states, {first: ["false", true], checked: "true", disabled: true});
  await page.waitForFunction(() => !document.querySelector(".theme-ribbon"));
  await page.getByRole("switch", {name: "Miku mode"}).click();
  assert.equal(await page.locator(".theme-ribbon").count(), 0);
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
