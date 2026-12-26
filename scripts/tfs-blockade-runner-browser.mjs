import mapping from '../docs/tfs/vector-source/blockade-runner-reconstructed-mapping.mjs';
import productionMapping from '../shared/ships/tirrith/tfs-blockade-runner-mapping.mjs';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const out='browser-screens/tfs-blockade-runner';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1100,height:1420},deviceScaleFactor:1});
 await page.goto('http://127.0.0.1:5173/');
 const response=await page.request.get('http://127.0.0.1:5173/docs/tfs/blockade-runner-draft.svg');
 assert.ok(response.ok(),'SVG request failed');
 const svg=await response.text();
 await page.setContent('<!doctype html><html><head><base href="http://127.0.0.1:5173/"><style>body{margin:0}</style></head><body>'+svg+'</body></html>');
 assert.equal(await page.locator('body > svg').count(),1);
 await page.evaluate(async()=>{await document.fonts.load('15px City');await document.fonts.load('500 15px City');await document.fonts.ready});
 const report=await page.evaluate(()=>({root:document.querySelector('body > svg')?.localName,shipCells:document.querySelectorAll('[data-cell]').length,shuttleCells:document.querySelectorAll('[data-shuttle-cell]').length,fonts:[...document.fonts].map(f=>({family:f.family,weight:f.weight,status:f.status})),overflow:[...document.querySelectorAll('text')].map(e=>({text:e.textContent,b:e.getBoundingClientRect().toJSON()})).filter(e=>e.b.left<0||e.b.top<0||e.b.right>1100||e.b.bottom>1420)}));
 await writeFile(out+'/report.json',JSON.stringify(report,null,2));
 await page.locator('body > svg').screenshot({path:out+'/blockade-runner.png',timeout:120000,animations:'disabled'});
 const overlay=await page.evaluate(({systems})=>{const root=document.querySelector('body > svg'),ns='http://www.w3.org/2000/svg',g=document.createElementNS(ns,'g');g.setAttribute('transform','scale('+1087/612+' '+1400/792+')');root.append(g);let maxError=0,count=0;const damage={w_01:4,port_thrust:15,sensors:2};for(const s of systems){const cells=[...root.querySelectorAll('[data-track="'+s.svgTrack+'"] [data-cell]')];for(let i=0;i<s.damageBoxes.length;i++){const [x,y,X,Y]=s.damageBoxes[i].rect,b=cells[i].getBBox();maxError=Math.max(maxError,Math.abs(x*1087/612-b.x),Math.abs(y*1400/792-b.y),Math.abs((X-x)*1087/612-b.width),Math.abs((Y-y)*1400/792-b.height));if(i>=(damage[s.id]??0))continue;const rect=document.createElementNS(ns,'rect');for(const [k,v] of Object.entries({x,y,width:X-x,height:Y-y,fill:'#b91c1c','fill-opacity':0.75,'data-damage-overlay':s.damageBoxes[i].id}))rect.setAttribute(k,v);g.append(rect);count++;}}return {count,maxError};},{systems:mapping.scs.systems});
 assert.equal(overlay.count,21);assert.ok(overlay.maxError<0.01,JSON.stringify(overlay));
 await page.locator('body > svg').screenshot({path:out+'/blockade-runner-damaged.png',timeout:120000,animations:'disabled'});
 await writeFile(out+'/damage-report.json',JSON.stringify(overlay,null,2));
 console.log(JSON.stringify(overlay));
 console.log(JSON.stringify(report));assert.equal(report.root,'svg');assert.equal(report.shipCells,277);assert.equal(report.shuttleCells,9);assert.equal(report.fonts.filter(f=>f.status==='loaded').length,2);assert.equal(report.overflow.length,0);
 // Mount the real production React component via Vite's module server, without activating the hull.
 await page.goto('http://127.0.0.1:5173/');
 await page.evaluate(async()=>{
  const React=(await import('/node_modules/.vite/deps/react.js')).default;
  const client=await import('/node_modules/.vite/deps/react-dom_client.js');
  const createRoot=client.createRoot??client.default?.createRoot;
  if(typeof createRoot!=='function')throw new Error('React DOM client createRoot export unavailable');
  const {default:ShipSystems}=await import('/src/ShipSystems.jsx');
  const {newCondition}=await import('/shared/ship-condition.mjs');
  const id='tfs-blockade-runner-v1-2e-rpp',condition=newCondition(id);
  const host=document.createElement('div');host.id='tfs-production-review';document.body.append(host);
  const root=createRoot(host);
  const render=(damaged)=>{const c=structuredClone(condition);if(damaged){c.damage.tracks.w_01.marked=4;c.damage.tracks.port_thrust.marked=15;c.damage.tracks.sensors.marked=2;c.damage.armourLoss={...c.damage.armourLoss,port_structure:1,sensors:4};}
   root.render(React.createElement(ShipSystems,{ship:{id:'review',label:'Blockade Runner',public_state:{libraryId:id,damage:c.damage},private_state:{trial:{libraryId:id,condition:c}}},turn:1,onClose:()=>{},shuttles:[{id:'review-shuttle-1',carrierId:'review',slot:1,status:'aboard',damage:damaged?3:0}]}));};
  window.tfsReviewRender=render;render(false);
 });
 const sheet=page.locator('#tfs-production-review svg.live-scs-page');
 await sheet.locator('g.scs-font-artwork').waitFor({state:'attached',timeout:60000});
 assert.equal(await sheet.locator('[data-cell]').count(),277);
 assert.equal(await sheet.locator('[data-shuttle-cell]').count(),9);
 const alignment=await sheet.evaluate((el,cells)=>{
  let maxError=0;
  for(const {id,rect,attribute} of cells){
   const node=el.querySelector('['+attribute+'="'+id+'"]');
   if(!node)throw Error('Missing production cell '+id);
   const b=node.getBBox(),[x,y,X,Y]=rect;
   maxError=Math.max(maxError,Math.abs(b.x-x),Math.abs(b.y-y),Math.abs(b.width-(X-x)),Math.abs(b.height-(Y-y)));
  }
  return {count:cells.length,maxError};
 },[...productionMapping.scs.systems.flatMap(s=>s.damageBoxes.map(b=>({...b,attribute:'data-cell'}))),...productionMapping.smallCraftDamageTracks.ordinaryShuttles[0].map(b=>({...b,attribute:'data-shuttle-cell'}))]);
 assert.equal(alignment.count,286);
 assert.ok(alignment.maxError<0.01,JSON.stringify(alignment));
 await writeFile(out+'/production-alignment-report.json',JSON.stringify(alignment,null,2));

 assert.equal(await page.locator('#tfs-production-review').getByRole('heading',{name:'Permanent Armour Reductions'}).count(),0);
 await sheet.screenshot({path:out+'/production-intact.png',timeout:120000});
 await page.evaluate(()=>window.tfsReviewRender(true));
 await sheet.locator('[data-craft-track="ordinaryShuttles"][data-marked="true"]').first().waitFor({state:'attached'});
 const production=await sheet.evaluate(el=>({shipMarks:el.querySelectorAll('rect[fill="#df1538"]').length,shuttleMarks:el.querySelectorAll('[data-craft-track="ordinaryShuttles"][data-marked="true"]').length,artwork:!!el.querySelector('g.scs-font-artwork')}));
 const armour=page.locator('#tfs-production-review').getByRole('heading',{name:'Permanent Armour Reductions',exact:true}).locator('..');
 await armour.waitFor({state:'visible'});
 const reductions=await armour.locator('p').allTextContents();
 assert.equal(reductions.length,2);
 assert.ok(reductions.some(t=>/Current Armour 3 · Reduced By 1/.test(t)));
 assert.ok(reductions.some(t=>/Current Armour 0 · Reduced By 4/.test(t)));
 production.armourReductions=reductions;
 await armour.screenshot({path:out+'/production-armour-loss.png'});
 assert.equal(production.shuttleMarks,3);assert.equal(production.shipMarks,24);assert.ok(production.artwork);
 await sheet.screenshot({path:out+'/production-damaged.png',timeout:120000});
 await writeFile(out+'/production-report.json',JSON.stringify(production,null,2));
}finally{await browser.close()}
