import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {SHOWCASE_MODELS,REVIEWED_PREPARED_HULL_MODELS} from '../shared/ship-assets.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://127.0.0.1:5173/');
 // Wait for the stable layout after the City/Babylon5 font swap.
 await page.getByTestId('model-3d-preview').waitFor({state:'visible'});
 await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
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
   const close=dialog.getByRole('button',{name:'Close',exact:true});
   assert.ok(await dialog.evaluate(el=>el.matches(':modal')),id+' is not a native modal');
   const closeBox=await close.boundingBox();assert.ok(closeBox.width>=44&&closeBox.height>=44,id+' close touch target');
   await dialog.locator('.showcase-scs-content').evaluate(el=>{el.scrollTop=el.scrollHeight;});
   assert.deepEqual(await close.boundingBox(),closeBox,id+' close moved during sheet scrolling');
   await close.tap();await dialog.waitFor({state:'detached'});
   assert.equal(await page.getByTestId('model-scs-preview').evaluate(el=>el===document.activeElement),true,id+' focus not restored');
  }
 }
 console.log('PASS all model preview sheets: '+JSON.stringify(all));

 assert.equal(all.length,SHOWCASE_MODELS.length);
 for(const width of [852,1280]){await page.setViewportSize({width,height:844});await layout();}
 await page.getByTestId('model-3d-preview').click();assert.equal(await page.getByTestId('model-3d-preview').innerText(),'Close 3D Viewer');await page.getByTestId('model-3d-preview').click();await layout();
 console.log('PASS consistent two-button placement on mobile, landscape and desktop');
 // Exercise native modality and the retained 3D canvas on an actual hull.
 await page.setViewportSize({width:390,height:844});await page.locator('#model-race-choice').selectOption('centauri');
 const hull=SHOWCASE_MODELS.find(m=>m.id==='attack-cruiser-rc2'&&showcaseSheet(m)?.kind==='hull');
 assert.ok(hull);await page.locator('#vorchan-model-choice').selectOption(hull.id);
 const preview=page.getByTestId('model-scs-preview'),modelButton=page.getByTestId('model-3d-preview');
 await modelButton.click();const canvas=page.locator('.model-showcase-canvas canvas');await canvas.waitFor();const canvasHandle=await canvas.elementHandle();
 const previousOverflow=await page.evaluate(()=>({inline:document.documentElement.style.overflow,computed:getComputedStyle(document.documentElement).overflowY}));
 for(const method of ['escape','touch','backdrop','touch']){
  await preview.tap();const dialog=page.getByRole('dialog');await dialog.waitFor();
  assert.equal(await page.locator('.model-viewer-wrap').getAttribute('data-model-paused'),'true');
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).overflowY),'hidden');
  assert.ok(await dialog.getByRole('button',{name:'Close',exact:true}).evaluate(el=>el===document.activeElement));
  if(method==='escape')await page.keyboard.press('Escape');
  else if(method==='backdrop')await page.mouse.click(1,1);
  else await dialog.getByRole('button',{name:'Close',exact:true}).tap();
  await dialog.waitFor({state:'detached'});
  assert.equal(await page.locator('.model-viewer-wrap').getAttribute('data-model-paused'),'false');
  assert.equal(await canvasHandle.evaluate(el=>el===document.querySelector('.model-showcase-canvas canvas')),true,'3D canvas was recreated');
  assert.deepEqual(await page.evaluate(()=>({inline:document.documentElement.style.overflow,computed:getComputedStyle(document.documentElement).overflowY})),previousOverflow);
 }
 await modelButton.click();
 console.log('PASS native modal dismissal, focus/scroll restoration, 3D suspension and canvas retention');
 // The open pose is a viewer state, never an additional selectable ship.
 await page.locator('#model-race-choice').selectOption('vorlon');
 const choices=page.locator('#vorchan-model-choice'),toggle=page.getByTestId('model-petal-toggle');
 assert.ok(!(await choices.locator('option').evaluateAll(os=>os.map(o=>o.value))).includes('vorlon-transport-open'));
 await choices.selectOption('vorlon-transport-v2-2e-sf');await modelButton.click();
 const view=page.locator('.model-showcase-canvas'),status=page.locator('.model-viewer-status');
 await status.getByText(/drag to rotate/).waitFor();
 await page.getByRole('button',{name:'+ Zoom In',exact:true}).click();
 const z=await view.getAttribute('data-camera-zoom');
 await toggle.click();assert.equal(await toggle.innerText(),'Close Petals');assert.equal(await toggle.getAttribute('aria-pressed'),'true');
 await status.getByText(/drag to rotate/).waitFor();assert.equal(await view.getAttribute('data-petal-pose'),'open');assert.equal(await view.getAttribute('data-camera-zoom'),z);
 assert.equal(await choices.inputValue(),'vorlon-transport-v2-2e-sf');
 await preview.click();await page.getByRole('dialog').getByRole('link',{name:'Open SVG',exact:true}).waitFor();assert.equal(await page.getByRole('dialog').getByRole('link',{name:'Open SVG',exact:true}).getAttribute('href'),showcaseSheet(SHOWCASE_MODELS.find(m=>m.id==='vorlon-transport-v2-2e-sf')).url);await page.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();
 await toggle.click();assert.equal(await toggle.innerText(),'Open Petals');assert.equal(await view.getAttribute('data-petal-pose'),'closed');
 await choices.selectOption('vorlon-strike-cruiser-v1-2e-wa');await toggle.waitFor();assert.equal(await toggle.innerText(),'Open Petals');await toggle.click();
 await choices.selectOption('vorlon-light-cruiser-v2-2e-sf');assert.equal(await toggle.count(),0);
 await choices.selectOption('vorlon-heavy-fighter');await toggle.waitFor();assert.equal(await toggle.innerText(),'Open Petals');await modelButton.click();
 console.log('PASS Vorlon viewer petal toggle, SCS identity, zoom retention and selection reset');
 // All Shadow models share orthographic comparison scale. Switching models
 // must retain the user's zoom, including the stacked Double Cruiser.
 await page.locator('#model-race-choice').selectOption('shadows');
 async function selectShadow(id){
  const candidates=[id,...Object.keys(REVIEWED_PREPARED_HULL_MODELS).filter(key=>REVIEWED_PREPARED_HULL_MODELS[key]===id)];
  await page.waitForFunction(ids=>Array.from(document.querySelector('#vorchan-model-choice').options).some(o=>ids.includes(o.value)),candidates);
  const options=await choices.locator('option').evaluateAll(os=>os.map(o=>o.value));
  const resolved=options.includes(id)?id:options.find(key=>REVIEWED_PREPARED_HULL_MODELS[key]===id);
  assert.ok(resolved,'Missing Shadow model '+id);await choices.selectOption(resolved);
  return SHOWCASE_MODELS.find(m=>m.id===resolved);
 }
 await selectShadow('shadow-cruiser');await modelButton.click();
 await status.getByText(/drag to rotate/).waitFor();
 assert.equal(await view.getAttribute('data-camera-projection'),'orthographic');
 await page.getByRole('button',{name:'+ Zoom In',exact:true}).click();
 const shadowZoom=await view.getAttribute('data-camera-zoom');assert.ok(Number(shadowZoom)>1);
 for(const id of ['shadow-double-cruiser','shadow-battle-cruiser','shadow-fighter','shadow-patrol-cruiser-v1-2e-wa','shadow-destroyer-v2-2e-sf','shadow-scout-v2-2e-sf','shadow-strike-destroyer-v4-2e-v4','shadow-cruiser']){
  const model=await selectShadow(id);
  await page.waitForFunction(({label})=>document.querySelector('.model-viewer-status')?.textContent.startsWith(label)&&document.querySelector('.model-viewer-status')?.textContent.includes('drag to rotate'),{label:model.label});
  assert.equal(await view.getAttribute('data-camera-projection'),'orthographic',id);
  assert.equal(await view.getAttribute('data-camera-zoom'),shadowZoom,id);
 }
 await modelButton.click();
 console.log('PASS common Shadow camera projection and zoom retention across model selections');
 assert.deepEqual(errors,[]);
 await mkdir('browser-screens/showcase-scs',{recursive:true});await writeFile('browser-screens/showcase-scs/results.json',JSON.stringify(all,null,2));
}finally{await browser.close();}
