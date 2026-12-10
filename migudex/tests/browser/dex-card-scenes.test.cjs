const assert = require("node:assert/strict");
const { test } = require("node:test");
const { openBrowser } = require("./harness.cjs");

test("all four Studio scenes share the transparent Pokédex card layout", async () => {
  const app = await openBrowser();
  try {
    for (const width of [320, 1440]) {
      const page = await app.browser.newPage({
        viewport: { width, height: 850 },
        hasTouch: width < 500,
        reducedMotion: "reduce",
      });
      try {
        await page.goto(app.base + "/pokedex.html");
        const strip = page.locator(".dex-scene-strip");
        const card = page.locator("#grid .pokemon-card").filter({
          has: page.getByRole("button", { name: "Spearow", exact: true }),
        });
        await card.waitFor();
        const treatments = new Map();
        const accents = new Set();
        for (const scene of ["Classic", "Snow", "Night", "Sakura"]) {
          const choice = strip.getByRole("button", { name: "Use " + scene + " Miku scene", exact: true });
          await choice.click();
          await page.waitForFunction(id => document.body.dataset.scene === id, scene.toLowerCase());
          assert.equal(await choice.getAttribute("aria-pressed"), "true");
          const { accent, ...style } = await card.locator(".card-body").evaluate(node => {
            const css = getComputedStyle(node);
            return {
              backgroundColor: css.backgroundColor,
              backgroundImage: css.backgroundImage,
              padding: css.padding,
              accent: getComputedStyle(document.body).getPropertyValue("--lime").trim(),
            };
          });
          treatments.set(scene, style);
          accents.add(accent);
        }
        for (const [scene, style] of treatments) {
          assert.equal(style.backgroundColor, "rgba(0, 0, 0, 0)", scene + " card color at " + width);
          assert.equal(style.backgroundImage, "none", scene + " card gradient at " + width);
          assert.deepEqual(style, treatments.get("Classic"), scene + " card spacing at " + width);
        }
        assert.equal(accents.size, 4);
        await page.reload();
        assert.equal(await page.locator("body").getAttribute("data-scene"), "sakura");
        const compare = card.getByRole("button", { name: "Compare Spearow" });
        await compare.focus();
        await page.keyboard.press("Enter");
        assert.equal(await compare.getAttribute("aria-pressed"), "true");
      } finally { await page.close(); }
    }
  } finally { await app.close(); }
});
