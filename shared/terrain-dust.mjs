// Pure visual plan; the original terrain hazards remain authoritative.
import {connectedTerrainClusters} from './terrain-debris.mjs';
import {hexWorld} from './map-camera.mjs';
export const DUST_LIMITS=Object.freeze({wisps:768,grains:2400});
export const DUST_PERIOD_SECONDS=120;
export function dustBudget(n){
 if(n<=0)return {wisps:0,grains:0};
 return {wisps:Math.min(512,Math.ceil(n+5*Math.sqrt(n))),grains:Math.min(1200,Math.round(90*Math.sqrt(n)))};
}
function rngFor(q,r,kind){let x=(Math.imul(q+10000,65537)+r+10000+kind*7919)>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
// Round-robin allocation makes isolated fields visible before spending detail
// on a large cluster. When the global cap is exceeded, the hex overlay remains.
function allocate(budgets,limit){
 const out=budgets.map(()=>0);
 for(let pass=0;limit>0;pass++){
  let used=0;
  for(let i=0;i<budgets.length&&limit>0;i++)if(pass<budgets[i]){out[i]++;limit--;used++;}
  if(!used)break;
 }
 return out;
}
export function dustModelPlan(map,hazards=[]){
 const clusters=connectedTerrainClusters(map,hazards,'dust'),budgets=clusters.map(c=>dustBudget(c.length));
 function scatter(kind){
  const allocations=allocate(budgets.map(b=>b[kind]),DUST_LIMITS[kind]),haze=kind==='wisps';
  return clusters.flatMap((cells,index)=>{
   const count=allocations[index],rng=rngFor(cells[0].q,cells[0].r,haze?1:2);
   return Array.from({length:count},(_,i)=>{
    const cell=cells[Math.floor((i+.5)*cells.length/count)],p=hexWorld(cell.q,cell.r);
    const angle=rng()*Math.PI*2,offset=Math.sqrt(rng())*(haze?4.5:7.5);
    return {q:cell.q,r:cell.r,x:p.x+Math.cos(angle)*offset,y:(rng()-.5)*(haze?8:9),z:p.z+Math.sin(angle)*offset,
      size:haze?16+rng()*9:.25+rng()*.65,phase:rng()*Math.PI*2,tint:rng(),drift:haze?.65:1};
   });
  });
 }
 return {hexCount:clusters.reduce((n,c)=>n+c.length,0),clusterCount:clusters.length,wisps:scatter('wisps'),grains:scatter('grains')};
}
