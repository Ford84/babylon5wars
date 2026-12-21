import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import ship from '../../shared/ships/confederation/confederation-constellation-v1-2e-st.mjs';

// Check marker identity as well as geometry. Swapping equal-size tracks
// would otherwise pass a full-sheet comparison of sorted rectangles.
export async function checkConstellationMarkers(page,sheet,dir){
 const photo=await sheet.locator('image[data-constellation-portrait]').evaluate(async node=>{
  const probe=new Image();
  probe.src=node.href.baseVal;
  await probe.decode();
  const {x,y,width,height}=node.getBBox();
  return [probe.naturalWidth,probe.naturalHeight,x,y,Math.round(width*100),Math.round(height*100)];
 });
 assert.deepEqual(photo,[1080,607,18,18,19447,10930]);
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
  if(partial)await sheet.screenshot({path:dir+'/'+ship.id+'-partial.png',animations:'disabled',timeout:60000});
  await toggle.click();
  await sheet.locator('g[data-marked-box]').first().waitFor({state:'detached'});
  assert.deepEqual(await shields(),full);
 }
}

// Compare actual viewer captures at the same physical scale, independent
// of the layout widths of the acceptance fixture and reference page.
export async function compareConstellationSheets(page,dir){
 const names=['constellation-source-v4',ship.id,ship.id+'-partial'];
 const captures=await Promise.all(names.map(name=>readFile(dir+'/'+name+'.png','base64')));
 const png=await page.evaluate(async sources=>{
  const canvas=document.createElement('canvas');
  canvas.width=3*918+32;
  canvas.height=1188;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#ddd';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  for(const [i,src] of sources.entries()){
   const image=new Image();
   image.src='data:image/png;base64,'+src;
   await image.decode();
   ctx.drawImage(image,i*934,0,918,1188);
  }
  return canvas.toDataURL().split(',')[1];
 },captures);
 await writeFile(dir+'/constellation-comparison.png',Buffer.from(png,'base64'));
}
