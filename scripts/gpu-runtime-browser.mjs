import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {GPU_VARIANTS} from '../shared/gpu-variant-manifest.mjs';
import {TACTICAL_VARIANTS} from '../shared/tactical-variant-manifest.mjs';
assert.equal(Object.keys(GPU_VARIANTS).length,23);
assert.equal(Object.values(GPU_VARIANTS).filter(x=>x.gpu).length,21);
const dir='browser-screens/gpu-runtime';await mkdir(dir,{recursive:true});
const white='/models/ships/minbari-white-star-textured.glb.gz',low=TACTICAL_VARIANTS[white].url,variants=GPU_VARIANTS[low];
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results={};
try{
 for(const mode of ['gpu','mesh-fallback','reduced-fallback']){
  const page=await browser.newPage({viewport:{width:1280,height:900}}),requests=[],errors=[];
  page.on('request',r=>requests.push(new URL(r.url()).pathname));page.on('pageerror',e=>errors.push(e.message));
  if(mode!=='gpu')await page.route('**/models/compressed/gpu/**',r=>r.abort());
  if(mode==='reduced-fallback')await page.route('**'+variants.mesh.url,r=>r.abort());
  try{
   await page.goto('http://127.0.0.1:5173/tests/fixtures/tactical-lod.html?gpu=1');
   await page.waitForFunction(()=>window.audit?.length===5&&window.sample?.fighterFactories===1,null,{timeout:180000});
   const initial=await page.evaluate(()=>({audit:window.audit,sample:window.sample,cache:window.modelCacheStats()})),a=initial.audit.find(x=>x.id==='a');
   assert.equal(a.renderedUrl,mode==='gpu'?variants.gpu.url:mode==='mesh-fallback'?variants.mesh.url:low);
   assert.equal(initial.audit.find(x=>x.id==='b').renderedUrl,a.renderedUrl);
   assert.ok(!requests.includes(white));
   if(mode==='gpu'){
    assert.ok(initial.audit.every(x=>x.gpuTextures>0&&x.detail==='tactical'));
    assert.ok(requests.some(x=>x.startsWith('/models/compressed/gpu/fighters/')));
    assert.ok(requests.some(x=>x.includes('basis_transcoder')&&x.endsWith('.wasm')));
    await page.getByRole('button',{name:'Find White Star A',exact:true}).click();
    for(let i=0;i<6;i++)await page.getByRole('button',{name:'+ Zoom In',exact:true}).click();
    await page.waitForFunction(()=>window.audit?.find(x=>x.id==='a')?.detail==='full',null,{timeout:120000});
    const close=await page.evaluate(()=>({audit:window.audit,cache:window.modelCacheStats()}));
    assert.equal(close.audit.find(x=>x.id==='a').renderedUrl,white);assert.equal(close.audit.find(x=>x.id==='a').gpuTextures,0);
    assert.equal(close.audit.find(x=>x.id==='b').renderedUrl,variants.gpu.url);
    assert.equal(close.cache.entries,initial.cache.entries+1);
    await page.getByRole('button',{name:'Show Whole Map',exact:true}).click();
    await page.waitForFunction(()=>window.audit?.every(x=>x.detail==='tactical')&&window.modelCacheStats().entries===5);
    await page.screenshot({path:dir+'/gpu-fleet.png',timeout:120000}).catch(()=>{});
    results.focus=close;
   }
   assert.equal(initial.cache.entries,5);assert.equal(initial.cache.idleReady,0);
   await page.locator('#close-map').click();await page.waitForFunction(()=>window.modelCacheStats().entries===0);
   assert.deepEqual(errors,[]);
   results[mode]={initial,requests,cacheAfterClose:await page.evaluate(()=>window.modelCacheStats())};
   console.log('PASS '+mode+': loaded correct asset, shared sources, no original until focus, all resources released');
  }finally{await page.close();}
 }
 await writeFile(dir+'/results.json',JSON.stringify(results,null,2));
}finally{await browser.close();}
