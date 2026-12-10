const {test, before, after} = require("node:test");
const assert = require("node:assert/strict");
const {openBrowser} = require("./harness.cjs");

let app;
before(async () => { app = await openBrowser(); });
after(async () => { await app?.close(); });

async function chooseFinish(page, name) {
  await page.getByRole("button", {name: "Customize appearance"}).click();
  const option = page.getByRole("group", {name: "Background", exact: true}).getByRole("radio", {name, exact: true});
  await option.focus();
  await page.keyboard.press("Space");
  await page.getByRole("button", {name: "Done", exact: true}).click();
}

test("Moving grain gives each route its own visible pattern at the shared faster pace", async t => {
  const page = await app.browser.newPage({reducedMotion: "no-preference"});
  t.after(() => page.close());
  const patterns = new Set();
  const routes = {index: "current", pokedex: "contours", competitive: "links", battle: "impact"};
  for (const [route, motif] of Object.entries(routes)) {
    await page.goto(app.base + "/" + route + ".html");
    const field = page.locator(".experience-atmosphere");
    await chooseFinish(page, "Matte grain");
    assert.equal(await field.evaluate(el => getComputedStyle(el, "::after").maskImage), "none");
    await chooseFinish(page, "Moving grain");
    const art = await field.evaluate(async el => {
      const paper = getComputedStyle(el, "::before");
      const ink = getComputedStyle(el, "::after");
      const src = ink.maskImage.match(/url\("([^"]+)"\)/)?.[1];
      if (!src) throw Error("Missing Moving grain image");
      const image = new Image();
      image.src = src;
      await image.decode();
      // Compare the decoded silhouettes on a common grid so renamed copies also fail.
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 32;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      return {
        path: new URL(src).pathname, alpha: Array.from(rgba.filter((_, i) => i % 4 === 3)),
        durations: [parseFloat(paper.animationDuration), parseFloat(ink.animationDuration)],
        running: [paper.animationPlayState, ink.animationPlayState],
      };
    });
    assert.equal(art.path, "/assets/grain-" + motif + ".webp", route);
    assert.ok(Math.max(...art.alpha) > Math.min(...art.alpha), route + " must have a visible silhouette");
    patterns.add(Buffer.from(art.alpha).toString("base64"));
    assert.deepEqual(art.running, ["running", "running"], route);
    assert.ok(Math.abs(art.durations[0] - 23.478 / 1.15) < .01, route + " paper speed");
    assert.ok(Math.abs(art.durations[1] - 30.435 / 1.15) < .01, route + " pattern speed");
  }
  assert.equal(patterns.size, Object.keys(routes).length, "each page must draw a different silhouette");
});

// Read the final composited pixels, including texture images and canvas artwork.
// The clip is an unobstructed strip of the page ground outside the content column.
async function samples(page, clip, delays) {
  const frames = [];
  for (const delay of delays) {
    if (delay) await page.waitForTimeout(delay);
    frames.push((await page.screenshot({clip})).toString("base64"));
  }
  return page.evaluate(async frames => {
    const images = await Promise.all(frames.map(async data => {
      const image = new Image();
      image.src = "data:image/png;base64," + data;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(image, 0, 0);
      return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    }));
    const first = images[0];
    const color = Array.from(first.slice(0, 3));
    let maxLocal = 0;
    const differences = images.slice(1).map(() => 0);
    for (let i = 0; i < first.length; i++) {
      if (i % 4 === 3) continue;
      maxLocal = Math.max(maxLocal, Math.abs(first[i] - color[i % 4]));
      for (let j = 1; j < images.length; j++) differences[j - 1] += Math.abs(first[i] - images[j][i]);
    }
    return {color, maxLocal, changes: differences.map(total => total / (first.length * .75))};
  }, frames);
}

for (const {width, dpr, clip} of [
  {width: 1280, dpr: 1, clip: {x: 2, y: 250, width: 24, height: 160}},
  // Sample the phone gutter beside the intro, above the shadows cast by the
  // builder's rule picker and the arena's first controls.
  {width: 390, dpr: 2, clip: {x: 2, y: 164, width: 7, height: 56}},
]) {
  test(`the same untextured Solid ground reaches all four pages at ${width}px`, async t => {
    const page = await app.browser.newPage({viewport: {width, height: 800}, deviceScaleFactor: dpr, reducedMotion: "reduce"});
    t.after(() => page.close());
    await page.addInitScript(() => localStorage.setItem("migudex-settings", JSON.stringify({scene: "classic", backgroundFinish: "solid", miku: JSON.parse(localStorage.getItem("migudex-settings"))?.miku})));
    for (const miku of [true, false]) {
      const expectedGround = miku ? [9, 15, 32] : [13, 17, 19];
      for (const route of ["index", "pokedex", "competitive", "battle"]) {
        await page.goto(app.base + "/" + route + ".html");
        await page.waitForFunction(() => document.body.dataset.backgroundFinish === "solid");
        const toggle = page.getByRole("switch", {name: "Miku mode"});
        if (await toggle.isChecked() !== miku) await toggle.click();
        const {maxLocal, color} = await samples(page, clip, [0]);
        assert.equal(maxLocal, 0, route + " must show a uniform ground in Solid");
        assert.deepEqual(color, expectedGround, route + " must use the original Home palette");
      }
    }
  });

  test(`matte has still texture and moving grain animates only while enabled at ${width}px`, async t => {
    const page = await app.browser.newPage({viewport: {width, height: 800}, deviceScaleFactor: dpr, reducedMotion: "no-preference"});
    t.after(() => page.close());
    await page.goto(app.base + "/index.html");
    for (const miku of [true, false]) {
      const toggle = page.getByRole("switch", {name: "Miku mode"});
      if (await toggle.isChecked() !== miku) await toggle.click();
      await chooseFinish(page, "Matte grain");
      const matte = await samples(page, clip, [650, 440]);
      assert.ok(matte.maxLocal >= 2, "Matte should have visible texture against the solid ground");
      assert.equal(matte.changes[0], 0, "Matte stays still with motion enabled");

      await chooseFinish(page, "Moving grain");
      const moving = await samples(page, clip, [650, 120, 1010]);
      t.diagnostic(JSON.stringify({miku, width, moving}));
      assert.ok(moving.changes[1] > .05, "Moving grain must visibly change during a second");
      assert.ok(moving.changes[0] <= moving.changes[1] + .5, "Nearby frames should progress smoothly");

      await page.locator(".experience-motion").click();
      assert.deepEqual((await samples(page, clip, [350, 490])).changes, [0], "Master motion freezes the ground");
      await page.locator(".experience-motion").click();
      await page.emulateMedia({reducedMotion: "reduce"});
      assert.deepEqual((await samples(page, clip, [350, 490])).changes, [0], "System motion freezes the ground");
      await page.emulateMedia({reducedMotion: "no-preference"});
    }
  });
}

test("a reduced-motion moving background remains anchored through native scrolling", async t => {
  const page = await app.browser.newPage({reducedMotion: "reduce"});
  t.after(() => page.close());
  await page.goto(app.base + "/index.html");
  await chooseFinish(page, "Moving grain");
  const field = page.locator(".experience-atmosphere");
  assert.equal(await field.getAttribute("aria-hidden"), "true");
  assert.equal(await field.evaluate(el => getComputedStyle(el).pointerEvents), "none");
  const clip = {x: 2, y: 250, width: 9, height: 160};
  await page.waitForTimeout(350);
  const before = await page.screenshot({clip});
  for (const y of [340, 120]) {
    await page.evaluate(y => scrollTo({top: y, behavior: "instant"}), y);
    assert.equal(await page.evaluate(() => scrollY), y);
    assert.ok((await page.screenshot({clip})).equals(before));
  }
});
