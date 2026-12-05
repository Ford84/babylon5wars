import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('browser-screens',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
page.setDefaultTimeout(30000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const save=label=>page.screenshot({path:'browser-screens/'+label+'.png'});
async function visible(locator){await locator.waitFor({state:'visible'});return locator;}
async function fitSheet(label){
 const dialog=await visible(page.getByRole('dialog'));
 const sheet=await visible(dialog.locator('svg.live-scs-page'));
 await sheet.locator('g.scs-font-artwork, image[href*="white-star-v3-schematic"]').first().waitFor({state:'attached'});
 assert.equal(await sheet.getAttribute('viewBox'),'0 0 612 792');
 const b=await sheet.boundingBox(),d=await dialog.boundingBox();
 assert.ok(b.width>0&&b.height>0&&b.x>=d.x-2&&b.x+b.width<=d.x+d.width+2,'SCS clipped horizontally: '+JSON.stringify({b,d}));
 await save(label);
}
try{
 await page.goto('http://localhost:5173/',{waitUntil:'domcontentloaded'});
 const all=[];
 for(const race of await page.locator('#model-race-choice option').evaluateAll(os=>os.map(o=>o.value))){
  await page.locator('#model-race-choice').selectOption(race);
  for(const id of await page.locator('#vorchan-model-choice option').evaluateAll(os=>os.map(o=>o.value))){
   await page.locator('#vorchan-model-choice').selectOption(id);
   await page.getByTestId('model-scs-preview').click();
   const dialog=page.getByRole('dialog');await dialog.locator('svg.live-scs-page').waitFor({state:'visible'});
   const link=dialog.getByRole('link',{name:'Open SVG',exact:true});
   if(await link.count()){const url=await link.getAttribute('href');assert.ok((await page.request.get(url)).ok(),id+' SVG unavailable');await dialog.locator('g.scs-font-artwork').waitFor({state:'attached'});all.push({id,url});}
   else{await dialog.getByText('Read-only game catalogue reference. Original printed SVG has not yet been imported.').waitFor();all.push({id,reference:true});}
   await dialog.getByRole('button',{name:'Close',exact:true}).click();
  }
 }
 console.log('PASS all model preview sheets: '+JSON.stringify(all));
 await page.locator('#model-race-choice').selectOption('minbari');
 assert.deepEqual((await page.locator('#vorchan-model-choice option').evaluateAll(options=>options.map(o=>o.value))).sort(),['minbari-flyer','minbari-white-star-command-v2-2e-sf','minbari-white-star-scout-v15-r1','minbari-white-star-v3-2e-sf']);
 await page.locator('#vorchan-model-choice').selectOption('minbari-white-star-v3-2e-sf');
 assert.equal(await page.locator('#vorchan-model-choice').inputValue(),'minbari-white-star-v3-2e-sf');
 await page.getByRole('button',{name:'Preview Original White Star SCS'}).click();
 await fitSheet('01-preview-mobile');
 await page.setViewportSize({width:852,height:393});await fitSheet('02-preview-landscape');
 await page.setViewportSize({width:1280,height:800});await fitSheet('03-preview-desktop');
 await page.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();
 await page.getByRole('button',{name:/^Preview White Star/}).click();
 await page.getByText(/White Star.*drag to rotate.*scroll to zoom/i).waitFor({timeout:60000});
 await visible(page.locator('.model-showcase-canvas canvas'));await save('04-textured-model');
 await page.getByRole('button',{name:'Close 3D viewer'}).click();
 for(const [id,label] of [['minbari-white-star-command-v2-2e-sf','Command White Star'],['minbari-white-star-scout-v15-r1','White Star (Scout Model)']]){
  await page.locator('#vorchan-model-choice').selectOption(id);
  await page.getByRole('button',{name:'Preview Original '+label+' SCS',exact:true}).click();
  const variantSheet=page.getByRole('dialog').locator('svg.live-scs-page');await variantSheet.locator('g.scs-font-artwork').waitFor({state:'attached'});
  assert.equal(await variantSheet.getAttribute('viewBox'),'0 0 612 792');
  await save('variant-'+(id.includes('command')?'command':'scout')+'-editable-scs');
  await page.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();
 }
 await page.locator('#vorchan-model-choice').selectOption('minbari-white-star-v3-2e-sf');
 console.log('PASS original SCS at mobile, landscape and desktop sizes; textured GLB loaded by actual WebGL viewer');
 await page.setViewportSize({width:390,height:844});
 await page.getByLabel('Player Name').fill('WhiteStarSmoke'+Date.now());
 await page.getByLabel('Password').fill('Local-test-only-2026-Strong');
 await page.getByRole('button',{name:'Create Account'}).click();
 await page.getByRole('heading',{name:'Battle Lobby'}).waitFor();
 await page.getByRole('button',{name:'Create Solo Test'}).click();
 const fleet=await visible(page.locator('section.panel').filter({has:page.getByRole('heading',{name:'Fleet Selection And Deployment'})}));
 await fleet.getByRole('button',{name:'Use Two-Ship Test Setup'}).click();
 await fleet.getByLabel('Fleet Race',{exact:true}).selectOption('minbari');
 await fleet.getByLabel('Fleet Ship List',{exact:true}).selectOption('minbari-white-star-v3-2e-sf');
 assert.equal(await fleet.getByLabel('Fleet Ship List',{exact:true}).inputValue(),'minbari-white-star-v3-2e-sf');
 const own=fleet.locator('.fleet-columns > fieldset').first();
 await own.getByRole('button',{name:'Add Ship To This Fleet'}).click();
 await own.getByRole('button',{name:'Remove Ship 1',exact:true}).click();
 await own.getByLabel('Combat Flyer Count',{exact:true}).selectOption('2');
 assert.match(await own.innerText(),/890 Points/);
 await save('05-fleet-purchase');
 const saved=page.waitForResponse(r=>r.url().endsWith('/fleet-setup')&&r.request().method()==='POST');
 await fleet.getByRole('button',{name:'Save Fleets And Deployment'}).click();
 assert.equal((await saved).status(),201);
 await page.getByLabel('Battlefield View').selectOption('2d');
 const start=fleet.getByRole('button',{name:'Start Battle With Saved Fleets'});
 await start.click();
 await page.getByRole('heading',{name:'Tactical Battlefield'}).waitFor();
 const ship=page.locator('.ship-status-grid button').filter({hasText:/White Star/}).first();
 await ship.click();await fitSheet('06-live-scs-mobile');
 const dialog=page.getByRole('dialog');
 await dialog.getByText('Combat Flyers (2/2 Purchased)',{exact:true}).waitFor();
 await dialog.getByText('Advanced Defensive Systems',{exact:true}).waitFor();
 await dialog.getByRole('button',{name:'Close',exact:true}).click();
 await page.getByRole('checkbox',{name:/Double Arm Improved Neutron Laser/i}).waitFor();
 await page.getByRole('checkbox',{name:/jammer.*7 power/i}).check();
 await page.getByRole('button',{name:'Commit Power'}).click();
 await page.getByRole('button',{name:'Roll Initiative',exact:true}).waitFor();
 assert.deepEqual(errors,[],'Browser JavaScript errors');
 console.log('PASS create local test account, solo fleet, Minbari race, two Flyers / 890 points, persisted fleet, battle start, live SCS and legal power commitment');
}catch(e){await save('failure').catch(()=>{});throw e;}finally{await browser.close();}
