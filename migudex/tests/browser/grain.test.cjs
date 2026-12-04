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
    }
    await page.emulateMedia({reducedMotion: "reduce"});
    assert.equal(await backgroundChanged(), false);
  });
}

test("scroll gives the grain a bounded offset that settles independently of the page", async t => {
  const page = await app.browser.newPage({reducedMotion: "no-preference"});
  t.after(() => page.close());
  await page.goto(app.base + "/index.html");
  const y = await page.evaluate(async () => {
    scrollTo({top: 340, behavior: "instant"});
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const value = document.querySelector(".experience-atmosphere").style.transform;
    return [window.scrollY, new DOMMatrixReadOnly(value || "none").m42];
  });
  assert.equal(y[0], 340);
  assert.ok(y[1] < 0 && y[1] >= -16);
  await page.waitForFunction(() => !document.querySelector(".experience-atmosphere").style.transform);
  assert.equal(await page.evaluate(() => scrollY), 340);
});

test("idle grain remains visible at reading distance in both palettes", async t => {
  const page = await app.browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion: "no-preference"});
  t.after(() => page.close());
  // This gutter contains only the page ground, outside the headline and artwork.
  const clip = {x: 32, y: 120, width: 185, height: 150};
  await page.goto(app.base + "/index.html");
  await page.locator(".experience-atmosphere").waitFor();
  for (const miku of [false, true]) {
    await page.evaluate(mode => window.MiguTheme.set(mode), miku);
    await page.waitForTimeout(450);
    const first = await page.screenshot({clip});
    await page.waitForTimeout(225);
    const second = await page.screenshot({clip});
    const fraction = await page.evaluate(async frames => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", {willReadFrequently: true});
      const [a, b] = await Promise.all(frames.map(async data => {
        const img = new Image();
        img.src = "data:image/png;base64," + data;
        await img.decode();
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        return ctx.getImageData(0, 0, img.width, img.height).data;
      }));
      let visible = 0;
      for (let i = 0; i < a.length; i += 4) {
        const change = (a[i] - b[i]) * .2126 + (a[i + 1] - b[i + 1]) * .7152 + (a[i + 2] - b[i + 2]) * .0722;
        if (Math.abs(change) >= 12) visible++;
      }
      return visible / (a.length / 4);
    }, [first.toString("base64"), second.toString("base64")]);
    assert.ok(fraction >= .035, `Only ${(fraction * 100).toFixed(1)}% of the paper grain visibly moved`);
  }
});
