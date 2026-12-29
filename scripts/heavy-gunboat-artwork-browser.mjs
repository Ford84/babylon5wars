// Focused, unregistered candidate artwork review. Requires Playwright Chromium.
import {createRequire} from 'node:module';
import {createServer} from 'vite';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const id='belt-alliance-heavy-gunboat-v2-2e-sf2';
const dir=resolve('ship-imports-pending',id),out=resolve(process.argv[2]||'browser-screens/heavy-gunboat');
const live=await readFile(resolve(dir,id+'-live.svg'));
const schematic=await readFile(resolve(dir,id+'-v1-schematic.svg'));
const typography=JSON.parse(await readFile(resolve('docs/historical-scs/typography',id+'.json'),'utf8'));
await mkdir(out,{recursive:true});
const external=process.env.B5W_BROWSER_BASE_URL;
const server=external?null:await createServer({server:{host:'127.0.0.1',port:0,strictPort:false}});
let browser;
try{
 if(server)await server.listen();
 const base=external||'http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1500,height:1200},deviceScaleFactor:2});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(/OTS parsing|Failed to decode downloaded font/.test(m.text()))errors.push(m.text());});
 let fallback=false;
 await page.route('**/images/'+id+'-*.svg',r=>fallback&&r.request().url().endsWith('-live.svg')?r.fulfill({status:404,body:'Unavailable'}):r.fulfill({contentType:'image/svg+xml',body:r.request().url().endsWith('-live.svg')?live:schematic}));
 await page.goto(base+'/tests/fixtures/heavy-gunboat-artwork.html');
 const sheet=page.locator('svg.live-scs-page').first(),art=sheet.locator('g.scs-font-artwork');
 await art.waitFor({timeout:30000});
 const fonts=await art.evaluate(async g=>{
  const out=[];
  for(const name of ['City','Badloc ICG','Engravers Gothic BT','Omni Black','OCR-A BT','City Medium Italic']){
   const ts=[...g.querySelectorAll('text')].filter(t=>t.getAttribute('font-family')===name&&t.textContent.trim());
   const sample=ts[0];if(!sample)throw Error('Missing '+name);
   const style=name==='City Medium Italic'?'italic':'normal',weight=name==='City'?'500':'400';
   const loaded=await document.fonts.load(style+' '+weight+' 12px "'+name+'"');
   sample.setAttribute('data-probe',name);
   out.push({name,count:ts.length,loaded:loaded.some(f=>f.status==='loaded'),bbox:sample.getBBox().width});
  }return out;
 });
 for(const {family,samples} of typography.requiredFonts){
  const texts=await art.locator('text').evaluateAll((nodes,family)=>nodes.filter(n=>n.getAttribute('font-family')===family).map(n=>n.textContent),family);
  for(const sample of samples)assert.ok(texts.some(t=>t.includes(sample)),family+': missing '+sample);
 }
 const cdp=await page.context().newCDPSession(page);await cdp.send('DOM.enable');await cdp.send('CSS.enable');
 const {root}=await cdp.send('DOM.getDocument');
 for(const f of fonts){
  const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'[data-probe="'+f.name+'"]'});
  const {fonts:platform}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});f.platform=platform;
  assert.ok(f.loaded&&f.bbox>0&&platform.length&&platform.every(x=>x.isCustomFont&&x.glyphCount>0),JSON.stringify(f));
 }
 await cdp.detach();
 await page.locator('#mark-all').click();
 await page.waitForFunction(()=>document.querySelectorAll('svg.live-scs-page rect[fill="#df1538"]').length>=295);
 const review=await page.evaluate(()=>{
  const svg=document.querySelector('svg.live-scs-page'),rects=[...svg.querySelectorAll('rect[fill="#df1538"]')].map(r=>[+r.getAttribute('x'),+r.getAttribute('y'),+r.getAttribute('width'),+r.getAttribute('height')]);
  const e=window.expectedReview,expected=[...e.systems,...e.shuttles].map(([x,y,X,Y])=>[x,y,X-x,Y-y]);
  const near=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<.001);
  return {expected:expected.length,observed:rects.length,missing:expected.filter(e=>!rects.some(r=>near(e,r))).slice(0,10),
   ammo:[...svg.querySelectorAll('[data-blast-ammunition]')].map(g=>({id:g.getAttribute('data-blast-ammunition'),rect:['x','y','width','height'].map(k=>+g.querySelector('rect').getAttribute(k))})),expectedAmmo:e.ammo};
 });
 assert.equal(review.observed,295);assert.deepEqual(review.missing,[]);assert.equal(review.ammo.length,4);
 for(const a of review.ammo){const e=review.expectedAmmo.find(x=>x.id===a.id).rect;assert.ok(a.rect.every((v,i)=>Math.abs(v-[e[0],e[1],e[2]-e[0],e[3]-e[1]][i])<.001));}
 async function proof(name){
  await page.evaluate(()=>{
   const art=document.querySelector('svg.live-scs-page g.scs-font-artwork');if(!art)throw Error('Missing live art');
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.id='proof';svg.setAttribute('viewBox','0 0 612 792');svg.setAttribute('width','612');svg.setAttribute('height','792');
   svg.style.cssText='display:block;background:white;width:612px;height:792px';svg.append(art.parentNode.cloneNode(true));
   document.body.replaceChildren(svg);document.body.style.cssText='margin:0;padding:0;background:white';
  });
  await page.locator('#proof').screenshot({path:resolve(out,name)});
 }
 await proof('damage.png');
 // Reopen the unmarked live sheet for a complete, unclipped source-scale proof.
 await page.reload();await art.waitFor({timeout:30000});await page.evaluate(()=>document.fonts.ready);
 await proof('live.png');
 fallback=true;
 await page.reload();
 await sheet.locator('image').waitFor({timeout:30000});
 const fallbackLoaded=await page.evaluate(async url=>{const image=new Image();image.src=url;await image.decode();return image.naturalWidth>0;},'/images/'+id+'-v1-schematic.svg');
 assert.equal(fallbackLoaded,true);
 await page.locator('#mark-all').click();
 await page.waitForFunction(()=>document.querySelectorAll('svg.live-scs-page rect[fill="#df1538"]').length===295);
 assert.deepEqual(errors,[]);
 await writeFile(resolve(out,'results.json'),JSON.stringify({fonts,review,fallbackLoaded,errors},null,2)+'\n');
 console.log('Heavy Gunboat artwork: 6 faces, 295 damage marks and 4 ammunition tracks verified');
}finally{await browser?.close();await server?.close();}
