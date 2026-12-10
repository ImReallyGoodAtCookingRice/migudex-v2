const assert = require("node:assert/strict");
const {after, before, test} = require("node:test");
const {openBrowser} = require("./harness.cjs");

let app;
before(async () => { app = await openBrowser(); });
after(async () => { await app?.close(); });

const finishes = ["Solid", "Matte grain", "Moving grain"];

async function openBackground(page) {
  await page.getByRole("button", {name: "Customize appearance"}).click();
  return page.getByRole("group", {name: "Background", exact: true});
}

function expectFinish(page, finish, running) {
  return page.waitForFunction(([choice, active]) =>
    document.body.dataset.backgroundFinish === choice &&
    document.querySelector(".experience-atmosphere")?.hasAttribute("data-grain-running") === active,
  [finish, running]);
}

test("three keyboard choices persist across all pages, tabs and history on a 320px phone", async t => {
  const context = await app.browser.newContext({viewport: {width: 320, height: 690}, reducedMotion: "no-preference"});
  t.after(() => context.close());
  const page = await context.newPage(), other = await context.newPage();
  await other.goto(app.base + "/pokedex.html");
  const otherGroup = await openBackground(other);
  await page.goto(app.base + "/index.html");
  await page.evaluate(() => localStorage.setItem("migudex-settings", JSON.stringify({miku: false, scene: "sakura", heroDisabled: true, backgroundFinish: "solid"})));
  await page.reload();
  await expectFinish(page, "solid", false);
  const group = await openBackground(page);
  assert.equal(await group.getByRole("radio").count(), finishes.length);
  for (const name of finishes) assert.ok(await group.getByRole("radio", {name, exact: true}).isVisible());
  const solid = group.getByRole("radio", {name: "Solid", exact: true});
  assert.ok(await solid.isChecked());
  assert.ok(await solid.evaluate(input => document.activeElement === input), "Customize opens on the current finish");
  await page.keyboard.press("ArrowRight");
  assert.ok(await group.getByRole("radio", {name: "Matte grain"}).isChecked());
  await expectFinish(page, "matte", false);
  await expectFinish(other, "matte", false);
  assert.ok(await otherGroup.getByRole("radio", {name: "Matte grain"}).isChecked());
  await page.keyboard.press("ArrowRight");
  await expectFinish(page, "moving", true);
  assert.ok(await group.getByRole("radio", {name: "Moving grain"}).isChecked());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  await page.keyboard.press("Escape");
  const trigger = page.getByRole("button", {name: "Customize appearance"});
  await page.waitForFunction(() => document.activeElement?.hasAttribute("data-open-studio"));
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("migudex-settings"))),
    {miku: false, scene: "sakura", heroDisabled: true, backgroundFinish: "moving"});
  for (const route of ["competitive", "battle", "index", "pokedex"]) {
    await page.goto(app.base + "/" + route + ".html");
    await expectFinish(page, "moving", true);
    assert.ok(await (await openBackground(page)).getByRole("radio", {name: "Moving grain"}).isChecked());
    await page.getByRole("button", {name: "Done", exact: true}).click();
    assert.ok(await trigger.isVisible());
    assert.equal(await page.getByRole("switch", {name: "Miku mode"}).isChecked(), false);
  }
  await otherGroup.getByRole("radio", {name: "Solid", exact: true}).focus();
  await other.keyboard.press("Space");
  await expectFinish(page, "solid", false);
  await page.goBack();
  await expectFinish(page, "solid", false);
  await page.goForward();
  await expectFinish(page, "solid", false);
  assert.ok(await (await openBackground(page)).getByRole("radio", {name: "Solid", exact: true}).isChecked());
});

test("legacy explicit grain choices are honored and a saved finish takes precedence", async t => {
  const page = await app.browser.newPage();
  t.after(() => page.close());
  await page.goto(app.base);
  for (const [prefs, choice, label] of [
    [{movingGrain: true}, "moving", "Moving grain"],
    [{movingGrain: false}, "matte", "Matte grain"],
    [{movingGrain: true, backgroundFinish: "solid"}, "solid", "Solid"],
    [{backgroundFinish: "unknown"}, "moving", "Moving grain"],
  ]) {
    await page.evaluate(prefs => localStorage.setItem("migudex-settings", JSON.stringify(prefs)), prefs);
    await page.reload();
    await expectFinish(page, choice, choice === "moving");
    assert.ok(await (await openBackground(page)).getByRole("radio", {name: label, exact: true}).isChecked());
  }
});

test("master and system motion pause a chosen moving finish and restore it when eligible", async t => {
  const page = await app.browser.newPage({reducedMotion: "no-preference"});
  t.after(() => page.close());
  await page.goto(app.base + "/battle.html");
  await page.locator(".experience-motion").click();
  const group = await openBackground(page);
  const moving = group.getByRole("radio", {name: "Moving grain"});
  await moving.focus();
  await page.keyboard.press("Space");
  await expectFinish(page, "moving", false);
  assert.ok(await moving.isChecked());
  assert.match(await page.locator("#studio-grain-hint").innerText(), /Motion is off/);
  await page.keyboard.press("Escape");
  await page.locator(".experience-motion").click();
  await expectFinish(page, "moving", true);
  await page.emulateMedia({reducedMotion: "reduce"});
  await expectFinish(page, "moving", false);
  assert.ok(await (await openBackground(page)).getByRole("radio", {name: "Moving grain"}).isChecked());
  assert.match(await page.locator("#studio-grain-hint").innerText(), /device's reduced motion/);
  await page.emulateMedia({reducedMotion: "no-preference"});
  await expectFinish(page, "moving", true);
  assert.equal(await page.locator("#studio-grain-hint").isVisible(), false);
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent("pagehide", {persisted: true})));
  await expectFinish(page, "moving", false);
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent("pageshow", {persisted: true})));
  await expectFinish(page, "moving", true);
});
