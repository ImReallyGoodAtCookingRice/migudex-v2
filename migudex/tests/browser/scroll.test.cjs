const { before, after, test } = require("node:test");
const assert = require("node:assert/strict");
const { openBrowser } = require("./harness.cjs");

let app;
before(async () => { app = await openBrowser(); });
after(async () => { await app?.close(); });

const sceneSelector = "#explore [data-scroll-scene]";
const layerSelector = sceneSelector + " [data-scroll-layer]";

async function sampleAt(page, fraction) {
  await page.locator(sceneSelector).first().evaluate((scene, fraction) => {
    const { top, height } = scene.getBoundingClientRect();
    window.scrollTo({ top: scrollY + top - innerHeight + fraction * (innerHeight + height), behavior: "instant" });
  }, fraction);
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  return page.locator(layerSelector).first().evaluate(layer =>
    parseFloat(getComputedStyle(layer).translate.split(" ")[1] || "0"));
}

for (const fallback of [false, true]) {
  test("scene depth follows native scroll in both directions with " +
    (fallback ? "the measured fallback" : "the browser's preferred driver"), async t => {
    const page = await app.browser.newPage({ viewport: { width: 1152, height: 650 } });
    t.after(() => page.close());
    if (fallback) {
      await page.addInitScript(() => {
        const supports = CSS.supports.bind(CSS);
        CSS.supports = (...args) => !String(args[0]).startsWith("view-timeline-name:") && supports(...args);
      });
    }
    await page.goto(app.base);
    await page.evaluate(() => document.fonts.ready);
    const driver = await page.locator("html").getAttribute("data-scroll-driver");
    if (fallback) assert.equal(driver, "measured");
    else assert.ok(["native", "measured"].includes(driver));
    for (const position of [.25, .68, .42]) {
      const offset = await sampleAt(page, position);
      assert.ok(Math.abs(offset - (position * 24 - 12)) < .6,
        `At ${position} of the scene's travel, the ${driver} layer is at ${offset}px`);
    }
    await page.locator(".experience-motion").click();
    assert.equal(await sampleAt(page, .75), 0, "the in-app motion control restores static art");
    await page.locator(".experience-motion").click();
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(await sampleAt(page, .25), 0, "the OS motion preference restores static art");
    assert.equal(await page.locator("[data-scroll-reveal]").first().evaluate(el =>
      getComputedStyle(el).opacity), "1");
  });
}

test("sections remain readable and scenes stay still without JavaScript", async t => {
  const page = await app.browser.newPage({ javaScriptEnabled: false });
  t.after(() => page.close());
  await page.goto(app.base);
  assert.equal(await page.locator("#explore-title").evaluate(el => getComputedStyle(el).opacity), "1");
  assert.equal(await page.locator(layerSelector).first().evaluate(el => getComputedStyle(el).translate), "none");
  assert.ok(await page.locator("#explore a[href='pokedex.html']").isVisible());
});
