// Exercise each exact source sheet through the normal ShipSystems renderer.
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {CAPITAL_ARTWORK} from './restore-shadow-capital-artwork.mjs';
const engine=process.argv.includes('--webkit')?'webkit':'chrome';
for(const [name,config] of Object.entries({...CAPITAL_ARTWORK,'battle-cruiser':{expected:{'City':94,'City Medium Italic':8,'Engravers Gothic BT':53,'Omni Black':32,'OCR-A BT':3,'Badloc ICG':2},positions:2088,boxes:408,title:'Shadow Battle Cruiser'}})){
const native=name==='battle-cruiser',id=native?'shadow-battle-cruiser-v1-2e-wa':'shadow-'+name+'-v2-2e-sf';
const pending='ship-imports-pending/'+id,screens='browser-screens/shadow-capital-artwork/'+id;
const review=JSON.parse(await readFile(screens+'/typography-report.json','utf8'));
const requiredFonts=Object.entries(config.expected).map(([family,count])=>({family,count,samples:native?[]:[{'City':'PRIMARY HITS','City Medium Italic':'Special: Ignores armor. Can','Badloc ICG':config.title,'OCR-A BT':'Speed','Engravers Gothic BT':'5','Omni Black':'PRIMARY'}[family]]}));
const paths=[id+'-live.svg',id+'-v1-schematic.svg'];
await mkdir(screens,{recursive:true});
for(const p of paths)assert.deepEqual(await readFile('public/images/'+p),await readFile(screens+'/'+p),p+' differs from accepted artwork');
const browser=await (engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chrome'?{channel:'chrome'}:{})});
try{
 const page=await browser.newPage({viewport:{width:1400,height:1100},deviceScaleFactor:2});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/OTS parsing|Failed to decode downloaded font/i.test(m.text()))errors.push(m.text())});
 await page.goto('http://127.0.0.1:5173/tests/fixtures/shadow-capital-artwork.html?id='+id);
 const sheet=page.locator('svg.live-scs-page'),art=sheet.locator('g.scs-font-artwork');await art.waitFor({state:'attached',timeout:60000});
 const report=await art.evaluate(async(g,{required,pending,native})=>{
  const norm=s=>s?.split(',')[0]?.trim().replace(/^["']|["']$/g,'');
  const out=[];
  for(const {family,samples} of required){
   const nodes=[...g.querySelectorAll('text')].filter(t=>norm(t.getAttribute('font-family'))===family),text=nodes.map(n=>n.textContent).join(''),first=nodes.find(t=>t.textContent.trim());
   const request=(family==='City Medium Italic'?'italic':'normal')+' '+(family==='City'?'500':'400')+' 12px "'+family+'"';
   const loaded=(await document.fonts.load(request)).some(f=>f.status==='loaded'&&norm(f.family)===family);
   if(first)first.setAttribute('data-patrol-font-probe',String(out.length));
   out.push({family,count:nodes.length,loaded,computed:first?norm(getComputedStyle(first).fontFamily):null,bbox:first?first.getBBox().width:0,missing:samples.filter(s=>!text.includes(s))});
  }
  await document.fonts.ready;
  const original=new DOMParser().parseFromString(await (await fetch('/'+pending+(native?'/normalized-source.svg':'/source-artwork.svg'))).text(),'image/svg+xml');
  if(!native)for(const t of original.querySelectorAll('text')){const map={'City':'City','EngraversGothicBT':'Engravers Gothic BT','OmniBlack':'Omni Black','OCR':'OCR-A BT','BadlocICG':'Badloc ICG'},old=t.getAttribute('font-family'),italic=['Special: Fired at jump point','with a base 24 or less to hit.','Scores no damage on ships.','Special: Ignores armor. Can','be divided into multiple','attacks on different targets.','Non-interceptable.','(Special Structure Rules)'].includes(t.textContent);t.setAttribute('font-family',old==='City'&&italic?'City Medium Italic':map[old]);for(const span of t.children)span.textContent=span.textContent.replaceAll('\ufffd',' ');}
  const glyphs=t=>[...t.querySelectorAll('text')].flatMap(e=>[...e.children].flatMap(s=>{const xs=s.getAttribute('x').split(/\s+/),ys=s.getAttribute('y').split(/\s+/);return Array.from(s.textContent,(c,i)=>[e.getAttribute('font-family'),e.getAttribute('font-size'),e.getAttribute('transform'),e.getAttribute('fill'),c,xs[i],ys.length===1?ys[0]:ys[i]]);}));
  const actual=glyphs(g),expected=glyphs(original);
  const blanks=[...g.querySelectorAll('tspan[data-scs-spacing]')];
  return {fonts:out,positions:actual.length,positionsEqual:JSON.stringify(actual)===JSON.stringify(expected),hidden:blanks.length,visibleBlank:blanks.some(s=>getComputedStyle(s).fill!=='none'||getComputedStyle(s).stroke!=='none')};
 },{required:requiredFonts,pending,native});
 assert.equal(review.sourcePositions,config.positions);assert.equal(report.positions,config.positions);assert.equal(report.positionsEqual,true);assert.ok(report.hidden>0);assert.equal(report.visibleBlank,false);
 for(const f of report.fonts){assert.ok(f.count===config.expected[f.family]&&f.loaded&&f.bbox>0,JSON.stringify(f));assert.equal(f.computed,f.family);assert.deepEqual(f.missing,[],f.family);}
 if(engine==='chrome'){
  const cdp=await page.context().newCDPSession(page);
  try{await cdp.send('DOM.enable');await cdp.send('CSS.enable');const {root}=await cdp.send('DOM.getDocument');
   for(const [i,f] of report.fonts.entries()){const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'[data-patrol-font-probe="'+i+'"]'});const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});assert.ok(fonts.length&&fonts.every(p=>p.isCustomFont&&p.glyphCount>0),JSON.stringify(fonts));f.platform=fonts;}
  }finally{await cdp.detach();}
 }
 assert.equal(await sheet.locator('g[data-shadow-tendril]').count(),native?28:20);
 await sheet.screenshot({path:screens+'/'+engine+'-live.png'});
 await page.locator('#damage-all').click();
 const geometry=await sheet.evaluate(svg=>{const rects=[...svg.querySelectorAll(':scope > g > rect[fill="#df1538"]')].filter(r=>!r.closest('[data-shadow-tendril]')).map(r=>{const x=Number(r.getAttribute('x')),y=Number(r.getAttribute('y'));return [x,y,x+Number(r.getAttribute('width')),y+Number(r.getAttribute('height'))]});return {actual:rects,expected:window.expectedRects};});
 const sorted=a=>a.map(r=>r.map(n=>n.toFixed(3)).join(',')).sort();
 assert.equal(geometry.actual.length,config.boxes);assert.deepEqual(sorted(geometry.actual),sorted(geometry.expected));
 assert.equal(await sheet.locator(native?'[data-shadow-tendril="diffuser_port_aft_tendril_1"] text':'[data-shadow-tendril="port_tendril_1"] text').textContent(),native?'8/30':'8/20');
 assert.equal(await sheet.locator(native?'[data-shadow-tendril="diffuser_port_aft_tendril_2"] text':'[data-shadow-tendril="port_tendril_2"] text').textContent(),'0/18');
 assert.equal(await sheet.locator(native?'[data-shadow-tendril="diffuser_port_aft_tendril_3"]':'[data-shadow-tendril="port_tendril_3"]').getAttribute('data-destroyed'),'true');
 await sheet.screenshot({path:screens+'/'+engine+'-damage.png'});
 // Actual static vector asset rendered as an SVG image, with no live fonts.
 await page.goto('http://127.0.0.1:5173/images/'+paths[1]);
 await page.locator('svg').waitFor({state:'attached'});await page.locator('svg').screenshot({path:screens+'/'+engine+'-static.png'});
 assert.deepEqual(errors,[]);console.log('PASS '+id+' '+engine+' '+JSON.stringify(report));
}finally{await browser.close();}
}
