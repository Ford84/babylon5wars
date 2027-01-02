import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {cpus,totalmem} from 'node:os';
const dir='browser-screens/gpu-optimisations';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const cases=[
 ...[24,48].flatMap(ships=>['baseline','combined'].map(variant=>({ships,variant,scene:'fleet',quality:'high'}))),
 ...['baseline','instancing','combined'].map(variant=>({ships:24,variant,scene:'mixed',quality:'high'})),
 ...['balanced','performance'].map(quality=>({ships:24,variant:'combined',scene:'mixed',quality}))
];
const percentile=(values,p)=>{const a=[...values].sort((a,b)=>a-b);return a[Math.min(a.length-1,Math.ceil(a.length*p)-1)];};
const summary=a=>({count:a.length,median:percentile(a,.5),p95:percentile(a,.95),max:Math.max(...a)});
const reports=[],comparisons=[];
const output={commit:process.env.GITHUB_SHA??null,renderer:'Chromium SwiftShader (software)',browser:browser.version(),cpu:cpus()[0]?.model,logicalCpus:cpus().length,totalSystemMemory:totalmem(),baseline:'pre-PR #364 clone/procedural-overflow approximation; merged asteroid/celestial features retained',reports,comparisons};
const save=()=>writeFile(dir+'/results.json',JSON.stringify(output,null,2));
try{
 for(const config of cases){
  const context=await browser.newContext({viewport:{width:1280,height:900},deviceScaleFactor:1});
  try{
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const cdp=await context.newCDPSession(page);
   await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});await cdp.send('Performance.enable');
   await page.addInitScript(()=>performance.setResourceTimingBufferSize(10000));
   const start=Date.now();await page.goto('http://127.0.0.1:5173/tests/fixtures/gpu-optimisation-benchmark.html?'+new URLSearchParams(config));
   await page.waitForFunction(({scene,quality,variant})=>{
    const s=window.latestSample,c=window.benchmarkConfig,d=document.querySelector('.map3d-viewport')?.dataset;
    if(!s||!c||!d||s.diagnosticMode!==variant||s.units!==c.expectedUnits||s.hullFactories!==c.hulls.length||s.fighterFactories!==1||s.shuttleFactories!==1||s.fighterStats.slots!==c.expectedSlots||!s.calls||!s.triangles)return false;
    if(scene==='fleet')return true;
    const phases=JSON.parse(d.terrainCelestialPhases||'[]');
    return d.terrainPlanetCount==='3'&&d.terrainBlackHolesLoaded==='1'&&d.terrainAnimatedPlanets==='2'&&phases.length===3&&phases.every(x=>x.periodSeconds===(x.modelId==='stellar-black-hole'?24:3600))&&d.terrainAsteroidHexes==='64'&&d.terrainIndividualAsteroidCount==='6'&&Number(d.terrainMeteorRocks)>0&&d.terrainModelsUnavailable==='0'&&(variant==='combined'?d.terrainMeteorRenderer==='particles'&&Number(d.terrainMeteorParticles)===Number(d.terrainMeteorRocks):d.terrainMeteorLoaded==='1')&&(quality==='performance'||d.terrainTexturedAsteroidHexes==='64'&&d.terrainIndividualAsteroidsLoaded==='6');
   },config,{timeout:180000});
   const readyMs=Date.now()-start,canvas=await page.locator('.map3d-viewport canvas').elementHandle();
   const measured=await page.evaluate(async()=>{
    const next=()=>new Promise(resolve=>requestAnimationFrame(resolve)),data=()=>({...document.querySelector('.map3d-viewport').dataset});
    const advance=async()=>{const tick=window.benchmarkTick;window.advanceFleet();const deadline=performance.now()+15000;while(window.benchmarkTick===tick){if(performance.now()>deadline)throw Error('Fleet update did not commit');await next();}const previous=window.latestSample;while(window.latestSample===previous){if(performance.now()>deadline)throw Error('No actual render after fleet update');await next();}await next();};
    for(let i=0;i<3;i++)await advance();
    const before=data();window.samples=[];window.recordSamples=true;
    const intervals=[];
    for(let i=0;i<8;i++){const start=performance.now();await advance();intervals.push(performance.now()-start);}
    window.recordSamples=false;
    const after=data(),resources=performance.getEntriesByType('resource').filter(e=>new URL(e.name).pathname.startsWith('/models/')).map(e=>({path:new URL(e.name).pathname,transferBytes:e.transferSize,encodedBytes:e.encodedBodySize,durationMs:e.duration}));
    return {config:window.benchmarkConfig,samples:window.samples,latest:window.latestSample,intervals,before,after,resources};
   });
   const {latest,after,before}=measured;
   if(config.scene==='mixed'&&config.variant==='combined')assert.ok(!measured.resources.some(x=>x.path==='/models/terrain/meteor-rock.glb'),'Live meteor particles must not request their old GLB');
   assert.ok(measured.samples.length>=8,'Insufficient actual render samples');assert.ok(measured.resources.length>0);
   assert.equal(latest.units,measured.config.expectedUnits);assert.equal(latest.fighterStats.slots,measured.config.expectedSlots);
   if(config.variant==='baseline'){assert.equal(latest.pooledUnits.units,0);assert.equal(latest.fighterStats.instancedFlights,0);}
   else{assert.ok(latest.pooledUnits.units>=3,'No real repeated units pooled');assert.equal(latest.fighterStats.instancedFlights,measured.config.flights);}
   assert.equal(after.terrainModelsUnavailable,'0');
   const terrain=Object.fromEntries(Object.entries(after).filter(([k])=>/^terrain(?:Meteor|Asteroid|IndividualAsteroid|Planet|BlackHole|Celestial|Animation)/.test(k)));
   if(config.scene==='mixed'){
    const rocks=Number(after.terrainMeteorRocks),original=Number(after.terrainMeteorOriginalDetailed),shared=Number(after.terrainMeteorSharedTextured),proxy=Number(after.terrainMeteorProxy),scenes=JSON.parse(after.terrainMeteorSourceScenes);
    const particles=Number(after.terrainMeteorParticles);
    assert.equal(original+shared+proxy+particles,rocks);
    assert.equal(original,config.variant==='combined'?0:Math.min(rocks,120));assert.equal(shared,0);
    assert.equal(particles,config.variant==='combined'?rocks:0);
    if(particles){assert.deepEqual(scenes,[]);assert.ok(Number(after.terrainMeteorBatches)>0);assert.equal(after.terrainMeteorLoaded,'0');}
    const previous=JSON.parse(before.terrainCelestialPhases),current=JSON.parse(after.terrainCelestialPhases);
    assert.equal(current.length,3);for(const body of current){const old=previous.find(x=>x.id===body.id);assert.ok(old);const period=body.modelId==='stellar-black-hole'?24:3600;assert.equal(body.periodSeconds,period);const elapsed=Number(after.terrainCelestialSampleSeconds)-Number(before.terrainCelestialSampleSeconds);assert.ok(elapsed>0,'Celestial clock stopped');const expected=(old.phase+elapsed/period)%1;assert.ok(Math.min(Math.abs(body.phase-expected),1-Math.abs(body.phase-expected))<1e-9,'Celestial phase drift: '+body.id);}
   }
   assert.ok(await canvas.evaluate(n=>n===document.querySelector('.map3d-viewport canvas')));assert.deepEqual(errors,[]);
   const metrics=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
   const report={...measured.config,readyMs,cpuRenderMs:summary(measured.samples.map(s=>s.cpuRenderMs)),twoRafUpdateMs:summary(measured.intervals),calls:summary(measured.samples.map(s=>s.calls)),triangles:summary(measured.samples.map(s=>s.triangles)),renderer:latest,terrain,jsHeapUsedBytes:metrics.JSHeapUsedSize,modelRequests:measured.resources.length,modelTransferBytes:measured.resources.reduce((n,x)=>n+x.transferBytes,0),modelResources:measured.resources};
   await page.locator('#close-benchmark').click();await page.waitForFunction(()=>window.modelCacheStats().entries===0,null,{timeout:60000});report.cacheReleased=true;
   reports.push(report);await save();console.log('GPU BENCHMARK '+JSON.stringify({ships:report.ships,scene:report.scene,quality:report.quality,variant:report.variant,calls:report.calls,triangles:report.triangles,cpuRenderMs:report.cpuRenderMs,twoRafUpdateMs:report.twoRafUpdateMs,pooled:latest.pooledUnits,fighters:latest.fighterStats,meteors:terrain.terrainMeteorRocks,original:terrain.terrainMeteorOriginalDetailed,shared:terrain.terrainMeteorSharedTextured,particles:terrain.terrainMeteorParticles,meteorSourceScenes:terrain.terrainMeteorSourceScenes,meteorBatches:terrain.terrainMeteorBatches,proxy:terrain.terrainMeteorProxy,cacheReleased:true}));
  }finally{await context.close();}
 }
 const find=(ships,scene,variant)=>reports.find(r=>r.ships===ships&&r.scene===scene&&r.variant===variant&&r.quality==='high');
 const compare=(baseline,other)=>({ships:baseline.ships,scene:baseline.scene,baseline:baseline.variant,comparison:other.variant,drawCallsBefore:baseline.calls.median,drawCallsAfter:other.calls.median,drawCallReductionPct:100*(1-other.calls.median/baseline.calls.median),trianglesBefore:baseline.triangles.median,trianglesAfter:other.triangles.median,cpuRenderMsBefore:baseline.cpuRenderMs.median,cpuRenderMsAfter:other.cpuRenderMs.median,twoRafMsBefore:baseline.twoRafUpdateMs.median,twoRafMsAfter:other.twoRafUpdateMs.median});
 for(const n of [24,48]){const a=find(n,'fleet','baseline'),b=find(n,'fleet','combined');assert.ok(b.calls.median<a.calls.median,'Fleet instancing did not reduce actual draw calls: '+n);comparisons.push(compare(a,b));}
 const a=find(24,'mixed','baseline'),b=find(24,'mixed','instancing'),c=find(24,'mixed','combined');
 assert.equal(a.renderer.units,b.renderer.units);assert.equal(b.renderer.units,c.renderer.units);assert.equal(a.terrain.terrainMeteorRocks,c.terrain.terrainMeteorRocks);
 assert.ok(c.triangles.median<b.triangles.median,'Particle meteor swarm should reduce the mixed-scene triangle workload versus historical variants/proxy');
 comparisons.push(compare(a,b),compare(b,c),compare(a,c));await save();
 console.log('GPU COMPARISONS '+JSON.stringify(comparisons));console.log('PASS integrated matched GPU renderer benchmark: exact active units and slots, terrain coverage, celestial clock, draw-call reduction and cache cleanup');
}finally{await browser.close();}
