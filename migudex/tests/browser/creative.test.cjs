const { before, after, test } = require("node:test");
const assert = require("node:assert/strict");
const { openBrowser } = require("./harness.cjs");

let app;
before(async () => { app = await openBrowser(); });
after(async () => { await app?.close(); });

async function expectPlate(page, name) {
  await page.locator("#feature-plate .plate-name").filter({ hasText: name }).waitFor();
  const image = page.locator("#feature-plate .plate-image");
  await image.evaluate(element => element.decode());
  assert.ok(await image.evaluate(element => element.naturalWidth > 0));
  assert.ok(await page.locator("#feature-plate .plate-open").getAttribute("href"));
}

test("home art selector follows keyboard choices in each theme", async t => {
  const page = await app.browser.newPage({ viewport: { width: 1440, height: 900 } });
  t.after(() => page.close());
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(app.base);
  const next = page.locator('#feature-plate [data-plate-step="1"]');
  const previous = page.locator('#feature-plate [data-plate-step="-1"]');
  await expectPlate(page, "Victini");
  assert.equal(await page.locator("#feature-plate").getAttribute("aria-label"), "Featured Pok\u00e9mon");
  assert.match(await page.locator(".plate-catalog").textContent(), /National Pok\u00e9dex\s+\u2116\s*0494/);
  assert.match(await page.locator(".plate-open").textContent(), /View builds \u2197/);
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => Array.from(document.fonts).some(face =>
    face.family.includes("Mona MIGUDEX") && face.status === "loaded")),
    "the home poster loads its bundled typeface from the local server");
  assert.ok(await page.locator(".plate-index").evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 100),
    "the production stylesheet retains the large catalog numerals");
  await next.focus();
  await page.keyboard.press("Enter");
  await expectPlate(page, "Dragonite");
  const destination = new URL(await page.locator(".plate-open").getAttribute("href"), app.base);
  assert.equal(destination.searchParams.get("species"), "dragonite");
  assert.equal(destination.searchParams.get("gen"), "9");
  await next.press("Space");
  await expectPlate(page, "Gengar");
  await previous.press("Enter");
  await expectPlate(page, "Dragonite");
  await page.locator(".theme-button").click();
  for (const scene of ["Classic Miku", "Sakura Miku", "Snow Miku", "Night Miku"]) {
    await expectPlate(page, scene);
    await next.press("Enter");
  }
  await expectPlate(page, "Classic Miku");
  assert.deepEqual(errors, []);
});

test("the plate remains usable on a narrow reduced-motion phone without WebGL", async t => {
  const page = await app.browser.newPage({
    viewport: { width: 320, height: 720 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  t.after(() => page.close());
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      if (["webgl", "webgl2", "experimental-webgl"].includes(type)) return null;
      return getContext.call(this, type, ...args);
    };
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(app.base);
  await expectPlate(page, "Victini");
  assert.equal(await page.locator(".plate-fallback").isVisible(), true);
  const target = await page.locator('#feature-plate [data-plate-step="1"]').boundingBox();
  assert.ok(target.width >= 44 && target.height >= 44, "the button has a full touch target");
  await page.locator('#feature-plate [data-plate-step="1"]').tap();
  await expectPlate(page, "Dragonite");
  assert.equal(await page.evaluate(() => window.MiguExperience.enabled()), false);
  const extraWidth = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(extraWidth <= 1, `Phone layout overflows by ${extraWidth}px`);
  assert.deepEqual(errors, []);
});

test("the home gallery previews other scenes without overwriting the saved studio scene", async t => {
  const page = await app.browser.newPage();
  t.after(() => page.close());
  await page.goto(app.base);
  await page.evaluate(() => {
    localStorage.setItem("migudex-hub-theme", "miku");
    localStorage.setItem("migudex-settings", JSON.stringify({ scene: "snow", disableAnimations: true }));
  });
  await page.reload();
  await expectPlate(page, "Snow Miku");
  await page.locator('[data-plate-step="1"]').click();
  await expectPlate(page, "Night Miku");
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("migudex-settings")).scene), "snow");
  assert.equal(await page.evaluate(() => window.MiguExperience.enabled()), false);
  await page.reload();
  await expectPlate(page, "Snow Miku");
  await page.locator(".plate-open").click();
  await page.locator("dialog#miku-studio[open]").waitFor();
  assert.equal(await page.locator('.studio-scenes [data-scene="snow"]').getAttribute("aria-pressed"), "true");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("dialog#miku-studio").isVisible(), false);
});

test("the printed plate and its build link are usable with JavaScript disabled", async t => {
  const page = await app.browser.newPage({ javaScriptEnabled: false });
  t.after(() => page.close());
  await page.goto(app.base);
  await expectPlate(page, "Victini");
  assert.equal(await page.locator(".plate-steps").isVisible(), false);
  assert.equal(await page.locator(".plate-fallback").isVisible(), true);
  await page.locator(".plate-open").click();
  const next = new URL(page.url());
  assert.equal(next.pathname, "/competitive.html");
  assert.equal(next.searchParams.get("species"), "victini");
  assert.equal(next.searchParams.get("gen"), "8");
});

test("the Pokédex, workbench and battle room load their route styling", async t => {
  const page = await app.browser.newPage({ reducedMotion: "reduce" });
  t.after(() => page.close());
  for (const route of ["pokedex.html", "competitive.html", "battle.html"]) {
    const response = await page.goto(app.base + "/" + route);
    assert.equal(response.status(), 200);
    await page.locator("h1").first().waitFor();
    const rules = await page.evaluate(() => {
      const style = Array.from(document.styleSheets).find(sheet =>
        sheet.href && new URL(sheet.href).pathname.endsWith("/page-identities.css"));
      return style?.cssRules.length || 0;
    });
    assert.ok(rules > 0, route + " needs the shared route stylesheet");
  }
});
