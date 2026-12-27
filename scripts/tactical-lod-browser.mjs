import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {TACTICAL_VARIANTS} from '../shared/tactical-variant-manifest.mjs';
import {fighterModel,hullModel,SMALL_CRAFT_ASSETS} from '../shared/ship-assets.mjs';
// Assert the actual fixture's required variants, not the unrelated fleet-wide total.
const sentri=fighterModel('centauri-sentri-v3-2e-sf');
const fixtureSources=[
 hullModel('minbari-white-star-v3-2e-sf').url,
 hullModel('centauri-octurion-v2-2e-sf').url,
 hullModel('centauri-amar-v2-2e-sf').url,
 sentri.url,
 SMALL_CRAFT_ASSETS.larisi.url
];
for(const source of fixtureSources){
 assert.ok(Object.hasOwn(TACTICAL_VARIANTS,source),'Missing fixture tactical variant: '+source);
 assert.equal(TACTICAL_VARIANTS[source].url,source.replace('/models/','/models/tactical/'));
}
const sentriLow=TACTICAL_VARIANTS[sentri.url].url;
const dir='browser-screens/tactical-lod';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const white='/models/ships/minbari-white-star-textured.glb.gz',low=TACTICAL_VARIANTS[white].url;
const results={};
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}}),requests=[],errors=[];
 page.on('request',r=>requests.push(new URL(r.url()).pathname));page.on('pageerror',e=>errors.push(e.message));
 let allowOriginal;const gate=new Promise(resolve=>{allowOriginal=resolve;});
 await page.route('**'+white,async route=>{await gate;await route.continue();});
 await page.goto('http://127.0.0.1:5173/tests/fixtures/tactical-lod.html');
 await page.waitForFunction(()=>window.audit?.length===6&&window.sample?.fighterFactories===1,null,{timeout:120000});
 const get=()=>page.evaluate(()=>({audit:window.audit,sample:window.sample}));
 const sampleHandle=()=>page.evaluateHandle(()=>window.sample);
 const waitDraw=async previous=>{try{await page.waitForFunction(old=>window.sample&&window.sample!==old,previous,{timeout:30000});}finally{await previous.dispose();}};
 const initial=await get(),a=initial.audit.find(x=>x.id==='a');
 const baseCache=await page.evaluate(()=>window.modelCacheStats());assert.equal(baseCache.entries,5);assert.equal(baseCache.idleReady,0);
 assert.equal(a.renderedUrl,low);assert.equal(initial.audit.find(x=>x.id==='b').renderedUrl,low);
 for(const id of ['a','b']){const row=initial.audit.find(x=>x.id===id);assert.equal(row.unitInstanced,true,id+' should use shared tactical hull batches');assert.equal(row.unitInstanceId,id);assert.ok(row.unitBatchCounts.every(n=>n===2));}
 assert.notEqual(a.unitInstanceIndex,initial.audit.find(x=>x.id==='b').unitInstanceIndex);
 assert.ok(initial.audit.every(x=>x.detail==='tactical'));
 assert.equal(initial.audit.find(x=>x.id==='octurion').renderedUrl,TACTICAL_VARIANTS['/models/ships/centauri-octurion-textured.glb.gz'].url);
 assert.ok(!requests.includes(white));assert.ok(!requests.some(x=>x.endsWith('.stl')));
 assert.ok(requests.includes(sentriLow),'Registered Sentri tactical asset was not requested');
 const renderedFighter=initial.audit.find(x=>x.id==='fighter');
 assert.ok(renderedFighter,'Sentri missing from actual render audit');
 assert.equal(renderedFighter.assetId,sentri.id);
 assert.equal(renderedFighter.url,sentri.url);
 assert.equal(renderedFighter.renderedUrl,sentriLow,'Sentri did not instantiate its registered tactical model');
 assert.equal(renderedFighter.detail,'tactical');
 assert.equal(renderedFighter.formationCount,6);
 assert.deepEqual(renderedFighter.activeSlots,[1,2,3,4,5,6]);
 assert.ok(renderedFighter.meshCount>0&&Number.isFinite(renderedFighter.extent)&&renderedFighter.extent>0);
 assert.ok(!requests.includes(sentri.url),'Full-detail fighter unexpectedly requested in reduced view');
 const handle=await page.locator('.map3d-viewport canvas').elementHandle();
 await page.getByRole('button',{name:'Find White Star A',exact:true}).click();
 for(let i=0;i<6;i++)await page.getByRole('button',{name:'+ Zoom In',exact:true}).click();
 await page.waitForRequest(r=>new URL(r.url()).pathname===white,{timeout:1000}).catch(()=>{});
 assert.ok(requests.includes(white),'Original was not requested at close focus');
 const pendingA=(await get()).audit.find(x=>x.id==='a');assert.equal(pendingA.renderedUrl,low,'Reduced instance disappeared during pending high detail');assert.equal(pendingA.unitInstanced,true,'Pending original must keep the tactical batch');
 const beforeDetail=await sampleHandle();
 allowOriginal();
 await page.waitForFunction(()=>window.audit?.find(x=>x.id==='a')?.detail==='full',null,{timeout:120000});
 await waitDraw(beforeDetail);
 // Explicitly request a rendered frame via a small viewport change; idle maps do not continuously render.
 const promotedFrame=await sampleHandle();
 await page.setViewportSize({width:1281,height:900});
 await waitDraw(promotedFrame);
 const closeA=await get(),ha=closeA.audit.find(x=>x.id==='a');
 assert.equal((await page.evaluate(()=>window.modelCacheStats())).entries,baseCache.entries+1);
 assert.equal(ha.renderedUrl,white);assert.equal(closeA.audit.find(x=>x.id==='b').renderedUrl,low);
 assert.equal(ha.unitInstanced,false);assert.equal(closeA.audit.find(x=>x.id==='b').unitInstanced,false,'remaining single tactical hull must render independently');
 for(const key of ['x','z','yaw'])assert.equal(ha[key],a[key],key);
 assert.ok(Math.abs(ha.extent-a.extent)/ha.extent<.02,'LOD footprint changed');
 await page.screenshot({path:dir+'/focused-a.png',timeout:120000}).catch(()=>{});
 await page.getByRole('button',{name:'Find White Star B',exact:true}).click();
 await page.waitForFunction(()=>window.audit?.find(x=>x.id==='b')?.detail==='full'&&window.audit?.find(x=>x.id==='a')?.detail==='tactical',null,{timeout:30000});
 const closeB=await get();assert.equal(requests.filter(x=>x===white).length,1);
 assert.equal(closeB.audit.find(x=>x.id==='b').unitInstanced,false);assert.equal(closeB.audit.find(x=>x.id==='a').unitInstanced,false);
 const beforeReset=await sampleHandle();
 await page.getByRole('button',{name:'Show Whole Map',exact:true}).click();
 await page.waitForFunction(()=>window.audit?.length===6&&window.audit.every(x=>x.detail==='tactical'),null,{timeout:30000});
 await waitDraw(beforeReset);
 const reset=await get();assert.ok(await handle.evaluate(n=>n===document.querySelector('.map3d-viewport canvas')));
 assert.ok(reset.audit.filter(x=>['a','b'].includes(x.id)).every(x=>x.unitInstanced&&x.unitInstanceId===x.id));
 assert.deepEqual(await page.evaluate(()=>window.modelCacheStats()),baseCache,'Full detail did not release after reset');
 assert.ok(reset.sample.textures<=closeA.sample.textures,`GPU texture allocations increased after detail release: initial=${initial.sample.textures}, focused=${closeA.sample.textures}, reset=${reset.sample.textures}`);
 assert.deepEqual(errors,[]);
 results.initial=initial;results.focusedA=closeA;results.focusedB=closeB;results.reset=reset;results.requests=requests;
 console.log('PASS focused LOD: reduced-only initial view, deferred full load, one focused instance upgraded, focus transfer and zoom-out, same canvas/anchors/facing, no legacy STL');
 // Real capital-hull pair: original SCS identities, different facings, one
 // source lease, and independent removal without affecting the White Stars.
 await page.locator('#toggle-octurion').click();
 await page.waitForFunction(()=>window.audit?.length===7&&window.audit.filter(x=>x.id.startsWith('octurion')).every(x=>x.unitInstanced),null,{timeout:90000});
 const capitals=await get(),pair=capitals.audit.filter(x=>x.id.startsWith('octurion'));
 assert.equal(pair.length,2);assert.notEqual(pair[0].yaw,pair[1].yaw);assert.notEqual(pair[0].x,pair[1].x);
 for(const row of pair){assert.equal(row.unitInstanceId,row.id);assert.ok(row.unitBatchCounts.every(n=>n===2));assert.equal(row.renderedUrl,TACTICAL_VARIANTS['/models/ships/centauri-octurion-textured.glb.gz'].url);}
 assert.deepEqual(await page.evaluate(()=>window.modelCacheStats()),baseCache,'Identical capital ship must reuse the existing source');
 results.capitalPair=capitals;await page.screenshot({path:dir+'/capital-pair.png',timeout:120000});
 await page.locator('#toggle-octurion').click();
 await page.waitForFunction(()=>window.audit?.length===6&&!window.audit.find(x=>x.id==='octurion')?.unitInstanced);
 assert.deepEqual(await page.evaluate(()=>window.modelCacheStats()),baseCache);
 console.log('PASS capital hull pooling, independent identities, detail promotion and restoration');
 await page.locator('#remove-amar').click();await page.waitForFunction(()=>window.audit?.length===5&&window.modelCacheStats().entries===4);
 await page.locator('#close-map').click();await page.waitForFunction(()=>window.modelCacheStats().entries===0);
 console.log('PASS decoded cache: one extra focused source, exact return to base count, unit removal and map unmount release every source');
 results.cacheReleased=true;
 await page.close();
 const failed=await browser.newPage({viewport:{width:1280,height:900}});
 await failed.route('**'+white,route=>route.abort());
 await failed.goto('http://127.0.0.1:5173/tests/fixtures/tactical-lod.html');
 await failed.waitForFunction(()=>window.audit?.length===6,null,{timeout:120000});
 await failed.getByRole('button',{name:'Find White Star A',exact:true}).click();
 const failure=failed.waitForEvent('requestfailed',r=>new URL(r.url()).pathname===white);
 for(let i=0;i<6;i++)await failed.getByRole('button',{name:'+ Zoom In',exact:true}).click();
 await failure;assert.equal(await failed.evaluate(()=>window.audit.find(x=>x.id==='a').detail),'tactical');
 results.failedFullLoadKeepsTactical=true;console.log('PASS unavailable full detail retains reduced instance');
 await failed.close();
 await writeFile(dir+'/results.json',JSON.stringify(results,null,2));
}finally{await browser.close();}
