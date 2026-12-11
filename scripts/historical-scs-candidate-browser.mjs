// Review-only external SCS candidate browser proof. Never installs assets or approves fingerprints.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {hullProfile} from '../shared/hull-registry.mjs';
import {checkBatch2DamageAlignment} from './historical-scs-damage-browser.mjs';

const [archiveRoot,outputRoot,baseUrl='http://127.0.0.1:5173']=process.argv.slice(2);
assert(archiveRoot&&outputRoot,'Usage: node scripts/historical-scs-candidate-browser.mjs <extracted review pack> <new output dir> [local Vite URL]');
const base=new URL(baseUrl);
assert(['localhost','127.0.0.1','[::1]'].includes(base.hostname),'Local game only');
const manifest=JSON.parse(await readFile(new URL('../docs/historical-scs/stage5-verification-manifest.json',import.meta.url),'utf8'));
const external=JSON.parse(await readFile(join(archiveRoot,'reports/stage5-verification-manifest.json'),'utf8'));
assert.equal(external.configurations.length,manifest.configurations.length);
const sha=b=>createHash('sha256').update(b).digest('hex');
const rectFingerprint=boxes=>{
 let h=2166136261;
 const s=boxes.map(b=>b.rect.map(v=>Math.round(v*1000)).join(',')).sort().join('|');
 for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
 return h.toString(16).padStart(8,'0');
};
const dir=resolve(outputRoot);await mkdir(dir);
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results=[];
try{
 for(const expected of manifest.configurations){
  const {id}=expected;
  const h=hullProfile(id);
  const cells=[...h.scs.systems.flatMap(s=>s.damageBoxes),...(h.smallCraftDamageTracks?.ordinaryShuttles?.flat()??[])];
  assert.equal(cells.length,expected.activeCells,id+' registered count');
  assert.equal(rectFingerprint(cells),expected.registeredRectangleFingerprint,id+' registered rectangles');
  const entry=external.configurations.find(c=>c.id===id);
  assert(entry,id+' missing candidate');
  assert.equal(entry.registeredRectangleFingerprint,expected.registeredRectangleFingerprint);
  const root=join(archiveRoot,'artwork',id);
  const live=await readFile(join(root,'draft-live.svg')),staticSvg=await readFile(join(root,'draft-schematic.svg'));
  assert.equal(sha(live),entry.liveSha256,id+' live SHA256');
  assert.equal(sha(staticSvg),entry.staticSha256,id+' static SHA256');
  const staticPath=new URL(h.scsImage,base).pathname;
  const livePath=staticPath.replace(/-v\d+-schematic\.svg$/,'-live.svg');
  assert.notEqual(livePath,staticPath,id+' unexpected static path');
  const page=await browser.newPage({viewport:{width:1400,height:1100},deviceScaleFactor:2});
  const served={live:0,static:0};
  try{
   await page.route(url=>url.origin===base.origin&&(url.pathname===livePath||url.pathname===staticPath),async route=>{
    const isLive=new URL(route.request().url()).pathname===livePath;
    served[isLive?'live':'static']++;
    await route.fulfill({status:200,contentType:'image/svg+xml',headers:{'cache-control':'no-store'},body:isLive?live:staticSvg});
   });
   await page.goto(new URL('/tests/fixtures/stage2-acceptance.html?ship='+encodeURIComponent(id),base).href);
   const art=page.locator('svg.live-scs-page g.scs-font-artwork').first();
   await art.waitFor({state:'attached',timeout:30000});
   assert(served.live>0,id+' actual game did not request candidate live art');
   const fonts=await art.evaluate(async g=>{
    const norm=s=>s?.split(',')[0]?.trim().replace(/^["']|["']$/g,'');
    const out=[];
    for(const family of ['City','Badloc ICG','OCR-A BT','Engravers Gothic BT','Omni Black']){
     const nodes=[...g.querySelectorAll('text')].filter(t=>norm(t.getAttribute('font-family'))===family&&t.textContent.trim()&&t.getAttribute('fill')!=='none');
     const requests=[...new Set(nodes.map(t=>(t.getAttribute('font-style')??'normal')+' '+(t.getAttribute('font-weight')??'400')+' 12px "'+family+'"'))];
     const loads=await Promise.all(requests.map(async q=>(await document.fonts.load(q)).some(f=>f.status==='loaded'&&norm(f.family)===family)));
     if(nodes[0])nodes[0].setAttribute('data-stage5-probe',String(out.length));
     out.push({family,count:nodes.length,loaded:loads.length>0&&loads.every(Boolean)});
    }
    await document.fonts.ready;return out;
   });
   const cdp=await page.context().newCDPSession(page);
   try{
    await cdp.send('DOM.enable');await cdp.send('CSS.enable');
    const {root:dom}=await cdp.send('DOM.getDocument');
    for(const [i,f] of fonts.entries()){
     assert(f.count>0&&f.loaded,id+' font unavailable '+f.family);
     const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:dom.nodeId,selector:'[data-stage5-probe="'+i+'"]'});
     const {fonts:platform}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
     assert(platform.length>0&&platform.every(p=>p.isCustomFont&&p.glyphCount>0),id+' noncustom glyphs '+f.family);
     f.platform=platform;
    }
   }finally{await cdp.detach();}
   await page.locator('svg.live-scs-page').first().screenshot({path:join(dir,id+'-candidate.png')});
   const damage=await checkBatch2DamageAlignment(page,id,dir,{candidate:true});
   assert.equal(damage.aligned,damage.total);
   results.push({id,status:'game-browser-check-passed-not-approved',served,liveSha256:sha(live),staticSha256:sha(staticSvg),fonts,damage});
   console.log('PASS '+id);
  }catch(error){results.push({id,status:'failed',message:String(error)});console.error('FAIL '+id+' '+error);}
  finally{await page.close();await writeFile(join(dir,'results.json'),JSON.stringify(results,null,2));}
 }
}finally{await browser.close();}
assert(results.length===manifest.configurations.length&&results.every(r=>r.status==='game-browser-check-passed-not-approved'),'Candidate proof incomplete; inspect results.json. No assets approved.');
