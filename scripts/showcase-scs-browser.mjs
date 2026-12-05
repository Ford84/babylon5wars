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
 const all=[];
 for(const race of await page.locator('#model-race-choice option').evaluateAll(os=>os.map(o=>o.value))){
  await page.locator('#model-race-choice').selectOption(race);
  for(const id of await page.locator('#vorchan-model-choice option').evaluateAll(os=>os.map(o=>o.value))){
   await page.locator('#vorchan-model-choice').selectOption(id);
   await page.getByTestId('model-scs-preview').click();
   const dialog=page.getByRole('dialog');await dialog.locator('svg.live-scs-page').waitFor({state:'visible'});
   const link=dialog.getByRole('link',{name:'Open SVG',exact:true});
   if(await link.count()){const url=await link.getAttribute('href');assert.equal(url,showcaseSheet(SHOWCASE_MODELS.find(m=>m.id===id)).url,id);assert.ok((await page.request.get(new URL(url,page.url()).href)).ok(),id+' SVG unavailable');await dialog.locator('g.scs-font-artwork').waitFor({state:'attached'});all.push({id,url});}
   else{await dialog.getByText('Read-only game catalogue reference. Original printed SVG has not yet been imported.').waitFor();all.push({id,reference:true});}
   await dialog.getByRole('button',{name:'Close',exact:true}).click();
  }
 }
 console.log('PASS all model preview sheets: '+JSON.stringify(all));

 assert.equal(all.length,SHOWCASE_MODELS.length);
 assert.deepEqual(errors,[]);
 await mkdir('browser-screens/showcase-scs',{recursive:true});await writeFile('browser-screens/showcase-scs/results.json',JSON.stringify(all,null,2));
}finally{await browser.close();}
