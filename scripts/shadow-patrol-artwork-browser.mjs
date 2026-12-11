// Run after rebuilding the disabled source sheets into a temporary public/images path.
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile,copyFile,rm} from 'node:fs/promises';
const engine=process.argv.includes('--webkit')?'webkit':'chrome',id='shadow-patrol-cruiser-v1-2e-wa',pending='ship-imports-pending/shadow-patrol-cruiser-v1-2e-wa',screens='browser-screens/shadow-patrol-artwork';
const review=JSON.parse(await readFile(pending+'/typography-review.json','utf8'));
const paths=[id+'-live.svg',id+'-v1-schematic.svg'];
await mkdir(screens,{recursive:true});
for(const p of paths)await copyFile(pending+'/'+p,'public/images/'+p);
const browser=await (engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chrome'?{channel:'chrome'}:{})});
try{
 const page=await browser.newPage({viewport:{width:1400,height:1100},deviceScaleFactor:2});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/OTS parsing|Failed to decode downloaded font/i.test(m.text()))errors.push(m.text())});
 await page.goto('http://127.0.0.1:5173/tests/fixtures/shadow-patrol-artwork.html');
 const sheet=page.locator('svg.live-scs-page'),art=sheet.locator('g.scs-font-artwork');await art.waitFor({state:'attached',timeout:60000});
 const report=await art.evaluate(async(g,required)=>{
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
  const original=new DOMParser().parseFromString(await (await fetch('/'+ 'ship-imports-pending/shadow-patrol-cruiser-v1-2e-wa'+'/source-artwork.svg')).text(),'image/svg+xml');
  const glyphs=t=>[...t.querySelectorAll('text')].flatMap(e=>[...e.children].flatMap(s=>{const xs=s.getAttribute('x').split(/\s+/),ys=s.getAttribute('y').split(/\s+/);return Array.from(s.textContent,(c,i)=>[e.getAttribute('font-family'),e.getAttribute('font-size'),e.getAttribute('transform'),e.getAttribute('fill'),c,xs[i],ys.length===1?ys[0]:ys[i]]);}));
  const actual=glyphs(g),expected=glyphs(original);
  const blanks=[...g.querySelectorAll('tspan[data-scs-spacing]')];
  return {fonts:out,positions:actual.length,positionsEqual:JSON.stringify(actual)===JSON.stringify(expected),hidden:blanks.length,visibleBlank:blanks.some(s=>getComputedStyle(s).fill!=='none'||getComputedStyle(s).stroke!=='none')};
 },review.requiredFonts);
 assert.equal(report.positions,1482);assert.equal(report.positionsEqual,true);assert.ok(report.hidden>0);assert.equal(report.visibleBlank,false);
 for(const f of report.fonts){assert.ok(f.count>0&&f.loaded&&f.bbox>0,JSON.stringify(f));assert.equal(f.computed,f.family);assert.deepEqual(f.missing,[],f.family);}
 if(engine==='chrome'){
  const cdp=await page.context().newCDPSession(page);
  try{await cdp.send('DOM.enable');await cdp.send('CSS.enable');const {root}=await cdp.send('DOM.getDocument');
   for(const [i,f] of report.fonts.entries()){const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'[data-patrol-font-probe="'+i+'"]'});const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});assert.ok(fonts.length&&fonts.every(p=>p.isCustomFont&&p.glyphCount>0),JSON.stringify(fonts));f.platform=fonts;}
  }finally{await cdp.detach();}
 }
 assert.equal(await sheet.locator('g[data-shadow-tendril]').count(),12);
 await sheet.screenshot({path:screens+'/'+engine+'-live.png'});
 await page.locator('#damage-all').click();
 const geometry=await sheet.evaluate(svg=>{const rects=[...svg.querySelectorAll(':scope > g > rect[fill="#df1538"]')].filter(r=>!r.closest('[data-shadow-tendril]')).map(r=>{const x=Number(r.getAttribute('x')),y=Number(r.getAttribute('y'));return [x,y,x+Number(r.getAttribute('width')),y+Number(r.getAttribute('height'))]});return {actual:rects,expected:window.expectedRects};});
 const sorted=a=>a.map(r=>r.map(n=>n.toFixed(3)).join(',')).sort();
 assert.equal(geometry.actual.length,180);assert.deepEqual(sorted(geometry.actual),sorted(geometry.expected));
 assert.equal(await sheet.locator('[data-shadow-tendril="port_tendril_1"] text').textContent(),'8/10');
 assert.equal(await sheet.locator('[data-shadow-tendril="port_tendril_2"] text').textContent(),'0/18');
 assert.equal(await sheet.locator('[data-shadow-tendril="port_tendril_3"]').getAttribute('data-destroyed'),'true');
 await sheet.screenshot({path:screens+'/'+engine+'-damage.png'});
 // Actual static vector asset rendered as an SVG image, with no live fonts.
 await page.goto('http://127.0.0.1:5173/images/'+paths[1]);
 await page.locator('svg').waitFor({state:'attached'});await page.locator('svg').screenshot({path:screens+'/'+engine+'-static.png'});
 assert.deepEqual(errors,[]);console.log('PASS Patrol '+engine+' '+JSON.stringify(report));
}finally{await browser.close();for(const p of paths)await rm('public/images/'+p,{force:true});}
