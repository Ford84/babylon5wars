import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const dir='browser-screens/balciron-fonts';
await mkdir(dir,{recursive:true});
const results=[];
try{
 const page=await browser.newPage({viewport:{width:1400,height:1100},deviceScaleFactor:2});
 const fonts=['Badloc ICG','OCR-A BT','Engravers Gothic BT','Omni Black'];
 const warnings=[];
 page.on('console',m=>{if(/OTS parsing|Failed to decode downloaded font/i.test(m.text()))warnings.push(m.text());});
 for(const suffix of ['','-1985','-2005']){
  const id='centauri-balciron-v3-2e-wcr'+suffix;
  await page.goto('http://127.0.0.1:5173/tests/fixtures/stage2-acceptance.html?ship='+id);
  const sheet=page.locator('svg.live-scs-page').first();
  const art=sheet.locator('g.scs-font-artwork');
  await art.waitFor({state:'attached',timeout:30000});
  const report=await art.evaluate(async (g,fonts)=>{
   const out=[];
   for(const family of fonts){
    const nodes=[...g.querySelectorAll('text[data-scs-restored-font]')].filter(t=>t.getAttribute('font-family')===family&&t.getAttribute('fill')!=='none');
    const faces=await document.fonts.load('400 12px "'+family+'"');
    const probe=nodes[0];
    if(probe)probe.setAttribute('data-font-probe',String(out.length));
    out.push({family,count:nodes.length,loaded:faces.some(f=>f.status==='loaded'&&f.family.replace(/^["']|["']$/g,'')===family),computed:probe?getComputedStyle(probe).fontFamily:null,bbox:probe?{width:probe.getBBox().width,height:probe.getBBox().height}:null});
   }
   await document.fonts.ready;
   return out;
  },fonts);
  const cdp=await page.context().newCDPSession(page);
  try{
   await cdp.send('DOM.enable');await cdp.send('CSS.enable');
   const {root}=await cdp.send('DOM.getDocument');
   for(const [i,r] of report.entries()){
    assert.ok(r.count>0&&r.loaded&&r.bbox.width>0&&r.bbox.height>0,JSON.stringify(r));
    assert.equal(r.computed.replace(/^["']|["']$/g,''),r.family);
    const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'[data-font-probe="'+i+'"]'});
    const {fonts:platform}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
    r.platform=platform;
    assert.ok(platform.length>0&&platform.every(f=>f.isCustomFont&&f.glyphCount>0),JSON.stringify(r));
   }
  }finally{await cdp.detach();}
  assert.equal(warnings.length,0,JSON.stringify(warnings));
  await sheet.screenshot({path:dir+'/'+id+'.png'});
  results.push({id,fonts:report});
  console.log('PASS '+id+' '+JSON.stringify(report));
 }
 await writeFile(dir+'/results.json',JSON.stringify(results,null,2));
}finally{await browser.close();}
