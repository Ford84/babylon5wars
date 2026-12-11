import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {PLANET_MODELS} from '../shared/terrain-models.mjs';
const dir='browser-screens/animated-planets';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results=[],url='http://127.0.0.1:5173/tests/fixtures/animated-planets.html';
try{
 const page=await browser.newPage({viewport:{width:1100,height:800}}),requests=[],errors=[];
 page.on('request',r=>requests.push(new URL(r.url()).pathname));page.on('pageerror',e=>errors.push(e.message));
 const data=()=>page.locator('.map3d-viewport').evaluate(el=>({...el.dataset}));
 const ready=()=>page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainModelsLoaded==='1'&&d.terrainHighPlanetsLoaded==='1'&&d.terrainAnimatedPlanets==='1'&&Number(d.terrainAnimationFrames)>1;},null,{timeout:120000});
 await page.goto(url);
 const quality=page.getByRole('combobox',{name:'Planet Graphics Quality'}),planet=page.getByRole('combobox',{name:'Planet',exact:true});
 assert.equal(await quality.inputValue(),'high');
 for(const model of Object.values(PLANET_MODELS)){
  const index=requests.length;
  if(await planet.inputValue()!==model.id){await planet.selectOption(model.id);await page.waitForFunction(id=>performance.getEntriesByType('resource').some(e=>new URL(e.name).pathname==='/models/terrain/high/'+id+'.glb.gz'),model.id,{timeout:120000});}
  await ready();
  assert.ok(requests.includes('/models/terrain/high/'+model.id+'.glb.gz'),model.id);
  assert.ok(!requests.slice(index).includes(model.url),model.id+' should not use standard asset');
  const d=await data();assert.equal(d.terrainModelsUnavailable,'0');assert.equal(d.terrainPlanetFallbacks,'0');
  results.push({id:model.id,quality:d.terrainPlanetQuality,animationFrames:Number(d.terrainAnimationFrames)});
  await page.screenshot({path:dir+'/'+model.id+'.png',timeout:120000});
 }
 await quality.selectOption('standard');
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainStandardPlanetsLoaded==='1',null,{timeout:120000});
 assert.equal((await data()).terrainHighPlanetsLoaded,'0');
 await page.reload();assert.equal(await quality.inputValue(),'standard');
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainStandardPlanetsLoaded==='1',null,{timeout:120000});
 await page.route('**/models/terrain/high/**',r=>r.abort());
 await quality.selectOption('high');
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainPlanetFallbacks==='1',null,{timeout:120000});
 assert.equal((await data()).terrainModelsUnavailable,'0');assert.equal((await data()).terrainStandardPlanetsLoaded,'1');
 await page.getByRole('button',{name:'Remove Planet'}).click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainPlanetCount==='0'&&window.modelCacheStats().entries===0);
 assert.equal((await data()).terrainAnimatedPlanets,'0');
 await page.getByRole('button',{name:'Close Map'}).click();
 await page.waitForFunction(()=>!document.querySelector('.map3d-viewport'));
 assert.equal(await page.evaluate(()=>window.modelCacheStats().entries),0);
 assert.deepEqual(errors,[]);
 await writeFile(dir+'/results.json',JSON.stringify({results,standardPersisted:true,fallback:true,cacheReleased:true},null,2));
 console.log('PASS all six high-resolution animated planets, persistent quality, standard fallback, and cleanup');
}finally{await browser.close();}
