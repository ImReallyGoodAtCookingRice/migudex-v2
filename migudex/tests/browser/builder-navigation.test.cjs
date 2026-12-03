const {before, after, test} = require("node:test");
const assert = require("node:assert/strict");
const {openBrowser} = require("./harness.cjs");
const practice = require("../../battle-practice.js").teams.flat();
const {profile} = require("../../scripts/competitive.cjs");

let app;
before(async () => { app = await openBrowser(); });
after(async () => { await app?.close(); });

test("a full bench opens its team, and removing a member directs the phone to the next open slot", async t => {
  const page = await app.browser.newPage({viewport: {width: 320, height: 740}, reducedMotion: "reduce"});
  t.after(() => page.close());
  const extra = ["Great Tusk", "Gholdengo"].map(name => profile(name, "gen9ou").builds.find(build => build.valid).set);
  await page.addInitScript(team => localStorage.setItem("migudex-benches-v2", JSON.stringify({gen9ou: team})), [...practice, ...extra]);
  await page.goto(app.base + "/competitive.html");
  const start = page.getByRole("link", {name: "Review your team"});
  await start.focus();
  await page.keyboard.press("Enter");
  assert.equal(new URL(page.url()).hash, "#team");
  assert.equal(await page.evaluate(() => document.activeElement.id), "team");
  await page.getByRole("button", {name: "Remove Gholdengo"}).click();
  const choose = page.getByRole("link", {name: "Choose slot 6"});
  await choose.focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement.id), "pokemon-search");
  assert.equal(await page.locator("#roster-toggle").getAttribute("aria-expanded"), "true");
  assert.equal(await page.locator("#builder-team-size").textContent(), "5 / 6");
});

test("spotlight artwork uses keyboard activation and follows the playthrough generation", async t => {
  const page = await app.browser.newPage({viewport: {width: 1280, height: 800}, reducedMotion: "reduce"});
  t.after(() => page.close());
  await page.goto(app.base + "/competitive.html?gen=1&game=yellow&mode=games&species=tauros");
  const link = page.getByRole("link", {name: "Explore Jolteon builds"});
  await link.focus();
  assert.equal(await link.evaluate(el => getComputedStyle(el).outlineStyle), "solid");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => location.hash === "#strategy-panel" && document.activeElement.id === "strategy-panel");
  const url = new URL(page.url());
  assert.equal(url.searchParams.get("species"), "jolteon");
  assert.equal(url.searchParams.get("gen"), "1");
  assert.equal(url.searchParams.get("mode"), "games");
  assert.equal(url.searchParams.get("game"), "yellow");
  assert.equal(await page.locator(".profile-card h2").innerText(), "Jolteon");
  assert.ok(await page.locator("#strategy-panel").evaluate(el =>
    el.getBoundingClientRect().top >= document.querySelector(".builder-nav").getBoundingClientRect().bottom - 1));
});

test("the first teammate saved in a second tab activates coverage for an initially empty bench", async t => {
  const context = await app.browser.newContext({reducedMotion: "reduce"});
  t.after(() => context.close());
  const first = await context.newPage(), editor = await context.newPage();
  await first.goto(app.base + "/competitive.html");
  await first.locator("[data-use-plan]").waitFor();
  const initialTransfer = await first.evaluate(() => performance.getEntriesByType("resource").map(entry => entry.name));
  assert.ok(!initialTransfer.some(url => /\/data\.js$|\/api\/analysis-rules\?/.test(url)));
  await editor.goto(app.base + "/competitive.html");
  await editor.locator("[data-use-plan]").click();
  await editor.locator("#add-build").click();
  await first.getByRole("link", {name: "Choose slot 2"}).waitFor();
  await first.locator('[data-detail="coverage"] summary').click();
  await first.locator(".coverage-table").waitFor();
  assert.equal(await first.locator(".coverage-table tbody tr").count(), 18);
});
