// Focused rendered rectangle check for reviewed historical and standalone ships. Uses the actual
// game live art and registered coordinates, not a generated rectangle overlay.
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
// Rasterising complex historical vector artwork is not an ordinary UI wait.
// Keep the rendering deadline independent of the caller's short action timeout.
const RENDER_SCREENSHOT_OPTIONS=Object.freeze({timeout:60000,animations:'disabled'});
async function captureDamageProof(locator,path,stage){
 const start=Date.now();
 try{
  const png=await locator.screenshot({...RENDER_SCREENSHOT_OPTIONS,path});
  console.log('SCREENSHOT '+stage+' '+path+' '+(Date.now()-start)+'ms');
  return png;
 }catch(error){
  throw new Error(stage+' screenshot '+path+' after '+(Date.now()-start)+'ms: '+error,{cause:error});
 }
}
export const BATCH2_HISTORICAL_IDS=Object.freeze([
 'centauri-balsavor-v1-2e-v6','centauri-balsavor-v1-2e-v6-2005',
 'centauri-varilon-v1-2e-v6','centauri-varilon-v1-2e-v6-2005',
 'centauri-navask-v2-2e-wcr','centauri-navask-v2-2e-wcr-2002'
]);
export const BATCH3_HISTORICAL_IDS=Object.freeze(["centauri-accelerator-primus-v1-2e-s5","centauri-accelerator-primus-v1-2e-s5-2206","centauri-kendari-upgraded-v2-2e-sf2","centauri-kendari-upgraded-v2-2e-sf2-2196"]);
export const CENTAURI_REPAIRED_SCS_IDS=Object.freeze([
 'centauri-tacit-v3-2e-wcr','centauri-tacit-v3-2e-wcr-1990',
 'centauri-lupa-escort-v2-2e-v4','centauri-lupa-matter-v2-2e-v4',
 'centauri-lupa-particle-v2-2e-v4','centauri-lupa-plasma-v2-2e-v4',
 'centauri-plasma-kutai-v1-2e-s5','centauri-plasma-kutai-v1-2e-s5-2206'
]);
export async function checkBatch2DamageAlignment(page,id,dir,{candidate=false,fallback=false}={}){
 const proofId=id+(fallback?'-static':'');
 const repaired=candidate||CENTAURI_REPAIRED_SCS_IDS.includes(id);
 const reviewedBase=['centauri-kraken-v2-2e-sf','centauri-marcanos-v2-2e-sf'].includes(id);
 const batch3=BATCH3_HISTORICAL_IDS.includes(id);
 if(!repaired&&!reviewedBase&&!batch3&&!BATCH2_HISTORICAL_IDS.includes(id))return null;
 const h=hullProfile(id),systems=h.scs.systems.flatMap(s=>s.damageBoxes),
  ordinary=h.smallCraftDamageTracks?.ordinaryShuttles?.flat()??[],
  surplus=repaired?(h.smallCraftDamageTracks?.sourceOnlySurplusShuttleTracks?.flat()??[]):[],
  boxes=[...systems,...ordinary,...surplus];
 assert.equal(systems.length,h.damageDiagram.totalBoxes);
 assert.equal(ordinary.length,h.damageDiagram.smallCraftBoxes??0);
 if(repaired||reviewedBase||batch3){
  const sheet=page.locator('svg.live-scs-page').first();
  const markerSelector=':scope > g > rect[fill="#df1538"], :scope > g[data-scs-overlay-space] > g > rect[fill="#df1538"]';
  const readMarkers=()=>sheet.evaluate((svg,selector)=>[...svg.querySelectorAll(selector)].map(r=>{
   const x=Number(r.getAttribute('x')),y=Number(r.getAttribute('y'));
   return [x,y,x+Number(r.getAttribute('width')),y+Number(r.getAttribute('height'))];
  }),markerSelector);
  assert.deepEqual(await readMarkers(),[],id+' initially undamaged');
  await page.locator('#damage-all').click();
  const expected=[...systems,...ordinary].map(b=>b.rect);
  await page.waitForFunction(({n,selector})=>document.querySelector('svg.live-scs-page').querySelectorAll(selector).length===n,{n:expected.length,selector:markerSelector}).catch(async error=>{throw new Error(id+' actual damage overlay count: expected '+expected.length+', observed '+(await readMarkers()).length,{cause:error});});
  const sortRects=rects=>rects.map(r=>r.map(n=>n.toFixed(4)).join(',')).sort();
  assert.deepEqual(sortRects(await readMarkers()),sortRects(expected),id+' actual game damage overlays');
  const surplusMarkers=await sheet.locator('g[data-craft-track="sourceOnlySurplusShuttleTracks"]').evaluateAll(gs=>gs.map(g=>({marked:g.getAttribute('data-marked'),craft:g.getAttribute('data-craft-id')})));
  assert.equal(surplusMarkers.length,surplus.length,id+' source-only shuttle squares');
  assert.ok(surplusMarkers.every(m=>m.marked==='false'&&m.craft===null),id+' surplus squares must remain unbound');
  await captureDamageProof(sheet,dir+'/'+proofId+'-all-damage.png','marked damage overlay');
  console.log('OVERLAY ALIGNMENT '+id+' '+JSON.stringify({ship:systems.length,shuttle:ordinary.length,surplus:surplus.length,aligned:expected.length}));
  await page.locator('#damage-all').click();
  await page.waitForFunction(selector=>document.querySelector('svg.live-scs-page').querySelectorAll(selector).length===0,markerSelector);
 }
 // Use the existing game-rendered art at exactly 2 pixels per source point.
 // Remove the previous UI so duplicated SVG definition IDs cannot interfere.
 await page.evaluate(async fallback=>{
  const art=document.querySelector(fallback?'svg.live-scs-page image[href^="/images/"]':'svg.live-scs-page g.scs-font-artwork');
  if(!art)throw Error('Live artwork unavailable');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 612 792');svg.setAttribute('width','612');svg.setAttribute('height','792');
  svg.id='historical-damage-proof';
  Object.assign(svg.style,{width:'612px',height:'792px',maxWidth:'none',maxHeight:'none',display:'block',margin:'0',padding:'0',background:'#fff'});
  if(fallback){const probe=new Image();probe.src=art.getAttribute('href');await probe.decode();}
  svg.append(fallback?art:art.cloneNode(true));document.body.replaceChildren(svg);document.body.style.margin='0';document.body.style.padding='0';
 },fallback);
 const png=await captureDamageProof(page.locator('#historical-damage-proof'),dir+'/'+proofId+'-damage-alignment.png','source-scale pixel alignment');
 const report=await page.evaluate(async({data,boxes})=>{
  const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
  const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0);
  const {data:rgba}=context.getImageData(0,0,canvas.width,canvas.height);
  const sx=canvas.width/612,sy=canvas.height/792;
  if(Math.abs(sx-2)>.01||Math.abs(sy-2)>.01)throw Error('Unexpected proof scale '+sx+','+sy);
  const gray=(x,y)=>{const i=(y*canvas.width+x)*4;return (rgba[i]+rgba[i+1]+rgba[i+2])/3;};
  const mean=(x0,y0,x1,y1)=>{let total=0,n=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){total+=gray(x,y);n++;}return n?total/n:255;};
  const failed=[];
  for(const box of boxes){
   const [x,y,X,Y]=box.rect.map((v,i)=>Math.round(v*(i%2?sy:sx)));
   const minimum=fn=>Math.min(...[-2,-1,0,1,2].map(fn));
   const edges=[minimum(d=>mean(x+3,y+d,X-2,y+d+1)),minimum(d=>mean(x+3,Y+d,X-2,Y+d+1)),minimum(d=>mean(x+d,y+3,x+d+1,Y-2)),minimum(d=>mean(X+d,y+3,X+d+1,Y-2))];
   const interior=mean(x+3,y+3,X-2,Y-2);
   if(Math.max(...edges)>=150||interior<=160)failed.push({id:box.id,rect:box.rect,edges,interior});
  }
  return {total:boxes.length,aligned:boxes.length-failed.length,failed};
 },{data:png.toString('base64'),boxes});
 console.log('DAMAGE ALIGNMENT '+id+' '+JSON.stringify(report));
 assert.equal(report.failed.length,0,id+' visible damage square alignment: '+JSON.stringify(report.failed.slice(0,12)));
 return report;
}
