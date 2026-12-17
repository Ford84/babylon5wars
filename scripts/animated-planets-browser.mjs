import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {PLANET_MODELS,PLANETOID_MODELS,planetModelChoices} from '../shared/terrain-models.mjs';
const dir='browser-screens/animated-planets';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results=[],url='http://127.0.0.1:5173/tests/fixtures/animated-planets.html';
const expectedPeriods={'planet-continental':3600,'planet-gas-giant':3600,'planet-frozen':3600,'planet-lava':3600,'planet-barren':3600,'planet-smac':3600};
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
 const hyper=await page.evaluate(()=>window.checkHyperspaceBackground());
 assert.equal(hyper.error,0,'hyperspace shader WebGL error');
 assert.deepEqual(hyper.foreground,hyper.baseline,'hyperspace must not tint foreground geometry');
 assert.ok(hyper.corners.every(([r,g,b,a])=>a===255&&r>g&&r>b),'opaque crimson background across viewport');
 assert.ok(hyper.crimsonPixels/hyper.opaquePixels>.99,'default hyperspace remains crimson across the sky');
 assert.ok(hyper.nearBlackPixels/hyper.opaquePixels<.02,'deep maroon recesses replace near-black gaps');
 assert.ok(hyper.redSpan>40,'default hyperspace retains visible variation between recesses and bright sheets');
 assert.ok(hyper.changed>100,'hyperspace pixels change with time');
 assert.ok(hyper.orbitChanged>100,'hyperspace responds to camera orbit');
 assert.ok(hyper.calibrationChanged>100,'calibration changes the background pixels');
 assert.deepEqual(hyper.calibratedForeground,hyper.baseline,'calibration preserves foreground colour');
 assert.equal(hyper.paused,true,'zero animation speed pauses the shader clock');
 await writeFile(dir+'/hyperspace-background-readback.json',JSON.stringify(hyper,null,2));
 const skyReadbacks={hyperspace:hyper};
 for(const kind of ['normal-space','nebula','electromagnetic-storm','black-hole','black-hole-close']){
  const sky=await page.evaluate(kind=>window.checkHyperspaceBackground(kind),kind);
  assert.equal(sky.error,0,kind+' shader WebGL error');
  assert.deepEqual(sky.foreground,sky.baseline,kind+' must not tint foreground geometry');
  assert.equal(sky.opaquePixels,64*64-24*24,kind+' opaque sky');
  assert.ok(sky.bluePixels>1000,kind+' predominantly cool background');
  assert.ok(sky.brightPixels>0,kind+' visible stars or clouds');
  if(kind==='nebula'||kind==='electromagnetic-storm'){
   assert.equal(sky.animated,true,kind);assert.ok(sky.changed>100,kind+' animated pixels');
   assert.ok(sky.orbitChanged>100,kind+' responds to orbit');
  }else{
   assert.equal(sky.animated,false,kind);assert.equal(sky.changed,0,kind+' stable starfield');assert.equal(sky.time,0,kind);
   assert.ok(sky.orbitChanged>0,kind+' stars respond to orbit');
  }
  assert.ok(sky.calibrationChanged>100,kind+' live calibration changes background');
  assert.deepEqual(sky.calibratedForeground,sky.baseline,kind+' calibration preserves foreground');
  assert.equal(sky.paused,true,kind+' zero speed or static sky does not advance');
  skyReadbacks[kind]=sky;
 }
 await writeFile(dir+'/tactical-sky-readbacks.json',JSON.stringify(skyReadbacks,null,2));
 const underlay=await page.evaluate(()=>window.checkBoardUnderlay());
 assert.deepEqual(underlay.ordinary.rock,underlay.baseline.rock,'board must not tint ordinary rocks even behind the original plane');
 assert.equal(underlay.baseline.particle[3],255,'actual particle shader must draw a solid point');
 assert.deepEqual(underlay.ordinary.particle,underlay.baseline.particle,'board must not tint a particle');
 assert.deepEqual(underlay.celestial.particle,underlay.celestialBaseline.particle,'board must not tint particles during planet composition');
 assert.deepEqual(underlay.celestial.rock,underlay.celestialBaseline.rock,'board must not tint foreground rocks in planet pass');
 assert.deepEqual(underlay.celestial.earth,underlay.celestialBaseline.earth,'board must not tint isolated celestial surface');
 assert.ok(underlay.ordinary.board[3]>0&&underlay.ordinary.board[3]<255,'board visible where not covered');
 assert.deepEqual(underlay.ordinary.outside,[0,0,0,0]);assert.equal(underlay.error,0);assert.equal(underlay.mask,1);
 assert.equal((await data()).boardPlaneY,'-4');
 const isolation=await page.evaluate(()=>window.checkEarthPass());
 assert.deepEqual(isolation.processed.front,isolation.baseline.front,'foreground colour unchanged');
 assert.notDeepEqual(isolation.processed.back,isolation.baseline.back,'Earth occludes background');
 assert.deepEqual(isolation.processed.outside,[0,0,0,0],'transparent background retained');
 assert.deepEqual(isolation.restored,isolation.baseline,'ordinary render restored');assert.equal(isolation.error,0);assert.equal(isolation.mask,1);
 const pair=await page.evaluate(()=>window.checkTwoPlanetPass());
 console.log('Planet profile isolation readback: '+JSON.stringify(pair));
 await writeFile(dir+'/planet-profile-isolation.json',JSON.stringify(pair,null,2));
 assert.equal(pair.error,0);assert.equal(pair.mask,1);
 assert.equal(pair.samples.length,4);
 for(const sample of pair.samples){
  assert.deepEqual(sample.both.ice,sample.iceOnly,'Theia lighting and colour independent of Earth pass: '+sample.view);
  assert.ok(Math.max(...sample.both.ice.slice(0,3))>40,'Theia visible even on reverse orbit: '+sample.view);
  assert.equal(sample.both.ice[3],255);
  assert.deepEqual(sample.both.earth,sample.earthOnly,'Earth lighting and colour independent of Theia pass: '+sample.view);
  assert.equal(sample.both.earth[3],255,'Earth opaque on both day and night sides: '+sample.view);
  assert.deepEqual(sample.earthAbsent,[0,0,0,0],'Earth absent when its pass is disabled: '+sample.view);
 }
 const day=pair.samples.find(x=>x.view==='day').both.earth,night=pair.samples.find(x=>x.view==='night').both.earth;
 const luminance=([r,g,b])=>.2126*r+.7152*g+.0722*b;
 assert.ok(Math.max(...day.slice(0,3))>40,'Earth remains visibly illuminated on the day side with both profiles');
 assert.ok(luminance(day)>luminance(night),'Earth preserves day/night lighting contrast');
 stage='battlefield-centred Earth key';
 const key=await page.evaluate(()=>window.checkBattlefieldEarthLight());
 await writeFile(dir+'/earth-battlefield-light.json',JSON.stringify(key,null,2));
 assert.equal(key.error,0);assert.equal(key.mask,1);assert.equal(key.samples.length,8);
 for(const edge of ['top','bottom','left','right']){
  const day=key.samples.find(x=>x.edge===edge&&x.view==='day').pixel;
  const night=key.samples.find(x=>x.edge===edge&&x.view==='night').pixel;
  assert.equal(day[3],255);assert.equal(night[3],255);
  assert.ok(Math.max(...day.slice(0,3))>40,'Earth inward face illuminated '+edge);
  assert.ok(luminance(day)>luminance(night),'Earth retains dark outward face '+edge);
 }
 assert.equal(key.solarSamples.length,8);
 for(const edge of ['top','bottom','left','right']){
  const day=key.solarSamples.find(x=>x.edge===edge&&x.view==='day'),night=key.solarSamples.find(x=>x.edge===edge&&x.view==='night');
  assert.equal(day.pixel[3],255);assert.equal(night.pixel[3],255);
  assert.ok(luminance(day.pixel)>luminance(night.pixel),'Parallel sun illuminates inward hemisphere '+edge);
  assert.equal(day.directions.length,4);assert.deepEqual(day.directions,night.directions);assert.ok(day.visibility.every(Boolean)&&night.visibility.every(Boolean));
 }
 stage='controlled Earth calibration comparison';
 const calibration=await page.evaluate(()=>window.compareEarthCalibration());
 for(const sample of calibration){
  assert.equal(sample.glError,0,sample.name);assert.equal(sample.texture.cloud.width,2048);
  for(const view of ['reference','tactical']){
   const v=sample[view];assert.ok(v.p90>v.p10&&v.mean>1,sample.name+' '+view+' visible globe');
   await writeFile(dir+'/calibration-'+sample.name+'-'+view+'.png',Buffer.from(v.image.split(',')[1],'base64'));delete v.image;
  }
 }
 assert.ok(calibration[2].tactical.mean>calibration[1].tactical.mean,'key and specular lift the corrected tactical view before post-processing');
 const normalCandidate=calibration.find(x=>x.name==='relief-native-normal');
 assert.equal(normalCandidate.texture.reliefMode,'native-normal');assert.equal(normalCandidate.texture.bump,null);
 assert.equal(normalCandidate.texture.normal.width,2048);assert.equal(normalCandidate.texture.normal.height,1024);
 assert.equal(calibration.filter(x=>x.name.startsWith('relief-bump-')).length,6);
 const combined=calibration.find(x=>x.name==='stage4f-combined'),liveBaseline=calibration.find(x=>x.name==='stage4f-live-stage4e');
 assert.ok(combined&&liveBaseline,'Stage 4F comparisons rendered');
 assert.notEqual(combined.reference.mean,liveBaseline.reference.mean,'live changes affect rendered globe');
 for(const view of ['reference','tactical'])assert.ok(Math.abs(liveBaseline[view].mean-normalCandidate[view].mean)<2,'live Stage 4E preset preserves historical mean: '+view);
 await writeFile(dir+'/earth-calibration.json',JSON.stringify(calibration,null,2));
 const quality=page.getByRole('combobox',{name:'Asset Verification Tier'}),planet=page.getByRole('combobox',{name:'Planet',exact:true});
 assert.equal(await quality.inputValue(),'high');
 for(const model of Object.values(PLANET_MODELS)){
  stage=model.id;
  const index=requests.length,assetUrl=planetModelChoices(model,'high')[0].url;
  // Resource Timing has a bounded buffer (Vite loads many modules before the
  // first planet). Wait for the renderer's exact loaded URL instead, and
  // independently require the actual network request.
  if(await planet.inputValue()!==model.id)await planet.selectOption(model.id);
  await ready(assetUrl);
  assert.ok(requests.includes(assetUrl),model.id);
  assert.ok(!requests.slice(index).includes(model.url),model.id+' should not use standard asset');
  const d=await data();assert.equal(d.earthFinalRender,String(model.id==='planet-continental'));assert.equal(d.theiaFinalRender,String(model.id==='planet-frozen'));assert.equal(d.terrainModelsUnavailable,'0');assert.equal(d.terrainPlanetFallbacks,'0');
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
 stage='Luna planetoid';
 await page.getByRole('button',{name:'Show Luna',exact:true}).click();
 await ready('/models/terrain/high/luna_2k.glb');
 {const d=await data();assert.equal(d.terrainModelsUnavailable,'0');assert.equal(d.terrainPlanetFallbacks,'0');assert.equal(d.earthFinalRender,'false');assert.equal(JSON.parse(d.terrainPlanetAnimations)[0].modelId,'planet-moon');assert.equal(JSON.parse(d.terrainPlanetAnimations)[0].periodSeconds,3600);assert.ok(requests.includes('/models/terrain/high/luna_2k.glb'));const [bounds]=JSON.parse(d.terrainMoonBounds);const expected=2*(9+12*Math.sqrt(3));assert.ok(Math.abs(bounds.footprintDiameter-expected)<1e-5);assert.ok(Math.abs(bounds.targetDiameter-expected*1.25)<1e-5);assert.ok(Math.abs(bounds.actualDiameter-expected*1.25)<1e-5,'Actual animated Luna misses its calibrated seven-hex diameter');assert.ok(bounds.centre.every((v,i)=>Math.abs(v-bounds.targetCentre[i])<1e-5),'Luna is not centred on its footprint');}
 await page.screenshot({path:dir+'/luna-planetoid.png',timeout:120000});

 stage='five Luna placements through actual terrain editor';
 await page.getByRole('button',{name:'Edit Luna Placements',exact:true}).click();
 await page.getByLabel('New Terrain Feature').selectOption('moon');
 await page.getByRole('button',{name:'Add Terrain Feature',exact:true}).click();
 await page.getByLabel('Planetary Appearance').selectOption('planet-moon');
 assert.equal(await page.getByLabel('Placement Tool').inputValue(),'place-moon');
 const lunarCentres=[[3,3],[10,4],[4,14],[13,17],[10,27]];
 for(const [radius,[q,r]] of lunarCentres.entries()){
  await page.getByLabel('Brush Radius').selectOption(String(radius));
  await page.locator('[aria-label="Terrain hex map"] polygon[data-q="'+q+'"][data-r="'+r+'"]').click();
 }
 assert.equal(await page.getByLabel('Selected Terrain Zone').locator('option').count(),6);
 await page.getByRole('button',{name:'Save Terrain Scenario',exact:true}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainModelsLoaded==='5'&&d.terrainAnimatedPlanets==='5'&&JSON.parse(d.terrainMoonBounds||'[]').length===5;},null,{timeout:120000});
 {const d=await data(),bounds=JSON.parse(d.terrainMoonBounds);assert.equal(d.terrainModelsUnavailable,'0');assert.equal(d.terrainPlanetFallbacks,'0');
  for(const [radius,[q,r]] of lunarCentres.entries()){
   const b=bounds.find(x=>x.id==='terrain-'+(radius+1));assert.ok(b);
   const expected=2*(9+12*Math.sqrt(3)*radius),centre=[Math.sqrt(3)*12*(q+r/2),0,18*r];
   assert.ok(Math.abs(b.footprintDiameter-expected)<1e-5);assert.ok(Math.abs(b.targetDiameter-expected*1.25)<1e-5);assert.ok(Math.abs(b.actualDiameter-expected*1.25)<1e-5);
   assert.ok(b.centre.every((v,i)=>Math.abs(v-centre[i])<1e-5));
  }
 }
 await page.screenshot({path:dir+'/five-luna-planetoids.png',timeout:120000});
 await page.getByRole('button',{name:'Hide Luna',exact:true}).click();

 stage='mixed repeated placements for every selectable planetoid';
 await quality.selectOption('standard');
 await page.getByRole('button',{name:'Edit Luna Placements',exact:true}).click();
 await page.getByLabel('New Terrain Feature').selectOption('moon');
 await page.getByRole('button',{name:'Add Terrain Feature',exact:true}).click();
 const moonModels=Object.values(PLANETOID_MODELS);
 for(const [i,model] of moonModels.entries()){
  await page.getByLabel('Planetary Appearance').selectOption(model.id);
  for(const radius of [0,1]){
   const q=3+6*(i%3),r=4+12*Math.floor(i/3)+5*radius;
   await page.getByLabel('Brush Radius').selectOption(String(radius));
   await page.locator('[aria-label="Terrain hex map"] polygon[data-q="'+q+'"][data-r="'+r+'"]').click();
  }
 }
 assert.equal(await page.getByLabel('Selected Terrain Zone').locator('option').count(),13);
 await page.getByRole('button',{name:'Save Terrain Scenario',exact:true}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainModelsLoaded==='12'&&d.terrainAnimatedPlanets==='12';},null,{timeout:120000});
 {const d=await data(),assets=JSON.parse(d.terrainPlanetAssets),animations=JSON.parse(d.terrainPlanetAnimations);
  assert.equal(d.terrainModelsUnavailable,'0');assert.equal(d.terrainPlanetFallbacks,'0');assert.equal(d.theiaFinalRender,'true');assert.equal(d.earthFinalRender,'false');
  assert.equal(new Set(assets.map(a=>a.id)).size,12);
  for(const [i,model] of moonModels.entries())for(const j of [0,1]){
   const instance='terrain-'+(i*2+j+1);
   assert.equal(assets.find(a=>a.id===instance)?.url,planetModelChoices(model,'standard')[0].url,instance);
   assert.equal(animations.find(a=>a.id===instance)?.modelId,model.id,instance);
  }
 }
 await page.screenshot({path:dir+'/all-mixed-planetoids.png',timeout:120000});
 await page.getByRole('button',{name:'Hide Luna',exact:true}).click();
 await quality.selectOption('high');
 stage='actual Earth on each battlefield edge';
 await planet.selectOption('planet-continental');
 const edgeSelect=page.getByRole('combobox',{name:'Planet Edge'}),initialEdge=await edgeSelect.inputValue();
 await ready(planetModelChoices(PLANET_MODELS['planet-continental'],'high')[0].url);
 const origin=JSON.parse((await data()).earthLightOrigin);
 assert.equal(origin.length,3);assert.equal(origin[1],0);assert.ok(origin.every(Number.isFinite));
 const edgeResults=[];
 for(const edge of [...['top','bottom','left','right'].filter(x=>x!==initialEdge),initialEdge]){
  const previous=JSON.parse((await data()).earthTextureDiagnostics)[0].worldCentre;
  await edgeSelect.selectOption(edge);
  await page.waitForFunction(previous=>{const d=document.querySelector('.map3d-viewport')?.dataset,e=JSON.parse(d?.earthTextureDiagnostics||'[]')[0];return d?.terrainModelsLoaded==='1'&&d.earthFinalRender==='true'&&e?.worldCentre&&JSON.stringify(e.worldCentre)!==JSON.stringify(previous);},previous,{timeout:120000});
  const d=await data(),[earth]=JSON.parse(d.earthTextureDiagnostics);
  assert.deepEqual(JSON.parse(d.earthLightOrigin),origin);assert.equal(d.terrainPlanetFallbacks,'0');
  assert.ok(Math.hypot(earth.worldCentre[0]-origin[0],earth.worldCentre[2]-origin[2])>0);
  edgeResults.push({edge,origin,centre:earth.worldCentre});
  await page.screenshot({path:dir+'/earth-edge-'+edge+'.png',timeout:120000});
 }
 await writeFile(dir+'/earth-edge-placements.json',JSON.stringify(edgeResults,null,2));
 stage='8K split Earth';await planet.selectOption('planet-continental');await quality.selectOption('ultra');
 const surface='/models/terrain/high/earth_surface_8k.glb',atmosphere='/models/terrain/high/earth_atmosphere_8k.glb';
 await page.waitForFunction(({surface,atmosphere})=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainUltraPlanetsLoaded==='1'&&d.terrainAnimatedPlanets==='1'&&Number(d.terrainAnimationFrames)>1&&JSON.parse(d.terrainPlanetAssets||'[]').some(a=>a.url===surface&&a.layers?.includes(atmosphere));},{surface,atmosphere},{timeout:120000});
 assert.ok(requests.includes(surface)&&requests.includes(atmosphere));
 for(const name of ['normal-8k.webp','inner-alpha.png','outer-alpha.png'])assert.ok(requests.includes('/models/terrain/earth-materials/'+name),'Earth requests '+name);
 assert.equal((await data()).terrainPlanetFallbacks,'0');assert.equal((await data()).terrainModelsUnavailable,'0');
 assert.equal((await data()).earthFinalRender,'true');
 const [earth8k]=JSON.parse((await data()).earthTextureDiagnostics);
 assert.equal(earth8k.resolution,8);assert.equal(earth8k.cloud.width,8192);assert.equal(earth8k.cloud.height,4096);
 assert.equal(earth8k.surface.width,8192);assert.equal(earth8k.reliefMode,'native-normal');assert.equal(earth8k.bump,null);assert.equal(earth8k.normal.width,8192);assert.equal(earth8k.normal.height,4096);assert.ok(earth8k.cloud.anisotropy<=Math.max(1,earth8k.maxAnisotropy));
 results.push({id:'earth-8k-decoded-textures',...earth8k});
 await page.screenshot({path:dir+'/earth-8k.png',timeout:120000});
 const [earthSpin]=JSON.parse((await data()).terrainPlanetAnimations);assert.equal(earthSpin.periodSeconds,3600);assert.ok(Math.abs(earthSpin.sourceDurationSeconds/earthSpin.timeScale-3600)<1e-6);
 results.push({id:'planet-continental',quality:'ultra',assetUrl:surface,atmosphereUrl:atmosphere,...earthSpin});
 // Exercise all distinct replacement tiers; 8K selects native 4K for Theia.
 for(const id of ['planet-continental','planet-frozen']){
  await planet.selectOption(id);
  for(const q of ['4k','high','standard',...(id==='planet-frozen'?['ultra']:[])]){
   stage=id+' '+q;await quality.selectOption(q);const expected=planetModelChoices(PLANET_MODELS[id],q)[0];
   await page.waitForFunction(expected=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainModelsLoaded==='1'&&d.terrainAnimatedPlanets==='1'&&JSON.parse(d.terrainPlanetAssets||'[]').some(a=>a.url===expected);},expected.url,{timeout:120000});
   const state=await data();assert.equal(state.terrainPlanetFallbacks,'0');assert.equal(state.earthFinalRender,String(id==='planet-continental'));assert.equal(state.theiaFinalRender,String(id==='planet-frozen'));assert.ok(requests.includes(expected.url));
   if(id==='planet-continental'){
    assert.ok(requests.includes('/models/terrain/earth-materials/normal-'+expected.resolution+'k.webp'),'Earth tier requests its native normal texture');
    const [d]=JSON.parse(state.earthTextureDiagnostics);assert.equal(d.resolution,expected.resolution);
    assert.equal(d.cloud.width,expected.resolution*1024);assert.equal(d.cloud.height,expected.resolution*512);
    assert.equal(d.surface.width,expected.resolution*1024);assert.equal(d.reliefMode,'native-normal');assert.equal(d.bump,null);assert.equal(d.normal.width,expected.resolution*1024);assert.equal(d.normal.height,expected.resolution*512);results.push({id:'earth-decoded-textures',...d});
   }
   await page.screenshot({path:dir+'/'+id+'-'+q+'.png',timeout:120000});
  }
 }
 // Real asset pair on opposing battlefield edges, switching every tier.
 await page.getByRole('button',{name:'Both Planets'}).click();
 for(const q of ['ultra','4k','high','standard']){
  stage='opposite planets '+q;await quality.selectOption(q);
  await page.waitForFunction(q=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainPlanetQuality===q&&d.terrainModelsLoaded==='2'&&d.terrainAnimatedPlanets==='2'&&d.earthFinalRender==='true'&&d.theiaFinalRender==='true';},q,{timeout:120000});
  const state=await data();assert.equal(state.terrainModelsUnavailable,'0');assert.equal(state.terrainPlanetFallbacks,'0');
  await page.screenshot({path:dir+'/opposite-planets-'+q+'.png',timeout:120000});
 }
 await page.getByRole('button',{name:'Single Planet'}).click();
 await planet.selectOption('planet-continental');
 stage='full linked atmosphere';await quality.selectOption('high');await page.getByRole('button',{name:'Full Atmosphere'}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainAtmospherePlanets==='1'&&d.terrainModelsLoaded==='1'&&d.terrainAnimatedPlanets==='1'&&Number(d.terrainAnimationFrames)>1&&JSON.parse(d.terrainAtmosphereEnvelopes||'[]')[0]?.mode==='full';},null,{timeout:120000});
 const [envelope]=JSON.parse((await data()).terrainAtmosphereEnvelopes);assert.ok(envelope.atmosphereRadius>envelope.radius);assert.ok(envelope.shells>0,'Earth must reuse named model atmosphere shells');assert.equal(envelope.fallback,false);
 await page.screenshot({path:dir+'/full-atmosphere.png',timeout:120000});
 await page.getByRole('button',{name:'Clear Atmosphere'}).click();await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainAtmospherePlanets==='0');
 stage='dark matter cloud';await page.getByRole('button',{name:'Show Dark Matter'}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainDarkMatterHexes==='4'&&Number(d.terrainDarkMatterWisps)>0&&Number(d.terrainAnimationFrames)>1;},null,{timeout:120000});
 await page.screenshot({path:dir+'/dark-matter-cloud.png',timeout:120000});await page.getByRole('button',{name:'Hide Dark Matter'}).click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainDarkMatterHexes==='0');
 stage='standard quality';await quality.selectOption('standard');
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainStandardPlanetsLoaded==='1',null,{timeout:120000});
 assert.equal((await data()).terrainHighPlanetsLoaded,'0');assert.equal((await data()).earthFinalRender,'true');
 stage='fresh asset fixture';await page.reload();assert.equal(await quality.inputValue(),'high');await quality.selectOption('standard');
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainStandardPlanetsLoaded==='1',null,{timeout:120000});
 stage='forced fallback';await page.route('**/models/terrain/high/earth_2k.glb',r=>r.abort());
 await quality.selectOption('high');
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainPlanetFallbacks==='1',null,{timeout:120000});
 assert.equal((await data()).terrainModelsUnavailable,'0');assert.equal((await data()).terrainStandardPlanetsLoaded,'1');
 stage='placed energy clouds';await page.getByRole('button',{name:'Show Energy Clouds'}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainNebulaHexes==='3'&&d.terrainStormHexes==='3'&&Number(d.terrainStormArcs)>0&&Number(d.terrainAnimationFrames)>1;},null,{timeout:120000});
 await page.screenshot({path:dir+'/local-nebula-and-storm.png',timeout:120000});
 await page.getByRole('button',{name:'Inactive Storm Turn'}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainStormHexes==='0'&&d.terrainStormConfiguredHexes==='3'&&d.terrainNebulaHexes==='3';});
 await page.getByRole('button',{name:'Hide Energy Clouds'}).click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainNebulaHexes==='0');
 stage='black hole and gravity';await planet.selectOption('stellar-black-hole');
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainBlackHolesLoaded==='1'&&d.blackHoleFinalRender==='true'&&Number(d.terrainGravityStreams)>0&&Number(d.terrainAnimationFrames)>1;},null,{timeout:120000});
 assert.equal((await data()).terrainModelsUnavailable,'0');assert.equal((await data()).earthFinalRender,'false');assert.equal((await data()).theiaFinalRender,'false');assert.ok(requests.includes('/models/terrain/black-hole.glb.gz'));
 await page.screenshot({path:dir+'/black-hole-gravity.png',timeout:120000});
 await page.getByRole('checkbox',{name:'Show Gravity Flow'}).uncheck();assert.equal((await data()).terrainGravityVisible,'false');
 await page.getByRole('checkbox',{name:'Show Gravity Flow'}).check();
 stage='celestial clock in performance mode';
 const celestial=page.getByRole('combobox',{name:'Celestial Graphics'});
 const phase=async()=>{const d=await data();return {...JSON.parse(d.terrainCelestialPhases||'[]')[0],seconds:Number(d.terrainCelestialSampleSeconds)};};
 const assertClock=(sample,period)=>{assert.equal(sample.periodSeconds,period);assert.ok(Number.isFinite(sample.seconds));assert.ok(Math.abs(sample.phase-(sample.seconds%period)/period)<1e-9,'absolute celestial phase matches monotonic sample time');};
 const before=await phase();assertClock(before,24);
 await celestial.selectOption('performance');
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.tacticalGraphics==='performance'&&d.terrainBlackHolesLoaded==='1'&&Number(d.terrainAnimationFrames)>1;},null,{timeout:120000});
 const after=await phase();assertClock(after,24);assert.ok(after.seconds>before.seconds,'clock advances across graphics remount');
 const expected=(before.phase+(after.seconds-before.seconds)/24)%1;
 assert.ok(Math.min(Math.abs(after.phase-expected),1-Math.abs(after.phase-expected))<1e-9,'black hole phase survives graphics remount even across complete cycles');
 await planet.selectOption('planet-continental');await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainStandardPlanetsLoaded==='1'&&Number(d.terrainAnimationFrames)>1;},null,{timeout:120000});
 assertClock(await phase(),3600);
 await celestial.selectOption('legacy');await planet.selectOption('stellar-black-hole');
 stage='cleanup';await page.getByRole('button',{name:'Remove Planet'}).click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainPlanetCount==='0'&&window.modelCacheStats().entries===0);
 assert.equal((await data()).terrainAnimatedPlanets,'0');
 assert.deepEqual(JSON.parse((await data()).terrainPlanetAnimations),[]);
 stage='procedural environment switching';
 const skySelect=page.getByRole('combobox',{name:'Background Sky'});
 for(const kind of ['nebula','electromagnetic-storm','hyperspace','black-hole-close','normal-space']){
  await skySelect.selectOption(kind);
  const expected=kind==='black-hole-close'?'normal-space':kind;
  await page.waitForFunction(expected=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.tacticalSky===expected&&(expected==='normal-space'?Number(d.tacticalSkyTime)===0:Number(d.tacticalSkyTime)>0);},expected,{timeout:120000});
  await page.screenshot({path:dir+'/sky-'+kind+'.png',timeout:120000});
 }
 stage='hyperspace rapids';await page.getByRole('button',{name:'Show Hyperspace Rapids'}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainRapidsHexes==='8'&&d.terrainRapidsFields==='1'&&Number(d.terrainRapidsRibbons)>0&&Number(d.terrainAnimationFrames)>1;},null,{timeout:120000});
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.hyperspaceBackground==='procedural'&&Number(d.hyperspaceTime)>0;},null,{timeout:120000});
 await page.screenshot({path:dir+'/hyperspace-rapids.png',timeout:120000});
 await page.getByRole('button',{name:'Hide Hyperspace Rapids'}).click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainRapidsHexes==='0'&&window.modelCacheStats().entries===0);
 assert.equal((await data()).hyperspaceBackground,'off','normal space restores existing background');
 stage='hyperspace waveform';await page.getByRole('button',{name:'Show Hyperspace Waveform'}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainWaveformHexes==='12'&&d.terrainWaveformFields==='1'&&d.terrainWaveformSegments==='2'&&Number(d.terrainAnimationFrames)>1;},null,{timeout:120000});
 const initialWave=JSON.parse((await data()).terrainWaveformPlacement);
 await page.screenshot({path:dir+'/hyperspace-waveform.png',timeout:120000});
 await page.getByRole('button',{name:'Advance Waveform'}).click();
 await page.waitForFunction(old=>{const d=document.querySelector('.map3d-viewport')?.dataset;const next=JSON.parse(d?.terrainWaveformPlacement||'[]');return next.length===old.length&&next.every((p,i)=>Math.abs(p.x-old[i].x-Math.sqrt(3)*24)<1e-6&&p.z===old[i].z);},initialWave,{timeout:120000});
 await page.screenshot({path:dir+'/hyperspace-waveform-moved.png',timeout:120000});
 await page.getByRole('button',{name:'Hide Hyperspace Waveform'}).click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainWaveformHexes==='0'&&window.modelCacheStats().entries===0);
 stage='hyperspace whirlpool';await page.getByRole('button',{name:'Show Hyperspace Whirlpool'}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainWhirlpoolDirection==='clockwise'&&Number(d.terrainWhirlpoolHexes)>0&&Number(d.terrainWhirlpoolStreams)>0&&Number(d.terrainAnimationFrames)>1;},null,{timeout:120000});
 await page.screenshot({path:dir+'/hyperspace-whirlpool-clockwise.png',timeout:120000});
 await page.getByRole('checkbox',{name:'Show Whirlpool Influence Boundaries'}).uncheck();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainWhirlpoolBoundariesVisible==='false');
 await page.getByRole('button',{name:'Reverse Whirlpool'}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainWhirlpoolDirection==='anticlockwise'&&d.terrainWhirlpoolBoundariesVisible==='false'&&Number(d.terrainAnimationFrames)>1;},null,{timeout:120000});
 await page.screenshot({path:dir+'/hyperspace-whirlpool-anticlockwise.png',timeout:120000});
 await page.getByRole('checkbox',{name:'Show Whirlpool Influence Boundaries'}).check();
 await page.getByRole('button',{name:'Hide Hyperspace Whirlpool'}).click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainWhirlpoolHexes==='0'&&window.modelCacheStats().entries===0);
 stage='whole-map black hole';await page.getByRole('button',{name:'Show Black Hole Map'}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainBlackHolesLoaded==='1'&&d.blackHoleFinalRender==='true'&&d.terrainGravityHexes==='640'&&d.terrainGravityFields==='1'&&Number(d.terrainGravityStreams)>0&&Number(d.terrainAnimationFrames)>1;},null,{timeout:120000});
 await page.screenshot({path:dir+'/black-hole-map.png',timeout:120000});
 await page.getByRole('button',{name:'Hide Black Hole Map'}).click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainBlackHoles==='0'&&document.querySelector('.map3d-viewport')?.dataset.terrainGravityHexes==='0'&&window.modelCacheStats().entries===0);
 stage='meteor swarm';await page.getByRole('button',{name:'Show Meteor Swarm'}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainMeteorRenderer==='particles'&&Number(d.terrainMeteorParticles)>0&&Number(d.terrainAnimationFrames)>1;},null,{timeout:120000});
 const meteor=await data();assert.equal(meteor.terrainMeteorHexes,'5');assert.equal(meteor.terrainMeteorClusters,'2');assert.equal(meteor.terrainMeteorRocks,'180');assert.equal(meteor.terrainMeteorParticles,'180');assert.equal(meteor.terrainMeteorDetailed,'0');assert.equal(meteor.terrainMeteorOriginalDetailed,'0');assert.equal(meteor.terrainMeteorSharedTextured,'0');assert.deepEqual(JSON.parse(meteor.terrainMeteorSourceScenes),[]);assert.equal(meteor.terrainMeteorBatches,'1');assert.equal(meteor.terrainMeteorProxy,'0');assert.equal(meteor.terrainAnimatedPlanets,'0');
 assert.ok(!requests.includes('/models/terrain/meteor-rock.glb'),'Live meteors must not download a mesh');await page.screenshot({path:dir+'/meteor-swarm.png',timeout:120000});
 await page.getByRole('button',{name:'Remove Meteor Swarm'}).click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainMeteorRocks==='0'&&window.modelCacheStats().entries===0);
 stage='independent nebula';await page.getByRole('button',{name:'Show Independent Nebula'}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainNebulaHexes==='3'&&d.terrainStormHexes==='0'&&d.terrainMeteorRocks==='0'&&Number(d.terrainAnimationFrames)>1;},null,{timeout:120000});
 await page.screenshot({path:dir+'/independent-nebula.png',timeout:120000});
 await page.getByRole('button',{name:'Show Meteor Swarm'}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainMeteorRenderer==='particles'&&Number(d.terrainMeteorParticles)>0&&d.terrainNebulaHexes==='3';},null,{timeout:120000});
 await page.getByRole('button',{name:'Remove Meteor Swarm'}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainMeteorRocks==='0'&&d.terrainNebulaHexes==='3';});
 await page.getByRole('button',{name:'Remove Independent Nebula'}).click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainNebulaHexes==='0'&&window.modelCacheStats().entries===0);
 stage='continental distance presets';
 const counts=[],radii=[];
 for(const distance of ['distant','intermediate','close']){
  await page.getByLabel('Continental Distance Test').selectOption(distance);
  await page.waitForFunction(previous=>{const d=document.querySelector('.map3d-viewport')?.dataset,a=JSON.parse(d?.terrainAtmosphereEnvelopes||'[]')[0];return d?.terrainModelsLoaded==='1'&&a?.hexCount>previous;},counts.at(-1)??0,{timeout:120000});
  const envelope=JSON.parse((await data()).terrainAtmosphereEnvelopes)[0];counts.push(envelope.hexCount);radii.push([envelope.radius,envelope.atmosphereRadius]);assert.ok(envelope.shells>0,'Continental model atmosphere shell must be reused');
  await page.screenshot({path:dir+'/continental-'+distance+'.png',timeout:120000});
 }
 assert.deepEqual(radii[0],radii[1]);assert.deepEqual(radii[1],radii[2]);
 await page.getByLabel('Continental Distance Test').selectOption('');
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainPlanetCount==='0'&&window.modelCacheStats().entries===0);
 stage='textured asteroid fields';
 for(const [button,hexes,count] of [['Add Asteroid Field',12,384],['Expand Asteroid Field',64,768]]){
  await page.getByRole('button',{name:button}).click();
  await page.waitForFunction(({hexes,count})=>{const d=document.querySelector('.map3d-viewport')?.dataset;return Number(d?.terrainTexturedAsteroidHexes)===hexes&&Number(d?.terrainAsteroidInstances)===count;},{hexes,count},{timeout:120000});
  const d=await data();assert.equal(d.terrainModelsUnavailable,'0');if(hexes===12)assert.equal(d.terrainAsteroidBatches,'1');else assert.ok(Number(d.terrainAsteroidBatches)>1,'large field split into spatial GPU batches');
  assert.ok(requests.includes('/models/terrain/asteroid-rocks.glb.gz'));
  await page.screenshot({path:dir+'/asteroids-'+hexes+'.png',timeout:120000});
 }
 await page.getByRole('button',{name:'Remove Asteroid Field'}).click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainTexturedAsteroidHexes==='0'&&window.modelCacheStats().entries===0);
 stage='individual asteroid instancing';
 await page.getByRole('button',{name:'Add Individual Asteroids'}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d?.terrainIndividualAsteroidCount==='3'&&d.terrainIndividualAsteroidsLoaded==='3'&&Number(d.terrainIndividualAsteroidBatches)>0;},null,{timeout:120000});
 assert.equal((await data()).terrainModelsUnavailable,'0');assert.ok(requests.includes('/models/terrain/asteroid-rocks.glb.gz'));
 await page.screenshot({path:dir+'/individual-asteroids.png',timeout:120000});
 await page.getByRole('button',{name:'Remove Individual Asteroids'}).click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainIndividualAsteroidCount==='0'&&window.modelCacheStats().entries===0);
 await page.getByRole('button',{name:'Close Map'}).click();
 await page.waitForFunction(()=>!document.querySelector('.map3d-viewport'));
 assert.equal(await page.evaluate(()=>window.modelCacheStats().entries),0);
 await page.waitForFunction(()=>window.earthTextureCacheSize()===0,null,{timeout:120000});
 stage='split 8K atmosphere radiance isolation';
 const atmospheric=await page.evaluate(()=>window.compareEarthAtmosphere8k());
 for(const sample of atmospheric.samples){
  await writeFile(dir+'/atmosphere-'+sample.variant+'-'+sample.name+'-'+sample.view+'.png',Buffer.from(sample.image.split(',')[1],'base64'));delete sample.image;
 }
 await writeFile(dir+'/earth-atmosphere-radiance.json',JSON.stringify(atmospheric,null,2));
 console.log('Earth atmosphere metrics: '+JSON.stringify(atmospheric));
 assert.equal(atmospheric.samples.length,48);
 assert.equal(atmospheric.diagnostic.reliefMode,'native-normal');assert.equal(atmospheric.diagnostic.bump,null);
 assert.equal(atmospheric.diagnostic.normal.width,8192);assert.equal(atmospheric.diagnostic.normal.height,4096);
 assert.equal(atmospheric.diagnostic.cloud.width,8192);
 assert.equal(atmospheric.diagnostic.outer.channel,0);assert.equal(atmospheric.diagnostic.inner.channel,0);
 assert.equal(atmospheric.diagnostic.outer.uvLevels,20);assert.equal(atmospheric.diagnostic.inner.uvLevels,5);
 const find=(variant,name,view)=>atmospheric.samples.find(s=>s.variant===variant&&s.name===name&&s.view===view);
 for(const sample of atmospheric.samples)assert.equal(sample.error,0,sample.variant+' '+sample.name+' '+sample.view);
 for(const view of ['reference','tactical']){
  for(const name of ['surface','surface-clouds']){
   assert.deepEqual(find('stage4b',name,view).regions,find('stage4',name,view).regions,'atmosphere-only change preserves '+name+' '+view);
  }
  const old=find('stage4','all-no-post',view),now=find('stage4b','all-no-post',view);
  assert.ok(now.regions.disc.mean>old.regions.disc.mean,'atmosphere lifts disc before post-processing '+view);
  assert.equal(now.regions.outside.mean,0,'no radiance beyond atmosphere '+view);
  const colour=find('stage4c','all-no-post',view),baseline=find('stage4b','surface-clouds',view);
  for(const name of ['surface','surface-clouds']){
   assert.deepEqual(find('stage4c',name,view).regions,find('stage4b',name,view).regions,'Stage 4C preserves '+name+' '+view);
  }
  const excess=rgb=>rgb[2]-rgb[0];
  assert.ok(excess(colour.regions.disc.rgb)<excess(now.regions.disc.rgb),'Stage 4C reduces disc blue excess '+view);
  assert.ok(colour.regions.disc.mean>=.9*now.regions.disc.mean,'Stage 4C retains at least 90% of disc luminance '+view);
  // Isolate the atmosphere by subtracting the unchanged surface/clouds
  // baseline. Compare chromaticity rather than raw blue-red magnitude:
  // limb and disc cover different areas and have different brightness.
  const atmosphericRGB=region=>colour.regions[region].rgb.map((v,i)=>v-baseline.regions[region].rgb[i]);
  const discRGB=atmosphericRGB('disc'),limbRGB=atmosphericRGB('limb');
  const chroma=rgb=>excess(rgb)/Math.max(1e-8,rgb.reduce((a,b)=>a+b,0));
  assert.ok(limbRGB[2]>limbRGB[0],'limb retains blue atmospheric contribution '+view);
  assert.ok(chroma(limbRGB)>chroma(discRGB),'atmospheric limb is bluer than disc '+view);
  assert.equal(colour.regions.outside.mean,0,'Stage 4C no radiance outside atmosphere '+view);
  const relief=find('stage4e','surface',view),prior=find('stage4c','surface',view);
  assert.ok(relief.regions.disc.mean>0,'native relief globe is visible '+view);
  assert.notDeepEqual(relief.regions.disc,prior.regions.disc,'native normals change actual surface pixels '+view);
  assert.equal(find('stage4e','all-no-post',view).regions.outside.mean,0,'native relief retains atmosphere bounds '+view);
 }
 assert.equal(await page.evaluate(()=>window.modelCacheStats().entries),0);
 assert.equal(await page.evaluate(()=>window.earthTextureCacheSize()),0);
 assert.deepEqual(errors,[]);assert.deepEqual(consoleErrors.filter(x=>/Shader Error|VALIDATE_STATUS|FRAMEBUFFER_INCOMPLETE|GL_INVALID_OPERATION/i.test(x)),[]);
 await writeFile(dir+'/results.json',JSON.stringify({results,isolation,pair,tacticalPreferenceTestedSeparately:true,fallback:true,cacheReleased:true},null,2));
 console.log('PASS all six high-resolution animated planets, all asset tiers, standard fallback, and cleanup');
 }catch(error){
  const dataset=await page.locator('.map3d-viewport').evaluate(el=>({...el.dataset}),undefined,{timeout:2000}).catch(()=>null);
  const diagnostics={stage,error:String(error),dataset,results,requests:requests.filter(x=>x.includes('/models/terrain/')),failures,errors,consoleErrors};
  console.error(JSON.stringify(diagnostics,null,2));
  await writeFile(dir+'/failure.json',JSON.stringify(diagnostics,null,2));
  await page.screenshot({path:dir+'/failure.png',timeout:5000}).catch(()=>{});throw error;
 }
}finally{await browser.close();}
