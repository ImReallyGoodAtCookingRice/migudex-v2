const { before, after, test } = require("node:test");
const assert = require("node:assert/strict");
const { openBrowser } = require("./harness.cjs");

let app;
before(async () => { app = await openBrowser(); });
after(async () => { await app?.close(); });

async function expectPlate(page, name) {
  await page.locator("#feature-plate .plate-name").filter({ hasText: name }).waitFor();
  const image = page.locator("#feature-plate .plate-image");
  await image.evaluate(element => element.decode());
  assert.ok(await image.evaluate(element => element.naturalWidth > 0));
  assert.ok(await page.locator("#feature-plate .plate-open").getAttribute("href"));
}

test("home art selector follows keyboard choices in each theme", async t => {
  const page = await app.browser.newPage({ viewport: { width: 1440, height: 900 } });
  t.after(() => page.close());
  await page.addInitScript(() => localStorage.setItem("migudex-hub-theme", "victini"));
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(app.base);
  const next = page.locator('#feature-plate [data-plate-step="1"]');
  const previous = page.locator('#feature-plate [data-plate-step="-1"]');
  await expectPlate(page, "Victini");
  assert.equal(await page.locator("#feature-plate").getAttribute("aria-label"), "Featured Pok\u00e9mon");
  assert.match(await page.locator(".plate-catalog").textContent(), /National Pok\u00e9dex\s+\u2116\s*0494/);
  assert.equal((await page.locator(".plate-open").textContent()).trim(), "View builds");
  assert.match(await page.locator(".plate-open use").getAttribute("href"), /#arrow-up-right$/);
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => Array.from(document.fonts).some(face =>
    face.family.includes("Mona MIGUDEX") && face.status === "loaded")),
    "the home poster loads its bundled typeface from the local server");
  assert.equal(await page.locator(".plate-count").textContent(), "01 / 03");
  await next.focus();
  await page.keyboard.press("Enter");
  await expectPlate(page, "Dragonite");
  const destination = new URL(await page.locator(".plate-open").getAttribute("href"), app.base);
  assert.equal(destination.searchParams.get("species"), "dragonite");
  assert.equal(destination.searchParams.get("gen"), "9");
  await next.press("Space");
  await expectPlate(page, "Gengar");
  await previous.press("Enter");
  await expectPlate(page, "Dragonite");
  await page.locator(".theme-button").click();
  for (const scene of ["Classic Miku", "Sakura Miku", "Snow Miku", "Night Miku"]) {
    await expectPlate(page, scene);
    await page.waitForFunction(() => document.querySelectorAll(".plate-light").length === 1);
    const tone = scene.split(" ")[0].toLowerCase();
    assert.equal(await page.locator(".plate-light").getAttribute("data-tone"), tone);
    const visiblePaint = await page.locator(".plate-surface").evaluate(surface => ({
      field: getComputedStyle(surface.querySelector(".plate-light")).backgroundImage,
      backdrop: getComputedStyle(surface, "::before").backgroundImage,
      softening: getComputedStyle(surface.querySelector(".plate-image")).filter,
    }));
    assert.match(visiblePaint.field, /radial-gradient/);
    assert.doesNotMatch(visiblePaint.backdrop, /url\(/);
    assert.equal(visiblePaint.softening, "none");
    await next.press("Enter");
  }
  await expectPlate(page, "Classic Miku");
  assert.deepEqual(errors, []);
});

test("turning motion off during a gallery change settles both the portrait and its light", async t => {
  const page = await app.browser.newPage({ reducedMotion: "no-preference" });
  t.after(() => page.close());
  await page.addInitScript(() => localStorage.setItem("migudex-hub-theme", "victini"));
  await page.goto(app.base);
  await expectPlate(page, "Victini");
  // Stop the browser timelines halfway through so the preference change is
  // exercised even on a runner that cannot click twice within the 260ms fade.
  await page.evaluate(() => {
    const animate = window.MiguExperience.animate;
    window.MiguExperience.animate = (element, frames, options) => {
      const effect = animate(element, frames, options);
      if (effect && element.closest("#feature-plate")) {
        effect.pause();
        effect.currentTime = Number(options.duration) / 2;
      }
      return effect;
    };
  });
  await page.getByRole("button", { name: "Next feature" }).press("Enter");
  await expectPlate(page, "Dragonite");
  assert.equal(await page.locator(".plate-light").count(), 2);
  await page.locator(".experience-motion").click();
  await page.waitForFunction(() => document.querySelectorAll(".plate-light").length === 1);
  assert.equal(await page.locator(".plate-portrait img").count(), 1);
  assert.equal(await page.locator(".plate-light").getAttribute("data-tone"), "dragonite");
  assert.equal(await page.locator(".plate-image").evaluate(el => getComputedStyle(el).opacity), "1");
});

test("the plate remains usable on a narrow reduced-motion phone", async t => {
  const page = await app.browser.newPage({
    viewport: { width: 320, height: 720 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  t.after(() => page.close());
  await page.addInitScript(() => localStorage.setItem("migudex-hub-theme", "victini"));
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(app.base);
  await expectPlate(page, "Victini");
  assert.equal(await page.locator(".plate-field").isVisible(), true);
  assert.equal(await page.locator(".plate-surface img").count(), 1);
  const target = await page.locator('#feature-plate [data-plate-step="1"]').boundingBox();
  assert.ok(target.width >= 44 && target.height >= 44, "the button has a full touch target");
  await page.evaluate(() => {
    window.addedMotionLayers = [];
    const observer = new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes)
          if (node.matches?.(".plate-image-outgoing")) window.addedMotionLayers.push(node);
      }
    });
    observer.observe(document.querySelector(".plate-portrait"), { childList: true });
  });
  await page.locator('#feature-plate [data-plate-step="1"]').tap();
  await expectPlate(page, "Dragonite");
  assert.equal(await page.evaluate(() => window.MiguExperience.enabled()), false);
  assert.equal(await page.evaluate(() => window.addedMotionLayers.length), 0);
  const extraWidth = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(extraWidth <= 1, `Phone layout overflows by ${extraWidth}px`);
  assert.deepEqual(errors, []);
});

test("the home gallery previews other scenes without overwriting the saved studio scene", async t => {
  const page = await app.browser.newPage();
  t.after(() => page.close());
  await page.goto(app.base);
  await page.evaluate(() => {
    localStorage.setItem("migudex-hub-theme", "miku");
    localStorage.setItem("migudex-settings", JSON.stringify({ scene: "snow", disableAnimations: true }));
  });
  await page.reload();
  await expectPlate(page, "Snow Miku");
  await page.locator('[data-plate-step="1"]').click();
  await expectPlate(page, "Night Miku");
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("migudex-settings")).scene), "snow");
  assert.equal(await page.evaluate(() => window.MiguExperience.enabled()), false);
  await page.getByRole("link", {name: "Open studio for Night Miku"}).click();
  const studio = page.getByRole("dialog", {name: "Miku studio"});
  const night = studio.getByRole("button", {name: "Night", exact: true});
  assert.equal(await night.evaluate(button => button === document.activeElement), true);
  assert.equal(await night.getAttribute("aria-pressed"), "false");
  await studio.getByRole("button", {name: "Snow", exact: true}).click();
  await expectPlate(page, "Snow Miku");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".plate-open").evaluate(link => link === document.activeElement), true);
  await page.reload();
  await expectPlate(page, "Snow Miku");
  await page.locator(".plate-open").click();
  await page.locator("dialog#miku-studio[open]").waitFor();
  assert.equal(await page.locator('.studio-scenes [data-scene="snow"]').getAttribute("aria-pressed"), "true");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("dialog#miku-studio").isVisible(), false);
});

test("the Pokédex scene strip applies art and its legacy studio link returns to the header", async t => {
  const page = await app.browser.newPage({viewport: {width: 390, height: 844}, reducedMotion: "reduce"});
  t.after(() => page.close());
  await page.goto(app.base + "/pokedex.html#miku-studio");
  const studio = page.getByRole("dialog", {name: "Miku studio"});
  await studio.waitFor();
  await page.keyboard.press("Escape");
  const trigger = page.getByRole("button", {name: "Choose a Miku studio scene"});
  await page.waitForFunction(() => document.activeElement?.matches(".site-header [data-open-studio]"));
  await page.getByRole("switch", {name: "Miku mode"}).click();
  const strip = page.getByRole("group", {name: "Apply a Miku scene across MIGUDEX"});
  const snow = strip.getByRole("button", {name: "Use Snow Miku scene"});
  await snow.click();
  assert.ok(await snow.getAttribute("aria-pressed") === "true");
  assert.equal(await strip.locator('[aria-pressed="true"]').count(), 1);
  await page.locator("#hero-image").evaluate(image => image.decode());
  assert.match(await page.locator("#hero-image").evaluate(image => image.currentSrc), /preview\/stage-snow\.webp$/);
  await Promise.all((await strip.locator("img").all()).map(img => img.evaluate(node => node.decode())));
  await trigger.click();
  assert.equal(await studio.getByRole("button", {name: "Snow", exact: true}).getAttribute("aria-pressed"), "true");
});

test("the featured artwork and its build link are usable with JavaScript disabled", async t => {
  const page = await app.browser.newPage({ javaScriptEnabled: false });
  t.after(() => page.close());
  await page.goto(app.base);
  await expectPlate(page, "Victini");
  assert.equal(await page.locator(".plate-steps").isVisible(), false);
  assert.equal(await page.locator(".plate-field").isVisible(), true);
  assert.equal(await page.locator(".plate-surface img").count(), 1);
  await page.locator(".plate-open").click();
  const next = new URL(page.url());
  assert.equal(next.pathname, "/competitive.html");
  assert.equal(next.searchParams.get("species"), "victini");
  assert.equal(next.searchParams.get("gen"), "8");
});

test("the Pokédex, workbench and battle room load their route styling", async t => {
  const page = await app.browser.newPage({ reducedMotion: "reduce" });
  t.after(() => page.close());
  for (const route of ["pokedex.html", "competitive.html", "battle.html"]) {
    const response = await page.goto(app.base + "/" + route);
    assert.equal(response.status(), 200);
    await page.locator("h1").first().waitFor();
    const rules = await page.evaluate(() => {
      const style = Array.from(document.styleSheets).find(sheet =>
        sheet.href && new URL(sheet.href).pathname.endsWith("/page-identities.css"));
      return style?.cssRules.length || 0;
    });
    assert.ok(rules > 0, route + " needs the shared route stylesheet");
  }
});


test("a delayed portrait cannot replace the latest selection or its build link", async t => {
  const page = await app.browser.newPage();
  t.after(() => page.close());
  await page.addInitScript(() => localStorage.setItem("migudex-hub-theme", "victini"));
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  // Delay Dragonite even when its request came from the gallery's preload.
  const started = page.waitForRequest("**/assets/art/149.webp");
  await page.route("**/assets/art/149.webp", async route => { await gate; await route.continue(); });
  try {
    await page.goto(app.base, { waitUntil: "domcontentloaded" });
    await expectPlate(page, "Victini");
    const next = page.locator('[data-plate-step="1"]');
    await next.focus();
    await started;
    await next.press("Enter");
    assert.equal(await page.locator(".plate-image").getAttribute("alt"), "Victini");
    const response = page.waitForResponse("**/assets/art/149.webp");
    await next.press("Enter");
    await expectPlate(page, "Gengar");
    release();
    await response;
    await page.waitForFunction(() => !document.querySelector(".plate-image-outgoing"));
    assert.equal(await page.locator(".plate-image").getAttribute("alt"), "Gengar");
    assert.equal(await page.locator(".plate-count").textContent(), "03 / 03");
    assert.match(await page.locator(".plate-open").getAttribute("href"), /species=gengar/);
  } finally { release(); }
});

test("touching a destination lights its corners and cancelling the gesture releases it", async t => {
  const page = await app.browser.newPage({
    viewport: { width: 390, height: 875 }, hasTouch: true, isMobile: true, reducedMotion: "reduce",
  });
  t.after(() => page.close());
  await page.goto(app.base);
  const link = page.locator(".manual-dex");
  await link.scrollIntoViewIfNeeded();
  const box = await link.boundingBox();
  const session = await page.context().newCDPSession(page);
  const resting = await link.evaluate(element => getComputedStyle(element, "::after").opacity);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart", touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  });
  await page.waitForFunction(() => getComputedStyle(document.querySelector(".manual-dex"), "::after").opacity === "1");
  await session.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
  await page.waitForFunction(opacity =>
    getComputedStyle(document.querySelector(".manual-dex"), "::after").opacity === opacity, resting);
  assert.equal(await link.getAttribute("data-pressed"), null);
  assert.equal(new URL(page.url()).pathname, "/");
});

test("featured portrait and Explore illustrations stay centered inside the available space", async t => {
  const page = await app.browser.newPage({ reducedMotion: "reduce" });
  t.after(() => page.close());
  await page.addInitScript(() => localStorage.setItem("migudex-hub-theme", "victini"));
  await page.goto(app.base);
  for (const width of [320, 390, 768, 1440, 2440]) {
    await page.setViewportSize({ width, height: 860 });
    await expectPlate(page, "Victini");
    const measurements = await page.evaluate(async () => {
      const art = [...document.querySelectorAll(".plate-image, #explore .manual-pokemon")];
      // Lazy images below the fold are needed to check the actual painting, including
      // transparent margins, rather than the position of an empty element.
      art.forEach(image => image.loading = "eager");
      await Promise.all(art.map(image => image.decode()));
      return art.map(image => {
        const frame = image.closest(".plate-surface, .manual-scene").getBoundingClientRect();
        const box = image.getBoundingClientRect();
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 128;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(image, 0, 0, 128, 128);
        const rgba = ctx.getImageData(0, 0, 128, 128).data;
        let left = 128, top = 128, right = -1, bottom = -1;
        for (let p = 0; p < 128 * 128; ++p) {
          if (rgba[p * 4 + 3] < 32) continue;
          const x = p % 128, y = Math.floor(p / 128);
          left = Math.min(left, x); right = Math.max(right, x);
          top = Math.min(top, y); bottom = Math.max(bottom, y);
        }
        const fit = getComputedStyle(image).objectFit === "cover" ? Math.max : Math.min;
        const scale = fit(box.width / image.naturalWidth, box.height / image.naturalHeight);
        const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
        const x = box.x + (box.width - w) / 2, y = box.y + (box.height - h) / 2;
        const l = x + left * w / 128, r = x + (right + 1) * w / 128;
        const t = y + top * h / 128, b = y + (bottom + 1) * h / 128;
        return {
          name: image.alt, centerError: (l + r - frame.left - frame.right) / 2,
          // Content must survive both object-fit cropping and the enclosing artwork window.
          clearance: Math.min(l - Math.max(box.left, frame.left), Math.min(box.right, frame.right) - r,
            t - Math.max(box.top, frame.top), Math.min(box.bottom, frame.bottom) - b),
        };
      });
    });
    assert.equal(measurements.length, 3);
    for (const m of measurements) {
      assert.ok(Math.abs(m.centerError) <= 4, width + "px " + m.name + " center error " + m.centerError);
      assert.ok(m.clearance >= -2, width + "px " + m.name + " clipped by " + -m.clearance);
    }
    const bounds = await page.locator("#feature-plate").boundingBox();
    assert.ok(Math.abs(bounds.x - (width - bounds.x - bounds.width)) <= 2, "feature center " + width);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  }
});

test("a phone loads one studio preview and filters the field guide by region", async t => {
  const page = await app.browser.newPage({viewport: {width: 390, height: 844}, reducedMotion: "reduce"});
  t.after(() => page.close());
  for (const [route, selector] of [["/", ".plate-image"], ["/pokedex.html", "#hero-image"]]) {
    await page.goto(app.base + route);
    const sources = await page.locator(selector).evaluate(async image => {
      await image.decode();
      return performance.getEntriesByType("resource").map(r => new URL(r.name).pathname)
        .filter(p => /\/assets\/miku\/.*stage-.*\.webp$/.test(p));
    });
    assert.deepEqual([...new Set(sources)], ["/assets/miku/preview/stage-classic.webp"]);
  }
  const picker = page.locator("#generation-trigger");
  assert.equal(await page.locator("#region-stops").isVisible(), false);
  assert.ok((await picker.boundingBox()).height >= 44);
  await picker.click();
  await page.getByRole("option", {name: /Unova/}).click();
  assert.equal(await page.locator("#generation").inputValue(), "5");
  assert.match(await page.locator("#region-range").textContent(), /0494.*0649/);
  assert.equal(await page.locator(".art-open").first().getAttribute("data-open"), "494");
  await page.setViewportSize({width: 1280, height: 850});
  const unova = page.getByRole("button", {name: "Unova, generation 5"});
  assert.equal(await unova.getAttribute("aria-pressed"), "true");
  await page.getByRole("button", {name: "All regions"}).click();
  assert.equal(await page.locator("#generation").inputValue(), "");
});
