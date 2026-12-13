// Presentation only. Track centres follow contiguous axial rows of the
// authoritative swarm footprint, never its rectangular bounding box.
import {connectedTerrainClusters} from './terrain-debris.mjs';
import {hexWorld} from './map-camera.mjs';
import {ASTEROID_MODELS} from './terrain-models.mjs';
export const METEOR_SWARM_PERIOD_SECONDS=36;
export const METEOR_SWARM_LIMIT=600;
export const METEOR_DETAIL_LIMIT=120;
const SCENES=Object.keys(ASTEROID_MODELS).length,TAU=Math.PI*2;
const axes=[[1,0],[0,1],[1,-1]],key=(q,r)=>q+','+r;
function random(q,r){let x=(Math.imul(q+10000,65537)+r+17941)>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
export function meteorSwarmBudget(n){return n>0?Math.min(METEOR_SWARM_LIMIT,Math.round(60*Math.sqrt(n))):0;}
function allocate(budgets){
 const counts=budgets.map(()=>0);let left=METEOR_SWARM_LIMIT;
 for(let pass=0;left>0;pass++){
  let used=0;
  for(let i=0;i<budgets.length&&left>0;i++)if(pass<budgets[i]){counts[i]++;left--;used++;}
  if(!used)break;
 }
 return counts;
}
export function meteorSwarmPlan(map,hazards=[]){
 const clusters=connectedTerrainClusters(map,hazards,'meteor-swarm'),allocations=allocate(clusters.map(c=>meteorSwarmBudget(c.length)));
 const tracks=[];
 for(const [index,cells] of clusters.entries()){
  const count=allocations[index];if(!count)continue;
  const first=cells[0],rng=random(first.q,first.r),set=new Set(cells.map(c=>key(c.q,c.r)));
  const choices=axes.map(([dq,dr])=>({dq,dr,score:cells.reduce((n,c)=>n+Number(set.has(key(c.q+dq,c.r+dr))),0),tie:rng()})).sort((a,b)=>b.score-a.score||a.tie-b.tie);
  const sign=rng()<.5?-1:1,dq=choices[0].dq*sign,dr=choices[0].dr*sign;
  const v=hexWorld(dq,dr),norm=Math.hypot(v.x,v.z),dx=v.x/norm,dz=v.z/norm;
  const sceneOffset=Math.floor(rng()*SCENES);
  for(let i=0;i<count;i++){
   const c=cells[Math.floor((i+.5)*cells.length/count)],p=hexWorld(c.q,c.r);
   // At most four consecutive occupied hexes: no crossing holes.
   let back=0,forward=0;
   const maxBack=Math.floor(rng()*3);
   while(back<maxBack&&set.has(key(c.q-(back+1)*dq,c.r-(back+1)*dr)))back++;
   while(back+forward<3&&set.has(key(c.q+(forward+1)*dq,c.r+(forward+1)*dr)))forward++;
   while(back+forward<3&&set.has(key(c.q-(back+1)*dq,c.r-(back+1)*dr)))back++;
   const cross=(rng()-.5)*9,y=(rng()-.5)*6,origin=[p.x-dz*cross,y,p.z+dx*cross];
   // Inradius sqrt(3)*6, endpoint 9.5, lateral offset <=4.5:
   // leave clearance for the largest rock radius of .73.
   const begin=-(back*norm+9.5),end=forward*norm+9.5;
   tracks.push({scene:(sceneOffset+i)%SCENES,start:[origin[0]+dx*begin,y,origin[2]+dz*begin],end:[origin[0]+dx*end,y,origin[2]+dz*end],
    radius:.18+rng()*.55,phase:rng(),cycles:1+Math.floor(rng()*3),rotation:[rng()*TAU,rng()*TAU,rng()*TAU],
    spin:Array.from({length:3},()=>{const n=1+Math.floor(rng()*3);return rng()<.5?-n:n;})});
  }
 }
 return {hexCount:clusters.reduce((n,c)=>n+c.length,0),clusterCount:clusters.length,tracks};
}
