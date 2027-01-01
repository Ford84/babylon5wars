import hull from '../shared/ships/tirrith/tfs-system-monitor-v2-2e-sf2.mjs';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {preservedPresentation,presentationRect} from '../shared/scs-sheet-presentations.mjs';
const out='browser-screens/tfs-blockade-runner';await mkdir(out,{recursive:true});const browser=await chromium.launch({channel:'chrome',headless:true});try{const page=await browser.newPage({viewport:{width:1100,height:1420}});
// Mount the real production React component via Vite's module server, without activating the hull.
 await page.goto('http://127.0.0.1:5173/');
 await page.evaluate(async()=>{
  const React=(await import('/node_modules/.vite/deps/react.js')).default;
  const client=await import('/node_modules/.vite/deps/react-dom_client.js');
  const createRoot=client.createRoot??client.default?.createRoot;
  if(typeof createRoot!=='function')throw new Error('React DOM client createRoot export unavailable');
  const {default:ShipSystems}=await import('/src/ShipSystems.jsx');
  const {newCondition}=await import('/shared/ship-condition.mjs');
  const id='tfs-system-monitor-v2-2e-sf2',condition=newCondition(id);
  const host=document.createElement('div');host.id='tfs-production-review';document.body.append(host);
  const root=createRoot(host);
  const render=(damaged)=>{const c=structuredClone(condition);if(damaged){c.damage.tracks.w_01.marked=8;c.damage.tracks.port_thrust.marked=13;c.damage.tracks.sensors.marked=2;c.damage.armourLoss={...c.damage.armourLoss,port_structure:1,sensors:4};}
   root.render(React.createElement(ShipSystems,{ship:{id:'review',label:'System Monitor',public_state:{libraryId:id,damage:c.damage},private_state:{trial:{libraryId:id,condition:c}}},turn:1,onClose:()=>{},shuttles:[{id:'review-shuttle-1',carrierId:'review',slot:1,status:'aboard',damage:damaged?3:0},{id:'review-shuttle-2',carrierId:'review',slot:2,status:'aboard',damage:damaged?2:0}]}));};
  window.tfsReviewRender=render;render(false);
 });
 const sheet=page.locator('#tfs-production-review svg.live-scs-page');
 await sheet.locator('g.scs-font-artwork').waitFor({state:'attached',timeout:60000});
 assert.equal(await sheet.locator('[data-cell]').count(),487);
 const fonts=await sheet.evaluate(async el=>{
  await document.fonts.ready;
  const roles=[['City-Medium','City'],['EngraversGothicBT-Regular','Engravers Gothic BT'],
   ['BadlocICG','Badloc ICG'],['OmniBlack','Omni Black'],['OCR-A','OCR-A BT']];
  return roles.map(names=>({family:names.join(' / '),
   used:names.reduce((n,f)=>n+el.querySelectorAll('[font-family="'+f+'"]').length,0),
   loaded:[...document.fonts].some(f=>names.includes(f.family.replace(/["']/g,''))&&f.status==='loaded')}));
 });
 for(const f of fonts)assert.ok(f.used&&f.loaded,JSON.stringify(f));
 await writeFile(out+'/monitor-production-fonts.json',JSON.stringify(fonts,null,2));
 assert.equal(await sheet.locator('[data-shuttle-cell]').count(),18);
 const alignment=await sheet.evaluate((el,cells)=>{
  let maxError=0;
  for(const {id,rect,attribute} of cells){
   const node=el.querySelector('['+attribute+'="'+id+'"]');
   if(!node)throw Error('Missing production cell '+id);
   const b=node.getBBox(),matrix=el.getScreenCTM().inverse().multiply(node.getScreenCTM());
   const corners=[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]]
    .map(([x,y])=>new DOMPoint(x,y).matrixTransform(matrix));
   const xs=corners.map(p=>p.x),ys=corners.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys);
   const [X,Y]=[Math.max(...xs),Math.max(...ys)];
   maxError=Math.max(maxError,Math.abs(x-rect[0]),Math.abs(y-rect[1]),Math.abs(X-rect[2]),Math.abs(Y-rect[3]));
  }
  return {count:cells.length,maxError};
 },[...hull.scs.systems.flatMap(s=>s.damageBoxes.map(b=>({...b,attribute:'data-cell'}))),...hull.smallCraftDamageTracks.ordinaryShuttles.flat().map(b=>({...b,attribute:'data-shuttle-cell'}))]
  .map(b=>({...b,rect:presentationRect(b.rect,preservedPresentation(hull))})));
 assert.equal(alignment.count,505);
 assert.ok(alignment.maxError<0.01,JSON.stringify(alignment));
 await writeFile(out+'/monitor-production-alignment-report.json',JSON.stringify(alignment,null,2));

 assert.equal(await page.locator('#tfs-production-review').getByRole('heading',{name:'Permanent Armour Reductions'}).count(),0);
 await sheet.screenshot({path:out+'/monitor-production-intact.png',timeout:120000});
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
 await armour.screenshot({path:out+'/monitor-production-armour-loss.png'});
 assert.equal(production.shuttleMarks,5);assert.equal(production.shipMarks,28);assert.ok(production.artwork);
 await sheet.screenshot({path:out+'/monitor-production-damaged.png',timeout:120000});
 await writeFile(out+'/monitor-production-report.json',JSON.stringify(production,null,2));
}finally{await browser.close()}
