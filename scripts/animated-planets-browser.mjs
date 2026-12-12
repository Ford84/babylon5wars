import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {PLANET_MODELS} from '../shared/terrain-models.mjs';
const dir='browser-screens/animated-planets';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results=[],url='http://127.0.0.1:5173/tests/fixtures/animated-planets.html';
const expectedPeriods={'planet-continental':21600,'planet-gas-giant':21600,'planet-frozen':21600,'planet-lava':21600,'planet-barren':21600,'planet-smac':21600};
try{
 const page=await browser.newPage({viewport:{width:1100,height:800}}),requests=[],errors=[];
 const failures=[],consoleErrors=[];
 page.on('request',r=>requests.push(new URL(r.url()).pathname));page.on('pageerror',e=>errors.push(e.message));
 page.on('requestfailed',r=>failures.push({url:new URL(r.url()).pathname,error:r.failure()?.errorText}));
 page.on('console',msg=>{if(['error','warning'].includes(msg.type()))consoleErrors.push(msg.text());});
 let stage='initialisation';
 try{
 const data=()=>page.locator('.map3d-viewport').evaluate(el=>({...el.dataset}));
 const ready=assetUrl=>page.waitForFunction(url=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainModelsLoaded==='1'&&d.terrainHighPlanetsLoaded==='1'&&d.terrainAnimatedPlanets==='1'&&Number(d.terrainAnimationFrames)>1&&JSON.parse(d.terrainPlanetAssets||'[]').some(a=>a.url===url);},assetUrl,{timeout:120000});
 await page.goto(url);
 const quality=page.getByRole('combobox',{name:'Planet Graphics Quality'}),planet=page.getByRole('combobox',{name:'Planet',exact:true});
 assert.equal(await quality.inputValue(),'high');
 for(const model of Object.values(PLANET_MODELS)){
  stage=model.id;
  const index=requests.length,assetUrl='/models/terrain/high/'+model.id+'.glb.gz';
  // Resource Timing has a bounded buffer (Vite loads many modules before the
  // first planet). Wait for the renderer's exact loaded URL instead, and
  // independently require the actual network request.
  if(await planet.inputValue()!==model.id)await planet.selectOption(model.id);
  await ready(assetUrl);
  assert.ok(requests.includes(assetUrl),model.id);
  assert.ok(!requests.slice(index).includes(model.url),model.id+' should not use standard asset');
  const d=await data();assert.equal(d.terrainModelsUnavailable,'0');assert.equal(d.terrainPlanetFallbacks,'0');
  const [animation]=JSON.parse(d.terrainPlanetAnimations);
  assert.equal(animation.modelId,model.id);
  assert.equal(animation.periodSeconds,expectedPeriods[model.id]);
  assert.ok(animation.sourceDurationSeconds>0);
  assert.ok(animation.timeScale>0&&animation.timeScale<1,model.id+' should be slowed');
  assert.ok(Math.abs(animation.sourceDurationSeconds/animation.timeScale-expectedPeriods[model.id])<1e-6);
  results.push({id:model.id,quality:d.terrainPlanetQuality,assetUrl,animationFrames:Number(d.terrainAnimationFrames),...animation,id:model.id});
  console.log('PASS '+model.id+' '+assetUrl+' animation cycle '+animation.periodSeconds+'s (source '+animation.sourceDurationSeconds+'s, scale '+animation.timeScale+')');
  await page.screenshot({path:dir+'/'+model.id+'.png',timeout:120000});
 }
 stage='standard quality';await quality.selectOption('standard');
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainStandardPlanetsLoaded==='1',null,{timeout:120000});
 assert.equal((await data()).terrainHighPlanetsLoaded,'0');
 stage='persistent quality';await page.reload();assert.equal(await quality.inputValue(),'standard');
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainStandardPlanetsLoaded==='1',null,{timeout:120000});
 stage='forced fallback';await page.route('**/models/terrain/high/**',r=>r.abort());
 await quality.selectOption('high');
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainPlanetFallbacks==='1',null,{timeout:120000});
 assert.equal((await data()).terrainModelsUnavailable,'0');assert.equal((await data()).terrainStandardPlanetsLoaded,'1');
 stage='cleanup';await page.getByRole('button',{name:'Remove Planet'}).click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainPlanetCount==='0'&&window.modelCacheStats().entries===0);
 assert.equal((await data()).terrainAnimatedPlanets,'0');
 assert.deepEqual(JSON.parse((await data()).terrainPlanetAnimations),[]);
 stage='textured asteroid fields';
 for(const [button,hexes,count] of [['Add Asteroid Field',12,384],['Expand Asteroid Field',64,768]]){
  await page.getByRole('button',{name:button}).click();
  await page.waitForFunction(({hexes,count})=>{const d=document.querySelector('.map3d-viewport')?.dataset;return Number(d?.terrainTexturedAsteroidHexes)===hexes&&Number(d?.terrainAsteroidInstances)===count;},{hexes,count},{timeout:120000});
  const d=await data();assert.equal(d.terrainModelsUnavailable,'0');assert.equal(d.terrainAsteroidBatches,'1');
  assert.ok(requests.includes('/models/terrain/asteroid-rocks.glb.gz'));
  await page.screenshot({path:dir+'/asteroids-'+hexes+'.png',timeout:120000});
 }
 await page.getByRole('button',{name:'Remove Asteroid Field'}).click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainTexturedAsteroidHexes==='0'&&window.modelCacheStats().entries===0);
 await page.getByRole('button',{name:'Close Map'}).click();
 await page.waitForFunction(()=>!document.querySelector('.map3d-viewport'));
 assert.equal(await page.evaluate(()=>window.modelCacheStats().entries),0);
 assert.deepEqual(errors,[]);
 await writeFile(dir+'/results.json',JSON.stringify({results,standardPersisted:true,fallback:true,cacheReleased:true},null,2));
 console.log('PASS all six high-resolution animated planets, persistent quality, standard fallback, and cleanup');
 }catch(error){
  const dataset=await page.locator('.map3d-viewport').evaluate(el=>({...el.dataset}),undefined,{timeout:2000}).catch(()=>null);
  const diagnostics={stage,error:String(error),dataset,results,requests:requests.filter(x=>x.includes('/models/terrain/')),failures,errors,consoleErrors};
  console.error(JSON.stringify(diagnostics,null,2));
  await writeFile(dir+'/failure.json',JSON.stringify(diagnostics,null,2));
  await page.screenshot({path:dir+'/failure.png',timeout:5000}).catch(()=>{});throw error;
 }
}finally{await browser.close();}
