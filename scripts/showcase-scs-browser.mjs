import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:390,height:844}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://127.0.0.1:5173/');
 await page.evaluate(()=>document.fonts.ready);
 const all=[];
 async function layout(){
  const model=page.getByTestId('model-3d-preview'),scs=page.getByTestId('model-scs-preview');
  assert.equal(await model.innerText(),'Preview Model');assert.equal(await scs.innerText(),'Preview SCS');
  assert.equal(await page.locator('.model-showcase-actions').locator('button').count(),2);
  const a=await model.boundingBox(),b=await scs.boundingBox(),select=await page.locator('.model-showcase-controls').boundingBox();
  assert.ok(a&&b&&select);assert.ok(a.y>=select.y+select.height-1);assert.ok(Math.abs(a.y-b.y)<1&&Math.abs(a.width-b.width)<1&&Math.abs(a.height-b.height)<1&&b.x>=a.x+a.width+6);return [a,b];
 }
 const initial=await layout();
 for(const race of await page.locator('#model-race-choice option').evaluateAll(os=>os.map(o=>o.value))){
  await page.locator('#model-race-choice').selectOption(race);
  for(const id of await page.locator('#vorchan-model-choice option').evaluateAll(os=>os.map(o=>o.value))){
   await page.locator('#vorchan-model-choice').selectOption(id);
   const current=await layout();assert.deepEqual(current,initial,'button placement changed for '+id);
   if(SHOWCASE_MODELS.find(m=>m.id===id)?.sheetPending){assert.ok(await page.getByTestId('model-scs-preview').isDisabled());all.push({id,sheetPending:true});continue;}
   await page.getByTestId('model-scs-preview').click();
   const dialog=page.getByRole('dialog');const expected=showcaseSheet(SHOWCASE_MODELS.find(m=>m.id===id));await dialog.locator('svg.live-scs-page, .small-craft-card').first().waitFor({state:'visible'});
   if(expected.fighter){const card=dialog.locator('[data-fighter-card="'+expected.fighter.id+'"]');await card.waitFor();assert.equal(await card.locator('[data-fighter-damage-box]').count(),expected.fighter.fighterCount*expected.fighter.structureBoxes);assert.match(await card.innerText(),new RegExp(String(expected.fighter.combatPoints)));if(expected.fighter.ammunitionWeapon)await card.getByText('Ammunition Capacity',{exact:true}).waitFor();}
   if(expected.craft){const card=dialog.locator('[data-individual-craft-card="'+expected.craft.id+'"]');await card.waitFor();assert.equal(await card.locator('[data-craft-damage-box]').count(),expected.craft.boxes);assert.equal(await dialog.locator('svg.live-scs-page').count(),0);}
   const original=dialog.getByRole('button',{name:'View Original FCS',exact:true});if(await original.count()){await dialog.getByRole('img',{name:expected.fighter.name+' generated reference sheet'}).waitFor();await original.click();}
   const link=dialog.getByRole('link',{name:'Open SVG',exact:true});
   if(await link.count()){const url=await link.getAttribute('href');assert.equal(url,showcaseSheet(SHOWCASE_MODELS.find(m=>m.id===id)).url,id);assert.ok((await page.request.get(new URL(url,page.url()).href)).ok(),id+' SVG unavailable');if(url.endsWith('-reference-schematic.svg'))await dialog.locator('image[href="'+url+'"]').waitFor({state:'attached'});else await dialog.locator('g.scs-font-artwork').waitFor({state:'attached'});all.push({id,url});}
   else if(expected.craft){await dialog.getByRole('img',{name:expected.label+' control card'}).waitFor();assert.equal(await dialog.locator('[data-craft-damage-box]').count(),expected.craft.boxes);assert.equal(await dialog.locator('image').count(),0);all.push({id,craftReference:true});}
   else{await dialog.getByText('Read-only game catalogue reference. Original printed SVG has not yet been imported.').waitFor();all.push({id,reference:true});}
   await dialog.getByRole('button',{name:'Close',exact:true}).click();
  }
 }
 console.log('PASS all model preview sheets: '+JSON.stringify(all));

 assert.equal(all.length,SHOWCASE_MODELS.length);
 for(const width of [852,1280]){await page.setViewportSize({width,height:844});await layout();}
 await page.getByTestId('model-3d-preview').click();assert.equal(await page.getByTestId('model-3d-preview').innerText(),'Close 3D Viewer');await page.getByTestId('model-3d-preview').click();await layout();
 console.log('PASS consistent two-button placement on mobile, landscape and desktop');
 assert.deepEqual(errors,[]);
 await mkdir('browser-screens/showcase-scs',{recursive:true});await writeFile('browser-screens/showcase-scs/results.json',JSON.stringify(all,null,2));
}finally{await browser.close();}
