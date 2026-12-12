import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {SHADOW_MEDIUM_FIGHTER_SOURCE} from '../shared/shadow-medium-fighter-source.mjs';
const schematic=SHADOW_MEDIUM_FIGHTER_SOURCE.scsImage,live=schematic.replace(/-v\d+-schematic\.svg$/,'-live.svg');
const engine=process.argv.includes('--webkit')?'webkit':'chrome',out='browser-screens/shadow-fighter-artwork';
const browser=await (engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chrome'?{channel:'chrome'}:{})});
try{
 const model=await readFile('public/models/fighters/shadow-fighter.glb.gz');
 assert.equal(createHash('sha256').update(model).digest('hex'),'ad8485723d715b89424c1f5628d543da158bcd3a30d2e23afa976bb1e2a2a315');
 const page=await browser.newPage({viewport:{width:1200,height:1250},deviceScaleFactor:2}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/OTS parsing|Failed to decode downloaded font/i.test(m.text()))errors.push(m.text())});
 const artworkResponse=page.waitForResponse(r=>new URL(r.url()).pathname===live,{timeout:60000});
 await page.goto('http://127.0.0.1:5173/tests/fixtures/shadow-fighter-artwork.html');
 const response=await artworkResponse;assert.ok(response.ok(),'Live artwork HTTP '+response.status());assert.match(await response.text(),/<svg\b/,'Live artwork must be SVG, not an HTML fallback');
 const sheet=page.locator('svg.live-scs-page'),art=sheet.locator('g.scs-font-artwork');
 await art.waitFor({state:'attached',timeout:60000});
 const report=await art.evaluate(async g=>{
  await document.fonts.ready;
  const original=new DOMParser().parseFromString(await(await fetch('/fighter-imports/shadow-medium-fighter-v2-2e-sf/source-artwork.svg')).text(),'image/svg+xml');
  const glyphs=t=>[...t.querySelectorAll('text')].flatMap(e=>[...e.children].flatMap(s=>{const xs=s.getAttribute('x').split(/\s+/),ys=s.getAttribute('y').split(/\s+/);return Array.from(s.textContent,(c,i)=>[e.getAttribute('font-family'),e.getAttribute('font-size'),e.getAttribute('transform'),e.getAttribute('fill'),c,xs[i],ys.length===1?ys[0]:ys[i]]);}));
  const actual=glyphs(g),expected=glyphs(original),fonts=[];
  for(const family of ['City','Engravers Gothic BT','Badloc ICG']){
   const nodes=[...g.querySelectorAll('text')].filter(t=>t.getAttribute('font-family')===family),first=nodes.find(t=>t.textContent.trim());
   const loaded=(await document.fonts.load((family==='City'?'500':'400')+' 12px "'+family+'"')).some(f=>f.status==='loaded');
   first.setAttribute('data-font-probe',String(fonts.length));fonts.push({family,count:nodes.length,loaded,bbox:first.getBBox().width,computed:getComputedStyle(first).fontFamily});
  }
  return {positions:actual.length,positionsEqual:JSON.stringify(actual)===JSON.stringify(expected),fonts,visibleBlank:[...g.querySelectorAll('tspan[data-scs-spacing]')].some(s=>getComputedStyle(s).fill!=='none'||getComputedStyle(s).stroke!=='none')};
 });
 assert.equal(report.positions,1845);assert.equal(report.positionsEqual,true);assert.equal(report.visibleBlank,false);
 for(const f of report.fonts){assert.ok(f.loaded&&f.bbox>0,JSON.stringify(f));assert.equal(f.computed.replace(/^["']|["']$/g,''),f.family);}
 assert.deepEqual(report.fonts.map(f=>f.count),[166,4,1]);
 if(engine==='chrome'){
  const cdp=await page.context().newCDPSession(page);try{await cdp.send('DOM.enable');await cdp.send('CSS.enable');const {root}=await cdp.send('DOM.getDocument');for(let i=0;i<report.fonts.length;i++){const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'[data-font-probe="'+i+'"]'});const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});assert.ok(fonts.length&&fonts.every(f=>f.isCustomFont&&f.glyphCount>0),JSON.stringify(fonts));}}finally{await cdp.detach();}
 }
 await sheet.screenshot({path:out+'/'+engine+'-live.png'});
 await page.locator('#damage-all').click();
 const actual=await sheet.locator('g[data-shadow-fighter-markers] rect[data-marked="true"]').evaluateAll(rs=>rs.map(r=>{const x=+r.getAttribute('x'),y=+r.getAttribute('y');return [x,y,x+ +r.getAttribute('width'),y+ +r.getAttribute('height')]}));
 const expected=await page.evaluate(()=>window.expectedRects),key=a=>a.map(r=>r.map(n=>n.toFixed(2)).join(',')).sort();
 assert.equal(actual.length,912);assert.deepEqual(key(actual),key(expected));
 for(const [kind,n] of [['structure',576],['diffuser',288],['destroyed',48]])assert.equal(await sheet.locator('rect[data-kind="'+kind+'"][data-marked="true"]').count(),n);
 await sheet.screenshot({path:out+'/'+engine+'-damage.png'});
 await page.goto('http://127.0.0.1:5173'+schematic);await page.locator('svg').screenshot({path:out+'/'+engine+'-static.png'});
 assert.deepEqual(errors,[]);console.log('PASS '+engine+' '+JSON.stringify(report));
}finally{await browser.close();}
