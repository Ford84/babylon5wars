import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {cpus,totalmem} from 'node:os';
const dir='browser-screens/stage3';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const percentile=(values,p)=>{const a=[...values].sort((a,b)=>a-b);return a[Math.min(a.length-1,Math.ceil(a.length*p)-1)];};
const summary=a=>({count:a.length,median:percentile(a,.5),p95:percentile(a,.95),max:Math.max(...a)});
const reports=[];
try{
 for(const ships of [8,24,48]){
  const context=await browser.newContext({viewport:{width:1280,height:900},deviceScaleFactor:1});
  try{
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const cdp=await context.newCDPSession(page);
   await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
   await cdp.send('Performance.enable');
   const start=Date.now();
   await page.goto('http://127.0.0.1:5173/tests/fixtures/stage3-performance.html?ships='+ships);
   await page.waitForFunction(()=>{const s=window.latestSample,c=window.benchmarkConfig;return s&&c&&s.units===c.expectedUnits&&s.hullFactories===c.hulls.length&&s.fighterFactories===1&&s.shuttleFactories===1;},null,{timeout:180000});
   const readyMs=Date.now()-start;
   const canvas=page.locator('.map3d-viewport canvas');
   await canvas.waitFor({state:'visible'});
   const handle=await canvas.elementHandle();
   const measured=await page.evaluate(async()=>{
    const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    for(let i=0;i<3;i++){window.advanceFleet();await next();await next();}
    window.samples=[];window.recordSamples=true;
    const intervals=[];
    for(let i=0;i<16;i++){const t=performance.now();window.advanceFleet();await next();await next();intervals.push(performance.now()-t);}
    window.recordSamples=false;
    const models=performance.getEntriesByType('resource').filter(e=>new URL(e.name).pathname.startsWith('/models/')).map(e=>({path:new URL(e.name).pathname,transferBytes:e.transferSize,encodedBytes:e.encodedBodySize,decodedBytes:e.decodedBodySize,durationMs:e.duration}));
    return {config:window.benchmarkConfig,samples:window.samples,intervals,models,latest:window.latestSample};
   });
   assert.ok(measured.samples.length>=16,'Insufficient real render samples');
   assert.ok(measured.latest.triangles>0&&measured.latest.calls>0&&measured.models.length>0);
   assert.deepEqual(errors,[]);
   assert.ok(await handle.evaluate(n=>n===document.querySelector('.map3d-viewport canvas')));
   const metrics=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
   const report={...measured.config,readyMs,cpuRenderMs:summary(measured.samples.map(s=>s.cpuRenderMs)),twoAnimationFrameUpdateMs:summary(measured.intervals),renderer:measured.latest,jsHeapUsedBytes:metrics.JSHeapUsedSize,modelRequests:measured.models.length,modelTransferBytes:measured.models.reduce((n,x)=>n+x.transferBytes,0),modelResources:measured.models};
   reports.push(report);console.log(JSON.stringify(report));
   await writeFile(dir+'/fleet-baseline.json',JSON.stringify({commit:process.env.GITHUB_SHA??null,renderer:'Chromium SwiftShader (software)',browser:browser.version(),cpu:cpus()[0]?.model,logicalCpus:cpus().length,totalSystemMemory:totalmem(),reports},null,2));
   // Optional screenshot: preserve measured data even if software rendering is slow.
   await page.screenshot({path:dir+'/fleet-'+ships+'.png',timeout:120000}).catch(e=>console.warn('Optional screenshot unavailable: '+e.message));
  }finally{await context.close();}
 }
}finally{await browser.close();}
