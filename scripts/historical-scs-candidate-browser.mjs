// Actual game, reviewed candidate files only. No source receipt or runtime file is written.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {hullProfile} from '../shared/hull-registry.mjs';
import {checkBatch2DamageAlignment} from './historical-scs-damage-browser.mjs';

const [archiveRoot,outputRoot,baseUrl='http://127.0.0.1:5173',outlineRoot]=process.argv.slice(2);
assert(archiveRoot&&outputRoot,'Usage: historical-scs-candidate-browser.mjs <review pack> <new output dir> [local Vite URL] [bundled-outline-dir]');
const base=new URL(baseUrl);
assert(['localhost','127.0.0.1','[::1]'].includes(base.hostname),'Local game only');
const manifest=JSON.parse(await readFile(new URL('../docs/historical-scs/stage5-verification-manifest.json',import.meta.url),'utf8'));
const external=JSON.parse(await readFile(join(archiveRoot,'reports/stage5-verification-manifest.json'),'utf8'));
assert.equal(external.configurations.length,manifest.configurations.length);
const sha=b=>createHash('sha256').update(b).digest('hex');
const fingerprint=boxes=>{
 let h=2166136261;
 for(const c of boxes.map(b=>b.rect.map(v=>Math.round(v*1000)).join(',')).sort().join('|'))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
 return h.toString(16).padStart(8,'0');
};
const dir=resolve(outputRoot);await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results=[];
// A pilot is explicitly diagnostic, never a complete candidate certification.
const pilotIds=(process.env.SCS_PILOT_IDS??'').split(',').map(s=>s.trim()).filter(Boolean);
assert(pilotIds.every(id=>manifest.configurations.some(c=>c.id===id)),'Unknown pilot ID');
const configurations=pilotIds.length?manifest.configurations.filter(c=>pilotIds.includes(c.id)):manifest.configurations;
let previousFailure='',consecutiveFailures=0,blocked=false;
async function proof(id,entry,h,live,staticSvg,fallback){
 const staticPath=new URL(h.scsImage,base).pathname,livePath=staticPath.replace(/-v\d+-schematic\.svg$/,'-live.svg');
 assert.notEqual(livePath,staticPath,id+' unexpected static path');
 const page=await browser.newPage({viewport:{width:1400,height:1100},deviceScaleFactor:2});
 const served={live:0,static:0},warnings=[],pageErrors=[];
 let stage='route setup';
 page.setDefaultTimeout(10000);
 page.on('pageerror',e=>pageErrors.push(String(e)));
 page.on('console',m=>{if(/OTS parsing|Failed to decode downloaded font/i.test(m.text()))warnings.push(m.text());});
 try{
  await page.route(url=>url.origin===base.origin&&(url.pathname===livePath||url.pathname===staticPath),async route=>{
   const isLive=new URL(route.request().url()).pathname===livePath;
   served[isLive?'live':'static']++;
   if(entry.runtimePromoted&&!(fallback&&isLive)){
    const response=await route.fetch({timeout:30000});
    const bytes=await response.body();
    assert.equal(response.status(),200,id+' registered artwork HTTP status');
    assert.equal(sha(bytes),sha(isLive?live:staticSvg),id+' actual runtime artwork differs from reviewed bytes');
    await route.fulfill({response,body:bytes});
   }else{
    await route.fulfill({status:fallback&&isLive?404:200,contentType:'image/svg+xml',headers:{'cache-control':'no-store'},body:isLive?live:staticSvg});
   }
  });
  stage='fixture navigation';
  await page.goto(new URL('/tests/fixtures/stage2-acceptance.html?ship='+encodeURIComponent(id),base).href);
  const sheet=page.locator('svg.live-scs-page').first();
  let fonts=[];
  if(fallback){
   stage='static fallback attachment';
   const image=sheet.locator('image[href="'+staticPath+'"]').first();
   await image.waitFor({state:'attached',timeout:10000});
   stage='static fallback decode';
   // Resource Timing is not a reliable readiness signal for routed SVG image
   // requests. Decode the exact attached URL, and prove the actual rendered
   // fallback using the unchanged pixel/overlay checks below.
   const decoded=await image.evaluate(async(el)=>{
    const probe=new Image();
    probe.src=el.getAttribute('href');
    await Promise.race([probe.decode(),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Static SVG decode timeout')),8000))]);
    return {width:probe.naturalWidth,height:probe.naturalHeight};
   });
   assert(decoded.width>0&&decoded.height>0,id+' empty decoded static art');
   assert(served.static>0,id+' did not request candidate static art');
   assert.equal(await sheet.locator('g.scs-font-artwork').count(),0,id+' fallback not active');
  }else{
   stage='live artwork attachment';
   const art=sheet.locator('g.scs-font-artwork').first();
   await art.waitFor({state:'attached',timeout:30000});
   assert(served.live>0,id+' did not request candidate live art');
   stage='live font loading';
   fonts=await art.evaluate(async(g,required)=>{
    const norm=s=>s?.split(',')[0]?.trim().replace(/^["']|["']$/g,'');
    const out=[];
    for(const {family,samples} of required){
     const nodes=[...g.querySelectorAll('text')].filter(t=>norm(t.getAttribute('font-family'))===family&&t.textContent.trim()&&t.getAttribute('fill')!=='none');
     const requests=[...new Set(nodes.map(t=>(t.getAttribute('font-style')??'normal')+' '+(t.getAttribute('font-weight')??(family==='City'?'500':'400'))+' 12px "'+family+'"'))];
     const loads=await Promise.all(requests.map(async q=>(await document.fonts.load(q)).some(f=>f.status==='loaded'&&norm(f.family)===family)));
     const candidates=nodes.filter(t=>samples.some(s=>t.textContent.includes(s))&&t.getBBox().width>0);
     const probe=candidates.find(t=>t.parentNode===g)??candidates.find(t=>t.closest('g[clip-path*="stage5-base"]'))??candidates[0]??nodes[0];
     if(probe)probe.setAttribute('data-stage5-probe',String(out.length));
     const joined=nodes.map(t=>t.textContent).join('');
     out.push({family,count:nodes.length,loaded:loads.length>0&&loads.every(Boolean),missingSamples:samples.filter(s=>!joined.includes(s)),computed:probe?norm(getComputedStyle(probe).fontFamily):null});
    }
    await document.fonts.ready;return out;
   },entry.requiredFonts);
   stage='live platform font verification';
   const cdp=await page.context().newCDPSession(page);
   try{
    await cdp.send('DOM.enable');await cdp.send('CSS.enable');
    const {root:dom}=await cdp.send('DOM.getDocument');
    for(const [i,f] of fonts.entries()){
     assert(f.count>0&&f.loaded,id+' font unavailable '+f.family);
     assert.deepEqual(f.missingSamples,[],id+' source samples '+f.family);
     assert.equal(f.computed,f.family);
     const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:dom.nodeId,selector:'[data-stage5-probe="'+i+'"]'});
     const {fonts:platform}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
     assert(platform.length>0&&platform.every(p=>p.isCustomFont&&p.glyphCount>0),id+' noncustom glyphs '+f.family+' '+JSON.stringify(platform));
     f.platform=platform;
    }
   }finally{await cdp.detach();}
  }
  stage='browser errors';
  assert.deepEqual(warnings,[]);
  assert.deepEqual(pageErrors,[]);
  stage='candidate screenshot';
  await sheet.screenshot({path:join(dir,id+(fallback?'-static':'-live')+'-candidate.png'),timeout:60000,animations:'disabled'});
  stage='rendered damage alignment';
  const damage=await checkBatch2DamageAlignment(page,id,dir,{candidate:true,fallback});
  assert.equal(damage.aligned,damage.total);
  let cleanup=null;
  if(entry.stage6Cleanup){
   stage='stage6 retired-artwork pixel verification';
   const checks=entry.stage6Cleanup.pixelChecks;
   const png=await readFile(join(dir,id+(fallback?'-static':'')+'-damage-alignment.png'));
   cleanup=await page.evaluate(async({data,checks})=>{
    const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
    if(image.width!==1224||image.height!==1584)throw Error('Unexpected Stage 6 proof scale');
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0);
    const rgba=context.getImageData(0,0,canvas.width,canvas.height).data;
    return checks.map(({label,rect,rgb})=>{
     const [x,y,X,Y]=rect.map(v=>Math.round(v*2));let deviant=0,maxDifference=0;
     for(let py=y;py<Y;py++)for(let px=x;px<X;px++){
      const i=(py*canvas.width+px)*4;
      const d=Math.max(...rgb.map((v,c)=>Math.abs(rgba[i+c]-v)));
      if(d>12)deviant++;maxDifference=Math.max(maxDifference,d);
     }
     return {label,rect,pixels:(X-x)*(Y-y),deviant,maxDifference};
    });
   },{data:png.toString('base64'),checks});
   console.log('STAGE6 CLEANUP '+id+' '+(fallback?'static':'live')+' '+JSON.stringify(cleanup));
   assert(cleanup.every(r=>r.deviant===0),id+' residual retired artwork: '+JSON.stringify(cleanup));
  }
  let restoredArmour=null;
  if(entry.stage7Restore){
   stage='stage7 restored active armour verification';
   const png=await readFile(join(dir,id+(fallback?'-static':'')+'-damage-alignment.png'));
   restoredArmour=await page.evaluate(async({data,checks})=>{
    const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    if(canvas.width!==1224||canvas.height!==1584)throw Error('Unexpected Stage 7 proof scale');
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    return checks.map(({label,rect,mode,minimum})=>{
     const [x,y,X,Y]=rect.map(v=>Math.round(v*2));let count=0;
     for(let py=y;py<Y;py++)for(let px=x;px<X;px++){
      const i=(py*canvas.width+px)*4,rgb=[pixels[i],pixels[i+1],pixels[i+2]];
      if(mode==='dark'?Math.max(...rgb)<100:Math.min(...rgb)>245)count++;
     }
     return {label,mode,count,minimum};
    });
   },{data:png.toString('base64'),checks:entry.stage7Restore.pixelChecks});
   console.log('STAGE7 ARMOUR '+id+' '+(fallback?'static':'live')+' '+JSON.stringify(restoredArmour));
   assert(restoredArmour.every(r=>r.count>=r.minimum),id+' restored armour outline/fill failed '+JSON.stringify(restoredArmour));
  }
  return {served,fonts,damage,runtimePromoted:entry.runtimePromoted===true,...(cleanup?{cleanup}:{}),...(restoredArmour?{restoredArmour}:{})};
 }catch(error){
  const diagnostics={id,mode:fallback?'static':'live',stage,served,warnings,pageErrors,error:String(error),stack:error.stack};
  await page.screenshot({path:join(dir,id+'-'+diagnostics.mode+'-failure.png'),timeout:3000}).catch(()=>{});
  await writeFile(join(dir,id+'-'+diagnostics.mode+'-failure.json'),JSON.stringify(diagnostics,null,2));
  const failure=new Error(diagnostics.mode+' / '+stage+': '+error,{cause:error});
  failure.failureKey=diagnostics.mode+' / '+stage+' / '+(error.name==='TimeoutError'||/timeout/i.test(String(error))?'timeout':error.name);
  throw failure;
 }finally{await page.close();}
}
async function compareOutlines(id,source,actual){
 const page=await browser.newPage({viewport:{width:1224,height:1584},deviceScaleFactor:1});
 try{
  const result=await page.evaluate(async({source,actual})=>{
   const image=async b=>{let i=new Image();i.src='data:image/svg+xml;base64,'+b;await i.decode();return i;};
   const [a,b]=await Promise.all([image(source),image(actual)]);
   const render=i=>{let c=document.createElement('canvas');c.width=1224;c.height=1584;let x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,1224,1584);return {data:x.getImageData(0,0,1224,1584).data,url:c.toDataURL('image/png')};};
   const x=render(a),y=render(b);let changed=0,total=0,minX=1224,minY=1584,maxX=0,maxY=0;
   for(let p=0;p<x.data.length;p+=4){let d=Math.max(...[0,1,2].map(k=>Math.abs(x.data[p+k]-y.data[p+k])));total+=d;if(d>10){changed++;let i=p/4,X=i%1224,Y=Math.floor(i/1224);minX=Math.min(minX,X);minY=Math.min(minY,Y);maxX=Math.max(maxX,X);maxY=Math.max(maxY,Y);}}
   return {pixels:1224*1584,changedPixelsOver10:changed,meanMaxChannelDifference:total/(1224*1584),bounds:changed?[minX,minY,maxX,maxY]:null,png:y.url.split(',')[1]};
  },{source:source.toString('base64'),actual:actual.toString('base64')});
  await writeFile(join(dir,id+'-bundled-font-static.png'),Buffer.from(result.png,'base64'));delete result.png;return result;
 }finally{await page.close();}
}
try{
 for(const expected of configurations){
  const {id}=expected;let report={id,status:'failed'};
  if(blocked){results.push({id,status:'not-tested',reason:'Repeated shared failure: '+previousFailure});await writeFile(join(dir,'results.json'),JSON.stringify(results,null,2));continue;}
  try{
   const h=hullProfile(id),cells=[...h.scs.systems.flatMap(s=>s.damageBoxes),...(h.smallCraftDamageTracks?.ordinaryShuttles?.flat()??[])];
   assert.equal(cells.length,expected.activeCells,id+' registered count');
   assert.equal(fingerprint(cells),expected.registeredRectangleFingerprint,id+' registered rectangles');
   const entry=external.configurations.find(c=>c.id===id);assert(entry,id+' missing candidate');
   assert.equal(entry.registeredRectangleFingerprint,expected.registeredRectangleFingerprint);
   assert.equal(entry.sourceSha256,h.source.sha256);
   const root=join(archiveRoot,'artwork',id),live=await readFile(join(root,'draft-live.svg')),staticSvg=await readFile(join(root,'draft-schematic.svg'));
   assert.equal(sha(live),entry.liveSha256,id+' live SHA256');assert.equal(sha(staticSvg),entry.staticSha256,id+' static SHA256');
   assert(!/<text\b/.test(staticSvg.toString('utf8')),id+' static contains editable text');
   if(entry.runtimePromoted){
    assert.equal(sha(await readFile(resolve('public'+h.scsImage))),entry.staticSha256,id+' registered static fingerprint');
    assert.equal(sha(await readFile(resolve('public'+h.scsImage.replace(/-v\\d+-schematic\\.svg$/,'-live.svg')))),entry.liveSha256,id+' registered live fingerprint');
   }
   report.liveSha256=sha(live);report.staticSha256=sha(staticSvg);
   report.live=await proof(id,entry,h,live,staticSvg,false);
   console.log('PASS LIVE '+id+' '+report.live.damage.aligned+'/'+report.live.damage.total);
   report.static=await proof(id,entry,h,live,staticSvg,true);
   console.log('PASS STATIC '+id+' '+report.static.damage.aligned+'/'+report.static.damage.total);
   if(outlineRoot){const actual=await readFile(join(outlineRoot,id+'-bundled.svg'));report.bundledOutlineComparison=await compareOutlines(id,staticSvg,actual);}
   report.status=pilotIds.length?'pilot-passed-not-approved':'game-browser-check-passed-not-approved';
   previousFailure='';consecutiveFailures=0;
   console.log('PASS '+id+' live '+report.live.damage.aligned+' static '+report.static.damage.aligned+' fonts '+report.live.fonts.length+' '+JSON.stringify(report.bundledOutlineComparison??{}));
  }catch(error){report.message=String(error);report.stack=error.stack;console.error('FAIL '+id+' '+error);
   const key=error.failureKey;
   consecutiveFailures=key&&key===previousFailure?consecutiveFailures+1:1;previousFailure=key??'';
   if(key&&key.endsWith('/ timeout')&&consecutiveFailures>=3){blocked=true;console.error('STOP: three consecutive '+key+' failures; remaining configurations not tested');}
  }
  results.push(report);await writeFile(join(dir,'results.json'),JSON.stringify(results,null,2));
 }
}finally{await browser.close();}
assert(results.length===configurations.length&&results.every(r=>r.status===(pilotIds.length?'pilot-passed-not-approved':'game-browser-check-passed-not-approved')),'Candidate proof incomplete; inspect results.json. No assets approved.');
if(pilotIds.length)console.log('PILOT ONLY: '+results.length+' configurations; full candidate proof not performed. No assets approved.');
