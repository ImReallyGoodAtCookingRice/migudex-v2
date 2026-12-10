const test = require("node:test");
const assert = require("node:assert/strict");
const {openBrowser} = require("./harness.cjs");

test("first-screen Pokédex search works at phone and desktop sizes without replacing the hero", async () => {
  const app = await openBrowser();
  try {
    for (const viewport of [{width:320,height:640},{width:1366,height:850}]) {
      const page = await app.browser.newPage({viewport,hasTouch:viewport.width < 500,reducedMotion:"reduce"});
      await page.goto(app.base + "/pokedex.html",{waitUntil:"domcontentloaded"});
      const field = page.locator("#hero-search");
      await field.waitFor();
      const bounds = await page.locator("#hero-search-form").boundingBox();
      assert.ok(bounds.y >= 0 && bounds.y + bounds.height < viewport.height);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
      await page.waitForFunction(() => document.querySelector("#hero-image").naturalWidth > 0);
      const image = await page.locator("#hero-image").evaluate(node => node.currentSrc);
      assert.match(image,/sakura/i);
      await field.fill("#0494");
      assert.equal(await page.evaluate(() => scrollY),0);
      if (viewport.width < 500) await page.locator("#hero-search-form button").tap();
      else await field.press("Enter");
      assert.equal(await page.locator("#search").inputValue(),"#0494");
      assert.equal(await page.locator("#grid .pokemon-card").count(),1);
      assert.match(await page.locator("#grid").innerText(),/Victini/);
      assert.equal(await page.evaluate(() => document.activeElement.id),"result-count");
      assert.ok(await page.evaluate(() => {const r=document.querySelector("#result-count").getBoundingClientRect();return r.top>=0&&r.bottom<innerHeight}));
      assert.equal(await page.locator("#hero-image").evaluate(node => node.currentSrc),image);
      await page.locator("#search").fill("Rotom");
      assert.equal(await field.inputValue(),"Rotom");
      await page.locator("#reset").click();
      assert.equal(await field.inputValue(),"");
      await page.close();
    }
  } finally { await app.close(); }
});
