const assert = require("node:assert/strict");
const {before, after, test} = require("node:test");
const {openBrowser} = require("./harness.cjs");

let app;
before(async () => { app = await openBrowser(); });
after(async () => { await app?.close(); });

test("the header changes all four studio scenes across routes and tabs at phone width", async t => {
  const context = await app.browser.newContext({viewport: {width: 320,height: 700}, reducedMotion: "reduce"});
  t.after(() => context.close());
  const page = await context.newPage(), other = await context.newPage();
  await other.goto(app.base + "/competitive.html");
  const pairings = [["index.html","Sakura"],["pokedex.html","Snow"],["competitive.html","Night"],["battle.html","Classic"]];
  const grounds = new Set();
  for (const [route, name] of pairings) {
    await page.goto(app.base + "/" + route);
    const trigger = page.getByRole("button", {name: "Choose a Miku studio scene", exact: true});
    if (name === "Snow") await page.getByRole("switch", {name: "Miku mode"}).click();
    await trigger.focus();
    await page.keyboard.press("Enter");
    const studio = page.getByRole("dialog", {name: "Miku studio"});
    await studio.getByRole("button", {name,exact:true}).click();
    await other.waitForFunction(id => document.body.dataset.scene === id, name.toLowerCase());
    assert.ok(await page.getByRole("switch", {name:"Miku mode"}).isChecked());
    assert.equal(await studio.getByRole("button", {name,exact:true}).getAttribute("aria-pressed"),"true");
    grounds.add(await page.evaluate(() => getComputedStyle(document.body).getPropertyValue("--fx-ground").trim()));
    await studio.getByRole("button",{name:"Encore!"}).click();
    assert.match(await studio.locator("#miku-encore img").getAttribute("src"),/party-still/);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.activeElement?.hasAttribute("data-open-studio"));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await page.evaluate(() => {
      const brand = document.querySelector(".site-header .hub-brand,.site-header .brand").getBoundingClientRect();
      const tools = document.querySelector(".site-header .home-tools").getBoundingClientRect();
      return brand.right <= tools.left + 1 && tools.right <= innerWidth;
    }),true,route + " header controls fit");
    await page.reload();
    assert.equal(await page.evaluate(() => document.body.dataset.scene),name.toLowerCase());
  }
  assert.equal(grounds.size,4);
});

test("choosing a studio scene in a match preserves the turn, and Encore stops on closing", async t => {
  const page = await app.browser.newPage({reducedMotion:"no-preference"});
  t.after(() => page.close());
  await page.goto(app.base + "/battle.html");
  await page.getByRole("button",{name:"Start battle"}).click();
  await page.getByRole("button",{name:"Commit choice"}).waitFor();
  const before = await page.locator("#battle-heading").innerText();
  await page.getByRole("button",{name:"Choose a Miku studio scene"}).click();
  const dialog = page.getByRole("dialog",{name:"Miku studio"});
  await dialog.getByRole("button",{name:"Night",exact:true}).click();
  await dialog.getByRole("button",{name:"Encore!"}).click();
  assert.match(await dialog.locator("#miku-encore img").getAttribute("src"),/party\.gif/);
  await dialog.getByRole("button",{name:"Done"}).click();
  assert.match(await page.locator("#miku-encore img").getAttribute("src"),/dance-still/);
  assert.equal(await page.locator("#battle-heading").innerText(),before);
  assert.ok(await page.getByRole("button",{name:"Commit choice"}).isEnabled());
});

test("studio controls and destinations have separate hit targets at intermediate widths", async t => {
  const page = await app.browser.newPage();
  t.after(() => page.close());
  for (const route of ["index.html", "pokedex.html", "competitive.html", "battle.html"]) {
    await page.goto(app.base + "/" + route);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [761, 820, 1041, 1280]) {
      await page.setViewportSize({width, height: 780});
      const fits = await page.evaluate(() => {
        const header = document.querySelector(".site-header");
        const brand = header.querySelector(".brand,.hub-brand").getBoundingClientRect();
        const nav = header.querySelector("nav").getBoundingClientRect();
        const controls = header.querySelector(".home-tools button").getBoundingClientRect();
        const motion = header.querySelector(".experience-motion").getBoundingClientRect();
        return brand.right <= nav.left && nav.right <= controls.left && motion.right <= innerWidth;
      });
      assert.equal(fits, true, `${route} at ${width}px`);
    }
  }
});
