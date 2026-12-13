// Visual-only debris scatter: no changes to the authoritative hazard cells.
import {boardContains} from './battle-setup.mjs';
import {hexWorld} from './map-camera.mjs';
export const DEBRIS_LIBRARY=Object.freeze({id:'debris-pieces',format:'glb-gzip',url:'/models/terrain/debris-pieces.glb.gz',sceneLibrary:true});
export const DEBRIS_SCENES=13;
export const DEBRIS_BOARD_LIMIT=384;
const directions=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
const key=(q,r)=>q+','+r;
const order=(a,b)=>a.q-b.q||a.r-b.r;
function random(q,r){let x=(Math.imul(q+10000,65537)+r+10000)>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
export function debrisPieceBudget(n){return n>0?Math.min(48,Math.round(8*Math.sqrt(n))):0;}
export function connectedTerrainClusters(map,hazards=[],type='debris'){
 const cells=new Map();
 for(const h of hazards)if(h.type===type)for(const p of h.hexes??[])if(boardContains(map,p))cells.set(key(p.q,p.r),{q:p.q,r:p.r});
 const clusters=[];
 for(const first of [...cells.values()].sort(order)){
  if(!cells.delete(key(first.q,first.r)))continue;
  const cluster=[first];
  for(let i=0;i<cluster.length;i++)for(const [dq,dr] of directions){
   const q=cluster[i].q+dq,r=cluster[i].r+dr,k=key(q,r),p=cells.get(k);
   if(p){cells.delete(k);cluster.push(p);}
  }
  clusters.push(cluster.sort(order));
 }
 return clusters;
}
export function debrisClusters(map,hazards=[]){return connectedTerrainClusters(map,hazards,'debris');}
export function debrisModelPlan(map,hazards=[]){
 const clusters=debrisClusters(map,hazards),budgets=clusters.map(c=>debrisPieceBudget(c.length)),allocations=budgets.map(()=>0);
 // Round-robin allocation prevents a large early cluster consuming the board budget.
 let left=DEBRIS_BOARD_LIMIT;
 for(let pass=0;left>0&&pass<48;pass++)for(let i=0;i<clusters.length&&left>0;i++)if(pass<budgets[i]){allocations[i]++;left--;}
 return clusters.flatMap((cells,i)=>{
  const count=allocations[i];if(!count)return [];
  const rng=random(cells[0].q,cells[0].r),pieces=[];
  for(let j=0;j<count;j++){
   // Spread samples across the entire cluster, even when heavily capped.
   const cell=cells[Math.floor((j+.5)*cells.length/count)],centre=hexWorld(cell.q,cell.r);
   const large=j===0&&cells.length>=3,angle=rng()*Math.PI*2,offset=Math.sqrt(rng())*(large?4:6.7);
   const radius=large?2.5+rng():.65+rng()*1.5;
   pieces.push({q:cell.q,r:cell.r,x:centre.x+Math.cos(angle)*offset,y:(rng()-.5)*3,z:centre.z+Math.sin(angle)*offset,radius,scene:large?[7,8,9,10][Math.floor(rng()*4)]:Math.floor(rng()*DEBRIS_SCENES),rotation:[rng()*Math.PI*2,rng()*Math.PI*2,rng()*Math.PI*2]});
  }
  return pieces;
 });
}
