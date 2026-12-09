// Focused rendered rectangle check for the six Batch 2 ships. Uses the actual
// game live art and registered coordinates, not a generated rectangle overlay.
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
export const BATCH2_HISTORICAL_IDS=Object.freeze([
 'centauri-balsavor-v1-2e-v6','centauri-balsavor-v1-2e-v6-2005',
 'centauri-varilon-v1-2e-v6','centauri-varilon-v1-2e-v6-2005',
 'centauri-navask-v2-2e-wcr','centauri-navask-v2-2e-wcr-2002'
]);
export async function checkBatch2DamageAlignment(page,id,dir){
 if(!BATCH2_HISTORICAL_IDS.includes(id))return null;
 const h=hullProfile(id),boxes=[...h.scs.systems.flatMap(s=>s.damageBoxes),...h.smallCraftDamageTracks.ordinaryShuttles.flat()];
 assert.equal(boxes.length,h.damageDiagram.totalBoxes+h.damageDiagram.smallCraftBoxes);
 // Use the existing game-rendered art at exactly 2 pixels per source point.
 // Remove the previous UI so duplicated SVG definition IDs cannot interfere.
 await page.evaluate(()=>{
  const art=document.querySelector('svg.live-scs-page g.scs-font-artwork');
  if(!art)throw Error('Live artwork unavailable');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 612 792');svg.setAttribute('width','612');svg.setAttribute('height','792');
  svg.id='historical-damage-proof';
  Object.assign(svg.style,{width:'612px',height:'792px',maxWidth:'none',maxHeight:'none',display:'block',margin:'0',padding:'0',background:'#fff'});
  svg.append(art.cloneNode(true));document.body.replaceChildren(svg);document.body.style.margin='0';document.body.style.padding='0';
 });
 const png=await page.locator('#historical-damage-proof').screenshot({path:dir+'/'+id+'-damage-alignment.png'});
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
