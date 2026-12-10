
const {test,before,after}=require("node:test");
const assert=require("node:assert/strict");
const {openBrowser}=require("./harness.cjs");
let app;
before(async()=>{app=await openBrowser();});
after(async()=>{await app?.close();});

test("matching square checkbox markers stay keyboard usable on both pages",async t=>{
 const page=await app.browser.newPage({reducedMotion:"reduce"});
 t.after(()=>page.close());
 await page.goto(app.base+"/pokedex.html");
 let base;
 for(const id of ["hero-disable","legendary","shiny","disable-animations"]){
   const box=page.locator("#"+id);
   const style=await box.evaluate(el=>{const css=getComputedStyle(el);return [css.appearance,css.borderRadius,css.width,css.height,css.backgroundColor];});
   base??=style;
   assert.equal(style[0],"none");
   assert.deepEqual(style.slice(1),base.slice(1),id);
 }
 const shiny=page.locator("#shiny");
 await shiny.focus();
 await page.keyboard.press("Space");
 assert.ok(await shiny.isChecked());
 assert.match(await shiny.evaluate(el=>getComputedStyle(el,"::before").borderBottomStyle),/solid/);
 await page.goto(app.base+"/competitive.html");
 const sourced=page.locator("#only-builds");
 const style=await sourced.evaluate(el=>{const css=getComputedStyle(el);return [css.appearance,css.borderRadius,css.width,css.height,css.backgroundColor];});
 assert.deepEqual(style,base);
});

test("native pickers use the Pokédex menu palette and still choose real values",async t=>{
 const page=await app.browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"});
 t.after(()=>page.close());
 assert.ok(await page.evaluate(()=>CSS.supports("appearance","base-select")));
 await page.goto(app.base+"/pokedex.html");
 await page.locator("#sort-trigger").click();
 const ref=await page.locator("#sort-list").evaluate(el=>getComputedStyle(el).backgroundColor);
 await page.goto(app.base+"/competitive.html");
 const goal=page.locator("#strategy-goal");
 await goal.scrollIntoViewIfNeeded();
 await goal.click();
 assert.ok(await goal.evaluate(el=>el.matches(":open")));
 const details=await goal.evaluate(el=>{
   const picker=getComputedStyle(el,"::picker(select)");
   const option=el.selectedOptions[0];
   return {background:picker.backgroundColor,radius:picker.borderRadius,check:getComputedStyle(option,"::checkmark").content,number:getComputedStyle(option,"::before").content};
 });
 assert.equal(details.background,ref);
 assert.equal(details.radius,"14px");
 assert.match(details.number,/counter/);
 assert.match(details.check,/✓/);
 await page.keyboard.press("ArrowDown");
 await page.keyboard.press("Enter");
 assert.equal(await goal.inputValue(),"offense");
 for (const route of ["competitive.html","battle.html"]) {
   await page.goto(app.base+"/"+route);
   const formats=page.locator(route.startsWith("battle")?"#battle-mode":"#generation");
   assert.equal(await formats.evaluate(el=>getComputedStyle(el).appearance),"base-select");
 }
});
