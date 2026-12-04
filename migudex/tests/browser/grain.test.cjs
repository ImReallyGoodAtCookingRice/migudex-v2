const {test, before, after} = require("node:test");
const assert = require("node:assert/strict");
const {openBrowser} = require("./harness.cjs");

let app;
before(async () => { app = await openBrowser(); });
after(async () => { await app?.close(); });

for (const width of [390, 1280]) {
  test("page grain moves on all four routes and can be stopped at " + width + "px", async t => {
    const page = await app.browser.newPage({viewport: {width, height: 760}, reducedMotion: "no-preference"});
    t.after(() => page.close());
    const clip = {x: 2, y: 250, width: width < 600 ? 9 : 30, height: 170};
    async function backgroundChanged() {
      const first = await page.screenshot({clip});
      await page.waitForTimeout(280);
      return !(await page.screenshot({clip})).equals(first);
    }
    for (const file of ["index","pokedex","competitive","battle"]) {
      await page.goto(app.base + "/" + file + ".html");
      const field = page.locator(".experience-atmosphere");
      await field.waitFor();
      assert.equal(await field.getAttribute("aria-hidden"), "true");
      assert.equal(await field.evaluate(el => getComputedStyle(el).pointerEvents), "none");
      assert.equal(await backgroundChanged(), true, file + " should have visible motion");
      await page.locator(".experience-motion").click();
      assert.equal(await backgroundChanged(), false, file + " should have a still background");
      await page.locator(".experience-motion").click();
      await page.emulateMedia({reducedMotion: "reduce"});
      assert.equal(await backgroundChanged(), false, file + " should honor the system preference");
      await page.emulateMedia({reducedMotion: "no-preference"});
    }
  });
}

test("native scroll keeps the grain anchored to the viewport", async t => {
  const page = await app.browser.newPage({reducedMotion: "no-preference"});
  t.after(() => page.close());
  await page.goto(app.base + "/index.html");
  const field = page.locator(".experience-atmosphere");
  await field.waitFor();
  const positions = await field.evaluate(async element => {
    const positions = [];
    for (const target of [0, 340, 120]) {
      scrollTo({top: target, behavior: "instant"});
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const {x, y} = element.getBoundingClientRect();
      positions.push({top: scrollY, x, y});
    }
    return positions;
  });
  assert.deepEqual(positions.map(p => p.top), [0, 340, 120]);
  for (const p of positions) {
    assert.equal(p.y, positions[0].y);
    assert.equal(p.x, positions[0].x);
  }
  // At a fixed animation phase the viewport gutter should contain exactly
  // the same texture, even with a different part of the page behind it.
  await page.emulateMedia({reducedMotion: "reduce"});
  const clip = {x: 2, y: 250, width: 9, height: 170};
  const before = await page.screenshot({clip});
  await page.evaluate(() => scrollTo({top: 340, behavior: "instant"}));
  assert.equal((await page.screenshot({clip})).equals(before), true);
});

// Compare the pixels reaching the screen. A fine texture can move in place
// while staying within a few luminance levels of the surrounding paper.
function grainMeasurements(frames) {
  return Promise.all(frames.map(async base64 => {
    const img = new Image();
    img.src = "data:image/png;base64," + base64;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const rgba = ctx.getImageData(0, 0, img.width, img.height).data;
    const luma = new Float32Array(img.width * img.height);
    for (let i = 0; i < luma.length; i++) {
      const channel = i * 4;
      luma[i] = .2126 * rgba[channel] + .7152 * rgba[channel + 1] + .0722 * rgba[channel + 2];
    }
    return {luma, width: img.width};
  })).then(images => {
    const changes = [], localContrast = [];
    for (let frame = 0; frame < images.length; frame++) {
      const {luma, width} = images[frame];
      // Compare nearby rows so a gradual shift in the scene's background
      // color does not count as a bright fleck.
      const neighbor = width * Math.round(devicePixelRatio * 4);
      for (let i = 0; i < luma.length; i++) {
        if (frame) changes.push(Math.abs(luma[i] - images[frame - 1].luma[i]));
        if (i >= neighbor) localContrast.push(Math.abs(luma[i] - luma[i - neighbor]));
      }
    }
    const stats = samples => {
      samples.sort((a, b) => a - b);
      return {
        mean: samples.reduce((sum, n) => sum + n, 0) / samples.length,
        p95: samples[Math.floor(samples.length * .95)],
        bright: samples.filter(n => n > 14).length / samples.length,
      };
    };
    return {motion: stats(changes), texture: stats(localContrast)};
  });
}

for (const {width, dpr, clip} of [
  {width: 1440, dpr: 1, clip: {x: 32, y: 120, width: 160, height: 130}},
  {width: 390, dpr: 2, clip: {x: 2, y: 250, width: 9, height: 170}},
]) {
  test(`both palettes read as a moving solid-color texture at ${width}px`, async t => {
    const page = await app.browser.newPage({
      viewport: {width, height: 900}, deviceScaleFactor: dpr, reducedMotion: "no-preference",
    });
    t.after(() => page.close());
    await page.goto(app.base + "/index.html");
    await page.locator(".experience-atmosphere").waitFor();
    for (const miku of [false, true]) {
      await page.evaluate(mode => window.MiguTheme.set(mode), miku);
      await page.waitForTimeout(900);
      const frames = [];
      for (const delay of [0, 420, 550, 460]) {
        if (delay) await page.waitForTimeout(delay);
        frames.push((await page.screenshot({clip})).toString("base64"));
      }
      const {motion, texture} = await page.evaluate(grainMeasurements, frames);
      const label = (miku ? "Miku" : "Victini") + " " + JSON.stringify({motion, texture});
      t.diagnostic(label);
      assert.ok(motion.mean > .08 && motion.mean < 2.5, label);
      assert.ok(motion.p95 <= 6 && motion.bright < .002, label);
      assert.ok(texture.p95 <= 10 && texture.bright < .005, label);
    }
  });
}
