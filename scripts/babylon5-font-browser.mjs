import {chromium} from 'playwright';
import assert from 'node:assert/strict';
// Standalone typography check against the real application, not a ship SCS.
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();
 const warnings=[];
 page.on('console',m=>{if(/OTS parsing|Failed to decode downloaded font/i.test(m.text()))warnings.push(m.text());});
 await page.goto('http://127.0.0.1:5173/');
 const heading=page.locator('h1').first();
 await heading.waitFor({state:'visible'});
 const report=await heading.evaluate(async el=>{
  let error=null;
  try{await document.fonts.load('400 26px Babylon5',el.textContent);}catch(e){error=String(e);}
  await document.fonts.ready;
  return {error,computed:getComputedStyle(el).fontFamily,faces:[...document.fonts].map(f=>({family:f.family,status:f.status}))};
 });
 console.log('BABYLON5 FONT REPORT '+JSON.stringify({report,warnings}));
 assert.equal(report.error,null);
 assert.match(report.computed,/^Babylon5(?:,|$)/);
 assert.ok(report.faces.some(f=>f.family==='Babylon5'&&f.status==='loaded'));
 const cdp=await page.context().newCDPSession(page);
 try{
  await cdp.send('DOM.enable');await cdp.send('CSS.enable');
  const {root}=await cdp.send('DOM.getDocument');
  const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'h1'});
  const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
  assert.ok(fonts.length>0&&fonts.every(f=>f.isCustomFont&&f.postScriptName==='Babylon5'&&f.glyphCount>0),JSON.stringify(fonts));
  console.log('PASS actual Babylon5 heading font '+JSON.stringify(fonts));
 }finally{await cdp.detach();}
}finally{await browser.close();}
