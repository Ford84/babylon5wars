import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {typographyReview} from './historical-scs-typography.mjs';
import {checkBatch2DamageAlignment} from './historical-scs-damage-browser.mjs';
const ids=process.argv.slice(2);
if(!ids.length)ids.push('centauri-balciron-v3-2e-wcr','centauri-balciron-v3-2e-wcr-1985','centauri-balciron-v3-2e-wcr-2005');
const reviews=ids.map(id=>({id,review:typographyReview(id)}));
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const dir='browser-screens/historical-scs-fonts';
await mkdir(dir,{recursive:true});
const results=[];
try{
 const page=await browser.newPage({viewport:{width:1400,height:1100},deviceScaleFactor:2});
 const warnings=[];
 page.on('console',m=>{if(/OTS parsing|Failed to decode downloaded font/i.test(m.text()))warnings.push(m.text());});
 for(const {id,review} of reviews){
  await page.goto('http://127.0.0.1:5173/tests/fixtures/stage2-acceptance.html?ship='+encodeURIComponent(id));
  const sheet=page.locator('svg.live-scs-page').first(),art=sheet.locator('g.scs-font-artwork');
  await art.waitFor({state:'attached',timeout:30000});
  const report=await art.evaluate(async(g,requiredFonts)=>{
   const norm=s=>s?.split(',')[0]?.trim().replace(/^["']|["']$/g,'');
   const out=[];
   for(const {family,samples} of requiredFonts){
    const nodes=[...g.querySelectorAll('text')].filter(t=>norm(t.getAttribute('font-family'))===family);
    const visible=nodes.filter(t=>t.getAttribute('fill')!=='none'&&t.textContent.trim());
    const requests=[...new Set(visible.map(t=>(t.getAttribute('font-style')??(family==='City Medium Italic'?'italic':'normal'))+' '+(t.getAttribute('font-weight')??(family==='City'?'500':'400'))+' 12px "'+family+'"'))];
    const loads=await Promise.all(requests.map(async q=>(await document.fonts.load(q)).some(f=>f.status==='loaded'&&norm(f.family)===family)));
    const probe=visible[0];
    if(probe)probe.setAttribute('data-font-probe',String(out.length));
    const text=nodes.map(t=>t.textContent).join('');
    out.push({family,count:visible.length,loaded:loads.length>0&&loads.every(Boolean),computed:probe?norm(getComputedStyle(probe).fontFamily):null,bbox:probe?{width:probe.getBBox().width,height:probe.getBBox().height}:null,missingSamples:samples.filter(s=>!text.includes(s))});
   }
   await document.fonts.ready;
   return out;
  },review.requiredFonts);
  const cdp=await page.context().newCDPSession(page);
  try{
   await cdp.send('DOM.enable');await cdp.send('CSS.enable');
   const {root}=await cdp.send('DOM.getDocument');
   for(const [i,r] of report.entries()){
    assert.ok(r.count>0&&r.loaded&&r.bbox?.width>0&&r.bbox?.height>0,JSON.stringify(r));
    assert.equal(r.computed,r.family);
    assert.deepEqual(r.missingSamples,[],id+' '+r.family+' source sample missing');
    const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'[data-font-probe="'+i+'"]'});
    const {fonts:platform}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
    r.platform=platform;
    assert.ok(platform.length>0&&platform.every(f=>f.isCustomFont&&f.glyphCount>0),JSON.stringify(r));
   }
  }finally{await cdp.detach();}
  assert.equal(warnings.length,0,JSON.stringify(warnings));
  await sheet.screenshot({path:dir+'/'+id+'.png',timeout:60000,animations:'disabled'});
  const damageAlignment=await checkBatch2DamageAlignment(page,id,dir);
  results.push({id,fonts:report,...(damageAlignment?{damageAlignment}:{})});
  console.log('PASS '+id+' '+JSON.stringify(report));
  await writeFile(dir+'/results.json',JSON.stringify(results,null,2));
 }
}finally{await browser.close();}
