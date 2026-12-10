
const {test, before, after} = require("node:test");
const assert = require("node:assert/strict");
const {openBrowser} = require("./harness.cjs");
let app;
before(async () => { app = await openBrowser(); });
after(async () => { await app?.close(); });

async function choose(page, name) {
  await page.getByRole("button", {name:"Customize appearance"}).click();
  const picker = page.getByRole("group", {name:"Theme switch animation", exact:true});
  await picker.getByRole("radio", {name, exact:true}).check();
  await page.getByRole("button", {name:"Done", exact:true}).click();
}
test("both recovered effects run across all routes and the choice persists", async t => {
  const page = await app.browser.newPage({reducedMotion:"no-preference"});
  t.after(() => page.close());
  const failures = [];
  page.on("pageerror", error => failures.push(error.message));
  await page.goto(app.base);
  const button = page.getByRole("switch",{name:"Miku mode"});
  for (const [choice, selector] of [["Portal", "#theme-transition"], ["Ribbon sweep", ".theme-ribbon"], ["Off", null]]) {
    await choose(page, choice);
    for (const route of ["index","pokedex","competitive","battle"]) {
      await page.goto(app.base + "/" + route + ".html");
      assert.equal(await page.locator("#theme-transition,.theme-ribbon").count(),0,"none on navigation");
      const next = !(await button.isChecked());
      await button.click();
      if(selector) await page.locator(selector).waitFor({state:"attached"});
      await page.waitForFunction(next => document.body.classList.contains("miku-colors") === next,next);
      await page.locator("#theme-transition,.theme-ribbon").waitFor({state:"detached"});
      assert.equal(await button.isChecked(),next);
    }
    await page.getByRole("button",{name:"Customize appearance"}).click();
    assert.ok(await page.getByRole("group",{name:"Theme switch animation",exact:true}).getByRole("radio",{name:choice,exact:true}).isChecked());
    await page.keyboard.press("Escape");
  }
  assert.deepEqual(failures,[]);
});

test("portal commits the palette when interrupted and is skipped with motion off", async t => {
  const page = await app.browser.newPage({reducedMotion:"no-preference",viewport:{width:390,height:844}});
  t.after(() => page.close());
  await page.goto(app.base + "/pokedex.html");
  await choose(page,"Portal");
  const button=page.getByRole("switch",{name:"Miku mode"});
  await button.click();
  await page.locator("#theme-transition").waitFor();
  await page.evaluate(() => document.querySelector(".experience-motion").click());
  await page.locator("#theme-transition").waitFor({state:"detached"});
  assert.equal(await button.isChecked(),false);
  await button.click();
  assert.equal(await button.isChecked(),true);
  assert.equal(await page.locator("#theme-transition,.theme-ribbon").count(),0);
  await page.locator(".experience-motion").click();
  await page.emulateMedia({reducedMotion:"reduce"});
  await button.click();
  assert.equal(await button.isChecked(),false);
  assert.equal(await page.locator("#theme-transition,.theme-ribbon").count(),0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test("the animation picker sits below the art and the Team Builder art has no rings", async t => {
  const page=await app.browser.newPage({viewport:{width:320,height:720},reducedMotion:"reduce"});
  t.after(()=>page.close());
  await page.goto(app.base+"/pokedex.html");
  await page.getByRole("checkbox",{name:"Disable hero animations"}).check();
  assert.equal(await page.locator("#hero-disable").evaluate(el=>getComputedStyle(el).appearance),"none");
  await page.getByRole("button",{name:"Customize appearance"}).click();
  const group=page.getByRole("group",{name:"Theme switch animation",exact:true});
  await group.getByRole("radio",{name:"Ribbon sweep"}).focus();
  await page.keyboard.press("ArrowLeft");
  const portal=group.getByRole("radio",{name:"Portal",exact:true});
  assert.ok(await portal.isChecked());
  assert.ok((await portal.boundingBox()).height>=44);
  assert.ok(await group.evaluate(el=>document.querySelector(".studio-scenes").compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING));
  assert.equal(await group.locator("select").count(),0);
  assert.equal(await page.locator(".studio-finish:has(input:checked) .studio-finish-mark").evaluate(el=>getComputedStyle(el).visibility),"visible");
  assert.ok(await page.locator("#miku-studio").evaluate(el=>el.scrollWidth<=el.clientWidth));
  await page.setViewportSize({width:1280,height:820});
  await page.goto(app.base+"/competitive.html");
  for(const name of ["Rotom","Scizor"]){
    const link=page.getByRole("link",{name:"Explore "+name+" builds"});
    await link.waitFor();
    assert.match(await link.getAttribute("href"),new RegExp("species="+name.toLowerCase()));
    assert.ok(await link.locator("img").evaluate(async img=>{await img.decode();return img.naturalWidth>0;}));
  }
  assert.equal(await page.locator(".builder-duo :is(.builder-ribbon,.builder-track,.builder-lights,.world-canvas)").count(),0);
});
