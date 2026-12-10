
const {test, before, after} = require("node:test");
const assert = require("node:assert/strict");
const {openBrowser} = require("./harness.cjs");
let app;
before(async () => { app = await openBrowser(); });
after(async () => { await app?.close(); });

test("navigating with saved art never requests the default portrait first", async t => {
  for (const [width, folder] of [[1280, ""], [390, "preview/"]]) {
    const page = await app.browser.newPage({viewport: {width, height: 845}});
    t.after(() => page.close());
    await page.addInitScript(() => localStorage.setItem("migudex-settings", JSON.stringify({scene: "night", backgroundFinish: "solid"})));
    const portraits = [];
    page.on("request", req => {
      const p = new URL(req.url()).pathname;
      if (/\/assets\/miku\/(?:preview\/)?stage-/.test(p)) portraits.push(p);
    });
    await page.goto(app.base + "/battle.html");
    for (const [label, selector] of [["Home", ".plate-image"], ["Pok\u00e9dex", "#hero-image"]]) {
      portraits.length = 0;
      await page.locator(".site-header nav").getByRole("link", {name:label, exact:true}).click();
      const src = await page.locator(selector).evaluate(async img => {
        await img.decode();
        return new URL(img.currentSrc).pathname;
      });
      assert.equal(src, "/assets/miku/" + folder + "stage-night.webp");
      assert.deepEqual([...new Set(portraits)], [src]);
      assert.equal(await page.locator("body").getAttribute("data-background-finish"), "solid");
    }
  }
});

test("all logos share the starburst and rattle, and respect Motion off", async t => {
  const page = await app.browser.newPage({viewport: {width:1280,height:845}, reducedMotion:"no-preference"});
  t.after(() => page.close());
  for (const route of ["index", "pokedex", "competitive", "battle"]) {
    await page.mouse.move(500, 250);
    await page.goto(app.base + "/" + route + ".html");
    const logo = page.locator(".site-header :is(.brand,.hub-brand)");
    await logo.hover();
    assert.equal(await logo.locator(".hover-spark").count(), 9, route);
    assert.match(await logo.locator("img").evaluate(img => getComputedStyle(img).animationName), /gentle-rattle/);
    await page.locator(".experience-motion").click();
    await logo.hover();
    assert.equal(await logo.locator(".hover-spark").count(), 0, route);
    assert.equal(await logo.locator("img").evaluate(img => getComputedStyle(img).animationName), "none");
    await page.locator(".experience-motion").click();
  }
});
