const {test, before, after} = require("node:test");
const assert = require("node:assert/strict");
const {openBrowser} = require("./harness.cjs");

let app;
before(async () => { app = await openBrowser(); });
after(async () => { await app?.close(); });

async function openPage(t, options = {}) {
  const page = await app.browser.newPage({reducedMotion: "no-preference", ...options});
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", msg => {
    if (msg.type() === "error" && /THREE\.|WebGLProgram|shader error/i.test(msg.text())) errors.push(msg.text());
  });
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  // Observe real indexed geometry submissions, not just a mounted canvas.
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const draw = gl.drawElements;
    window.drawnCanvases = new WeakSet();
    gl.drawElements = function (...args) {
      draw.apply(this, args);
      if (args[1] > 0) window.drawnCanvases.add(this.canvas);
    };
  });
  return page;
}

async function expectScene(page, selector) {
  await page.waitForFunction(selector => {
    const canvas = document.querySelector(selector);
    return canvas && window.drawnCanvases.has(canvas) && canvas.width > 0 && canvas.height > 0;
  }, selector);
  assert.equal(await page.locator(selector).evaluate(canvas => getComputedStyle(canvas).pointerEvents), "none");
}

test("Home and Team builder retain their illustrated layouts without 3D stages", async t => {
  const page = await openPage(t);
  const worldRequests = [];
  page.on("request", req => { if (/worlds\.js$|\.glb$/.test(req.url())) worldRequests.push(req.url()); });
  await page.goto(app.base);
  await page.locator('[data-plate-step="1"]').press("Enter");
  await page.locator('.feature-plate[data-tone="snow"]').waitFor();
  assert.ok(await page.locator(".plate-image").evaluate(async img => { await img.decode(); return img.naturalWidth > 0; }));
  assert.equal(await page.locator(".plate-surface .world-canvas").count(), 0);
  await page.locator('.site-header nav a[href="competitive.html"]').click();
  await page.locator(".builder-duo").waitFor({state: "attached"});
  assert.equal(await page.locator(".builder-duo .world-canvas").count(), 0);
  assert.deepEqual(worldRequests, []);
});

test("the Pokédex reuses one diorama as keyboard focus moves between cards", async t => {
  const page = await openPage(t, {reducedMotion: "reduce"});
  await page.goto(app.base + "/pokedex.html");
  const cards = page.locator("#grid .pokemon-card");
  await cards.first().scrollIntoViewIfNeeded();
  await cards.first().locator(".art-open").focus();
  await expectScene(page, "#grid .pokemon-card:first-child .dex-world-canvas");
  const canvas = await page.locator(".dex-world-canvas").elementHandle();
  await cards.nth(1).locator(".art-open").focus();
  await cards.nth(1).locator(".dex-world-canvas").waitFor();
  assert.equal(await canvas.evaluate(el => el === document.querySelector(".dex-world-canvas")), true);
  assert.equal(await page.locator(".dex-world-canvas").count(), 1);
});

test("the phone arena waits for a match, then stays rendered through a real turn", async t => {
  const page = await openPage(t, {viewport: {width: 390, height: 844}});
  const models = [];
  page.on("request", req => { if (req.url().endsWith(".glb")) models.push(req.url()); });
  await page.goto(app.base + "/battle.html");
  const start = page.getByRole("button", {name: "Start battle"});
  await page.waitForFunction(() => !document.getElementById("start-battle").disabled);
  assert.deepEqual(models, []);
  await start.click();
  const commit = page.getByRole("button", {name: "Commit choice"});
  await commit.click();
  await expectScene(page, ".battle-stage.world-ready > .world-canvas");
  assert.ok(models.some(url => /\/arena(-low)?\.glb$/.test(url)));
  await page.locator(".battle-stage").evaluate(stage => {
    stage.addEventListener("migu:arena-hit", event => { window.arenaHit = event.detail; });
  });
  // Keep Multiscale intact until the opponent attacks, avoiding a replacement prompt.
  await page.getByRole("radio", {name: /Dragon Dance/}).check();
  await commit.click();
  await page.getByRole("heading", {name: "Turn 2", exact: true}).waitFor();
  const hit = await page.evaluate(() => window.arenaHit);
  assert.ok(hit?.type && hit.x > .5 && hit.x + hit.dx < .5, "the CPU attack travels to the player's side");
  assert.equal(await page.locator(".battle-stage.world-ready canvas.world-canvas").count(), 1);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

