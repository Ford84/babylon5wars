import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {fighterModel} from '../shared/ship-assets.mjs';
import {facingYawRadians} from '../shared/ship-facing.mjs';
const ids=['narn-gorith-v2-2e-sf','raider-delta-v-v2-2e-rpp','raider-double-v-v1-2e-rpp','drazi-star-snake-v2-2e-sf','gaim-koist-v2-2e-sf'];
const dir='browser-screens/tfs-models';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const results=[];
try{
 const page=await browser.newPage({viewport:{width:1000,height:800}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:5173/tests/fixtures/tfs-model-visual.html');
 for(const id of ids){
  const model=fighterModel(id);
  await page.locator('#model').selectOption(id);
  await page.locator('#map').click();
  await page.waitForFunction(url=>window.audit?.[0]?.renderedUrl===url,model.url,{timeout:90000});
  const texture=await page.evaluate(async model=>{
   const {acquireModelAsset}=await import('/src/model-loaders.js');
   const lease=acquireModelAsset(model);
   try{const source=await lease.ready;let meshes=0,textured=0;source.traverse(o=>{if(!o.isMesh)return;meshes++;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.map?.isTexture)textured++;});return {meshes,textured};}finally{lease.release();}
  },model);
  assert.ok(texture.meshes>0&&texture.textured>0,id+' missing textured mesh');
  if(await page.getByRole('button',{name:'Find '+id,exact:true}).count() && await page.getByRole('button',{name:'Find '+id,exact:true}).getAttribute('aria-pressed')!=='true') await page.getByRole('button',{name:'Find '+id,exact:true}).click();
  const facings=[];
  for(let facing=0;facing<6;facing++){
   const expected=await page.evaluate(()=>window.audit[0]);
   assert.equal(expected.assetId,model.id);assert.equal(expected.renderedUrl,model.url);assert.ok(expected.meshCount>0&&expected.extent>0);
   facings.push(expected.yaw);
   if(facing===0||facing===3)await page.locator('.map3d-viewport canvas').screenshot({path:dir+'/'+model.id+'-map-'+facing+'.png',timeout:120000});
   await page.locator('#face').click();
   const next=(facing+1)%6;
   await page.waitForFunction(y=>Math.abs((window.audit?.[0]?.yaw??999)-y)<1e-6,facingYawRadians(next));
  }
  assert.equal(new Set(facings.map(v=>v.toFixed(4))).size,6,id+' six distinct facings');
  await page.locator('#preview').click();
  await page.locator('.model-viewer-status').filter({hasText:'drag to rotate'}).waitFor({timeout:90000});
  for(let i=0;i<6;i++) await page.getByRole('button',{name:'+ Zoom In',exact:true}).click();
  await page.locator('.model-showcase-canvas canvas').screenshot({path:dir+'/'+model.id+'-preview.png',timeout:120000});
  results.push({id,url:model.url,...texture,facings,preview:true});
  await page.locator('#map').click();
 }
 assert.deepEqual(errors,[]);
 await writeFile(dir+'/results.json',JSON.stringify(results,null,2));
 console.log('PASS textured tactical and preview acceptance',JSON.stringify(results));
}finally{await browser.close();}
