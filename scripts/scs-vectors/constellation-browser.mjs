import assert from 'node:assert/strict';
import ship from '../../shared/ships/confederation/confederation-constellation-v1-2e-st.mjs';

// Check marker identity as well as geometry. Swapping equal-size tracks
// would otherwise pass a full-sheet comparison of sorted rectangles.
export async function checkConstellationMarkers(page,sheet){
 const byId=(a,b)=>a.id.localeCompare(b.id);
 const read=()=>sheet.locator('g[data-marked-box]').evaluateAll(groups=>groups.map(g=>{
  const r=g.querySelector('rect');
  const [x,y,w,h]=['x','y','width','height'].map(k=>Number(r.getAttribute(k)));
  return {id:g.dataset.markedBox,system:g.dataset.markedSystem,rect:[x,y,x+w,y+h]};
 }));
 const shields=()=>sheet.locator('g[data-shield-facing]').evaluateAll(groups=>
  Object.fromEntries(groups.map(g=>[g.dataset.shieldFacing,
   [...g.querySelectorAll('text')].map(t=>t.textContent).join('')])));
 const full={forward:'36/36',starboard:'36/36',aft:'36/36',port:'36/36'};
 assert.deepEqual(await read(),[]);
 assert.deepEqual(await shields(),full);
 for(const partial of [true,false]){
  const expected=ship.scs.systems.flatMap(s=>s.damageBoxes
   .slice(0,partial?Math.ceil(s.boxes/2):s.boxes)
   .map(b=>({id:b.id,system:s.id,rect:b.rect})));
  const toggle=page.locator(partial?'#damage-partial':'#damage-all');
  await toggle.click();
  await sheet.locator('g[data-marked-box]').nth(expected.length-1).waitFor({state:'attached'});
  assert.deepEqual((await read()).sort(byId),expected.sort(byId));
  assert.deepEqual(await shields(),partial?{...full,forward:'26/36',port:'0/36'}:full);
  await toggle.click();
  await sheet.locator('g[data-marked-box]').first().waitFor({state:'detached'});
  assert.deepEqual(await shields(),full);
 }
}
