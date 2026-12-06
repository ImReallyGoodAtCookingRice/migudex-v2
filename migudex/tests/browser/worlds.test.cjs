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

test("the studio respects both motion controls and navigation opens the 3D team stage", async t => {
  const page = await openPage(t);
  await page.goto(app.base);
  await expectScene(page, ".plate-surface.world-ready canvas.world-canvas");
  const motion = state => page.locator('.plate-surface[data-world-motion="' + state + '"]').waitFor();
  await motion("running");
  await page.locator(".experience-motion").click();
  await motion("still");
  await page.locator(".experience-motion").click();
  await motion("running");
  await page.emulateMedia({reducedMotion: "reduce"});
  await motion("still");
  await page.locator('.site-header nav a[href="competitive.html"]').click();
  await expectScene(page, ".builder-duo.world-ready > .world-canvas");
  assert.equal(await page.locator(".builder-duo").getAttribute("data-world-motion"), "still");
});

test("the studio recovers its existing canvas after losing the graphics context", async t => {
  const page = await openPage(t, {reducedMotion: "reduce"});
  await page.goto(app.base);
  const selector = ".plate-surface.world-ready canvas.world-canvas";
  await expectScene(page, selector);
  const canvas = await page.locator(selector).elementHandle();
  const supported = await canvas.evaluate(el => {
    const ext = el.getContext("webgl2").getExtension("WEBGL_lose_context");
    if (!ext) return false;
    window.restoreScene = () => ext.restoreContext();
    window.drawnCanvases.delete(el);
    ext.loseContext();
    return true;
  });
  if (!supported) return t.skip("No WEBGL_lose_context extension");
  await page.locator(selector).waitFor({state: "detached"});
  await page.locator('[data-plate-step="1"]').press("Enter");
  await page.locator('.feature-plate[data-tone="sakura"]').waitFor();
  await page.evaluate(() => window.restoreScene());
  await expectScene(page, selector);
  assert.ok(await canvas.evaluate(el => el === document.querySelector(".world-canvas")));
  assert.equal(await page.locator(".plate-surface").getAttribute("data-world-motion"), "still");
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

test("the original gallery works without WebGL or when a model download fails", async t => {
  for (const failure of ["webgl", "model"]) {
    const page = await openPage(t);
    if (failure === "webgl") {
      await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          if (type.includes("webgl")) return null;
          return original.call(this, type, ...args);
        };
      });
    } else {
      await page.route("**/*.glb", route => route.fulfill({status: 404}));
    }
    const failed = failure === "model" && page.waitForResponse(res => res.url().endsWith(".glb") && res.status() === 404);
    await page.goto(app.base);
    if (failed) await failed;
    await page.locator('[data-plate-step="1"]').press("Enter");
    await page.locator('.feature-plate[data-tone="sakura"]').waitFor();
    assert.ok(await page.locator(".plate-image").evaluate(async img => { await img.decode(); return img.naturalWidth > 0; }));
    assert.equal(await page.locator(".plate-surface.world-ready").count(), 0);
  }
});
