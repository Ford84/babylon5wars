import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {GPU_VARIANTS} from '../shared/gpu-variant-manifest.mjs';
import {TACTICAL_VARIANTS} from '../shared/tactical-variant-manifest.mjs';
import {hullModel,fighterModel,SMALL_CRAFT_ASSETS} from '../shared/ship-assets.mjs';
// Check actual fixture assets, not a historical fleet-wide variant count.
const sources={octurion:hullModel('centauri-octurion-v2-2e-sf').url,a:hullModel('minbari-white-star-v3-2e-sf').url,b:hullModel('minbari-white-star-v3-2e-sf').url,amar:hullModel('centauri-amar-v2-2e-sf').url,fighter:fighterModel('centauri-sentri-v3-2e-sf').url,larisi:SMALL_CRAFT_ASSETS.larisi.url,'gpu-fighter':fighterModel('centauri-sitara-v2-2e-sf').url};
for(const source of Object.values(sources))assert.ok(TACTICAL_VARIANTS[source]?.url,'Missing tactical source '+source);
for(const id of ['octurion','amar','larisi','gpu-fighter']){const v=GPU_VARIANTS[TACTICAL_VARIANTS[sources[id]].url];assert.ok(v?.gpu&&v?.mesh,'Missing expected compressed variants '+id);}
const expected=(id,mode)=>{const low=TACTICAL_VARIANTS[sources[id]].url,v=GPU_VARIANTS[low];return mode==='gpu'?(v?.gpu?.url??v?.mesh?.url??low):mode==='mesh-fallback'?(v?.mesh?.url??low):low;};
const dir='browser-screens/gpu-runtime';await mkdir(dir,{recursive:true});
const white=sources.a,low=TACTICAL_VARIANTS[white].url;
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results={};
try{
 for(const mode of ['gpu','mesh-fallback','reduced-fallback']){
  const page=await browser.newPage({viewport:{width:1280,height:900}}),requests=[],errors=[];
  page.on('request',r=>requests.push(new URL(r.url()).pathname));page.on('pageerror',e=>errors.push(e.message));
  if(mode!=='gpu')await page.route('**/models/compressed/gpu/**',r=>r.abort());
  if(mode==='reduced-fallback')await page.route('**/models/compressed/mesh/**',r=>r.abort());
  try{
   await page.goto('http://127.0.0.1:5173/tests/fixtures/tactical-lod.html?gpu=1');
   await page.waitForFunction(()=>window.audit?.length===7&&window.sample?.fighterFactories===2,null,{timeout:180000});
   const initial=await page.evaluate(()=>({audit:window.audit,sample:window.sample,cache:window.modelCacheStats()})),a=initial.audit.find(x=>x.id==='a');
   assert.equal(a.renderedUrl,expected('a',mode));
   assert.equal(initial.audit.find(x=>x.id==='b').renderedUrl,a.renderedUrl);
   for(const row of initial.audit){assert.equal(row.renderedUrl,expected(row.id,mode),row.id+' '+mode);assert.equal(row.detail,'tactical');assert.ok(row.meshCount>0);}
   assert.ok(!requests.includes(white));
   if(mode==='gpu'){
    for(const row of initial.audit){const compressed=expected(row.id,mode).includes('/compressed/gpu/');assert.equal(row.gpuTextures>0,compressed,row.id+' actual GPU texture state');}
    assert.ok(requests.some(x=>x.startsWith('/models/compressed/gpu/fighters/')));
    assert.ok(requests.some(x=>x.includes('basis_transcoder')&&x.endsWith('.wasm')));
    await page.getByRole('button',{name:'Find White Star A',exact:true}).click();
    for(let i=0;i<6;i++)await page.getByRole('button',{name:'+ Zoom In',exact:true}).click();
    await page.waitForFunction(()=>window.audit?.find(x=>x.id==='a')?.detail==='full',null,{timeout:120000});
    const close=await page.evaluate(()=>({audit:window.audit,cache:window.modelCacheStats()}));
    assert.equal(close.audit.find(x=>x.id==='a').renderedUrl,white);assert.equal(close.audit.find(x=>x.id==='a').gpuTextures,0);
    assert.equal(close.audit.find(x=>x.id==='b').renderedUrl,expected('b',mode));
    assert.equal(close.cache.entries,initial.cache.entries+1);
    await page.getByRole('button',{name:'Show Whole Map',exact:true}).click();
    await page.waitForFunction(()=>window.audit?.every(x=>x.detail==='tactical')&&window.modelCacheStats().entries===6);
    await page.screenshot({path:dir+'/gpu-fleet.png',timeout:120000}).catch(()=>{});
    results.focus=close;
   }
   assert.equal(initial.cache.entries,6);assert.equal(initial.cache.idleReady,0);
   await page.locator('#close-map').click();await page.waitForFunction(()=>window.modelCacheStats().entries===0);
   assert.deepEqual(errors,[]);
   results[mode]={initial,requests,cacheAfterClose:await page.evaluate(()=>window.modelCacheStats())};
   console.log('PASS '+mode+': loaded correct asset, shared sources, no original until focus, all resources released');
  }finally{await page.close();}
 }
 await writeFile(dir+'/results.json',JSON.stringify(results,null,2));
}finally{await browser.close();}
