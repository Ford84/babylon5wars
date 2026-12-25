import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {cpus,totalmem} from 'node:os';
const compare=process.argv.includes('--compare');
const dir=compare?'browser-screens/stage3-final':'browser-screens/stage3';
const cases=compare?[8,24,48].flatMap(ships=>['original','reduced','mesh','gpu'].map(mode=>({ships,mode}))):[8,24,48].map(ships=>({ships,mode:'gpu'}));
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const percentile=(values,p)=>{const a=[...values].sort((a,b)=>a-b);return a[Math.min(a.length-1,Math.ceil(a.length*p)-1)];};
const summary=a=>({count:a.length,median:percentile(a,.5),p95:percentile(a,.95),max:Math.max(...a)});
const reports=[];
try{
 for(const {ships,mode} of cases){
  const context=await browser.newContext({viewport:{width:1280,height:900},deviceScaleFactor:1});
  try{
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const cdp=await context.newCDPSession(page);
   await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
   await cdp.send('Performance.enable');
   // Preserve resource timings beyond the default buffer in the large Vite module graph.
   await page.addInitScript(()=>performance.setResourceTimingBufferSize(10000));
   const start=Date.now();
   await page.goto('http://127.0.0.1:5173/tests/fixtures/stage3-performance.html?ships='+ships+'&mode='+mode);
   await page.waitForFunction(()=>{const s=window.latestSample,c=window.benchmarkConfig;return s&&c&&s.units===c.expectedUnits&&s.hullFactories===c.hulls.length&&s.fighterFactories===1&&s.shuttleFactories===1&&s.triangles>0&&s.calls>0;},null,{timeout:180000});
   const readyMs=Date.now()-start;
   const canvas=page.locator('.map3d-viewport canvas');
   await canvas.waitFor({state:'visible'});
   const handle=await canvas.elementHandle();
   const measured=await page.evaluate(async(count)=>{
    const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    for(let i=0;i<3;i++){window.advanceFleet();await next();await next();}
    window.samples=[];window.recordSamples=true;
    const intervals=[];
    for(let i=0;i<count;i++){const t=performance.now(),before=window.samples.length;window.advanceFleet();await next();await next();intervals.push(performance.now()-t);const deadline=performance.now()+15000;while(window.samples.length===before&&performance.now()<deadline)await next();if(window.samples.length===before)throw Error('No real render sample after fleet update '+i);}
    window.recordSamples=false;
    const resources=performance.getEntriesByType('resource'),pack=e=>({path:new URL(e.name).pathname,transferBytes:e.transferSize,encodedBytes:e.encodedBodySize,decodedBytes:e.decodedBodySize,durationMs:e.duration});
    const models=resources.filter(e=>new URL(e.name).pathname.startsWith('/models/')).map(pack),decoders=resources.filter(e=>new URL(e.name).pathname.includes('basis_transcoder')).map(pack);
    return {config:window.benchmarkConfig,samples:window.samples,intervals,models,decoders,latest:window.latestSample};
   },compare?8:16);
   assert.ok(measured.samples.length>=(compare?8:16),'Insufficient real render samples');
   assert.ok(measured.latest.triangles>0&&measured.latest.calls>0&&measured.models.length>0,'Missing measured rendering or model transfers: '+JSON.stringify({config:measured.config,latest:measured.latest,models:measured.models.length}));
   assert.deepEqual(errors,[]);
   assert.ok(await handle.evaluate(n=>n===document.querySelector('.map3d-viewport canvas')));
   const metrics=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
   const report={...measured.config,readyMs,cpuRenderMs:summary(measured.samples.map(s=>s.cpuRenderMs)),twoAnimationFrameUpdateMs:summary(measured.intervals),renderer:measured.latest,jsHeapUsedBytes:metrics.JSHeapUsedSize,modelRequests:measured.models.length,modelTransferBytes:measured.models.reduce((n,x)=>n+x.transferBytes,0),modelResources:measured.models,decoderTransferBytes:measured.decoders.reduce((n,x)=>n+x.transferBytes,0),decoderResources:measured.decoders};
   if(compare){
    const paths=report.modelResources.map(x=>x.path);
    assert.equal(report.renderer.modelCache.idleReady,0);
    if(mode==='original')assert.ok(paths.every(p=>!p.includes('/tactical/')&&!p.includes('/compressed/')));
    if(mode==='reduced')assert.ok(paths.some(p=>p.includes('/tactical/'))&&paths.every(p=>!p.includes('/compressed/')));
    if(mode==='mesh')assert.ok(paths.some(p=>p.includes('/compressed/mesh/'))&&paths.every(p=>!p.includes('/compressed/gpu/')));
    if(mode==='gpu')assert.ok(paths.some(p=>p.includes('/compressed/gpu/')),'GPU variant not actually requested');
   }
   reports.push(report);console.log(JSON.stringify(report));
   await writeFile(dir+'/fleet-baseline.json',JSON.stringify({commit:process.env.GITHUB_SHA??null,renderer:'Chromium SwiftShader (software)',browser:browser.version(),cpu:cpus()[0]?.model,logicalCpus:cpus().length,totalSystemMemory:totalmem(),reports},null,2));
   // Optional screenshot: preserve measured data even if software rendering is slow.
   if(!compare)await page.screenshot({path:dir+'/fleet-'+ships+'.png',timeout:120000}).catch(e=>console.warn('Optional screenshot unavailable: '+e.message));
  }finally{await context.close();}
 }
 if(compare){
  for(const ships of [8,24,48]){const group=reports.filter(r=>r.ships===ships),original=group.find(r=>r.mode==='original'),reduced=group.find(r=>r.mode==='reduced');assert.equal(group.length,4);assert.ok(reduced.renderer.triangles<original.renderer.triangles);for(const r of group.filter(r=>r.mode!=='original'))assert.equal(r.renderer.triangles,reduced.renderer.triangles,'Compression changed triangle workload');}
  console.log('PASS matched original, reduced, mesh-only and GPU fleet comparison for all three sizes');
 }
}finally{await browser.close();}
