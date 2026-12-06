import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {changedModelImports} from './model-import-review.mjs';
import {SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
import {shipRaceId} from '../shared/ship-races.mjs';
const base=process.env.CI_PR_BASE;
if(!base)throw Error('Exact PR base required');
const urls=changedModelImports(base);
const dir='browser-screens/model-imports';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const url of urls){
  const model=SHOWCASE_MODELS.find(m=>m.url===url);
  assert.ok(model,'Imported asset must resolve in the viewer: '+url);
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(new URL(r.url()).pathname===url&&r.ok())requests.push(url);});
  try{
   await page.goto('http://127.0.0.1:5173/');
   await page.locator('#model-race-choice').selectOption(shipRaceId(model));
   await page.locator('#vorchan-model-choice').selectOption(model.id);
   await page.getByTestId('model-3d-preview').click();
   await page.locator('.model-viewer-status').filter({hasText:'drag to rotate'}).waitFor({timeout:60000});
   await page.locator('.model-showcase-canvas canvas').waitFor({state:'visible'});
   assert.ok(requests.includes(url),'Actual imported model was not loaded');assert.deepEqual(errors,[]);
   await page.locator('.model-showcase-canvas canvas').screenshot({path:dir+'/'+model.id+'.png'});
   console.log('PASS actual imported model preview '+model.id);
  }finally{await page.close();}
 }
}finally{await browser.close();}
