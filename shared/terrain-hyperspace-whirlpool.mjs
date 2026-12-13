// Visual-only: use the same hex range and drift geometry as gameplay.
import {boardContains,boardHexes} from './battle-setup.mjs';
import {advanceHex} from './movement-rules.mjs';
import {hexWorld} from './map-camera.mjs';
import {whirlpoolRange,whirlpoolStep} from './hyperspace-hazards.mjs';
export const WHIRLPOOL_PERIOD_SECONDS=24;
export const WHIRLPOOL_STREAM_LIMIT=1800;
export const WHIRLPOOL_BANDS=Object.freeze([10,30,50]);
const bandFor=r=>r<=10?0:r<=30?1:2;
const equal=(a,b)=>a.q===b.q&&a.r===b.r;
const point=p=>Number.isInteger(p?.q)&&Number.isInteger(p?.r);
const valid=(map,o)=>o?.hyperspaceKind==='whirlpool'&&typeof o.id==='string'&&typeof o.clockwise==='boolean'&&point(o.centre)&&boardContains(map,o.centre);
function random(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
export function whirlpoolModelPlan(map,objects=[]){
 // Rules admit one singularity. Ignore duplicate/malformed projections.
 const field=objects.filter(o=>valid(map,o)).sort((a,b)=>a.id.localeCompare(b.id))[0];
 if(!field)return {centre:null,hexCount:0,bandCounts:[0,0,0],cells:[],streams:[],boundaries:[]};
 const w={centre:field.centre,clockwise:field.clockwise},c=hexWorld(w.centre.q,w.centre.r),cells=[],boundaries=[],groups=[[],[],[]],bandCounts=[0,0,0];
 for(const p of boardHexes(map)){
  const range=whirlpoolRange(p,w);if(range===0||range>50)continue;
  const band=bandFor(range),a=hexWorld(p.q,p.r);
  const cell={q:p.q,r:p.r,x:a.x,z:a.z,range,band};cells.push(cell);groups[band].push(cell);bandCounts[band]++;
  // Exact hex boundaries rather than misleading circular distance rings.
  if(range===WHIRLPOOL_BANDS[band])for(let d=0;d<6;d++){
   const next=advanceHex(p,d);if(whirlpoolRange(next,w)<=range)continue;
   const b=hexWorld(next.q,next.r),dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
   boundaries.push({band,from:[mx-dz/len*6,.45,mz+dx/len*6],to:[mx+dz/len*6,.45,mz-dx/len*6]});
  }
 }
 // Spread the limited detail across all three occupied bands, then add
 // extra inner strands. The coherent hex-clipped spiral covers every cell.
 const budgets=groups.map((g,i)=>g.length*[3,2,1][i]),counts=[0,0,0];let left=WHIRLPOOL_STREAM_LIMIT;
 for(let pass=0;left>0;pass++){let used=0;for(let i=0;i<3&&left>0;i++)if(pass<budgets[i]){counts[i]++;left--;used++;}if(!used)break;}
 const streams=[];
 groups.forEach((group,band)=>{
  const n=counts[band];for(let i=0;i<n;i++){
   const p=group[Math.floor((i+.5)*group.length/n)],rnd=random(Math.imul(p.q+10000,65537)+p.r+10000+i*7919);
   const inward=i%3===2,step=whirlpoolStep(p,w.centre,{clockwise:w.clockwise,inward});
   if(equal(p,step))continue;
   const b=hexWorld(step.q,step.r),len=Math.hypot(b.x-p.x,b.z-p.z),dx=(b.x-p.x)/len,dz=(b.z-p.z)/len,offset=(rnd()-.5)*3;
   streams.push({q:p.q,r:p.r,range:p.range,band,inward,dx,dz,x:p.x-dz*offset,z:p.z+dx*offset,y:(rnd()-.5)*13,phase:rnd(),cycles:[6,4,2][band],intensity:[.78,.50,.30][band],width:[1.2,.95,.7][band]});
  }
 });
 return {centre:{id:field.id,q:w.centre.q,r:w.centre.r,x:c.x,z:c.z,clockwise:w.clockwise},hexCount:cells.length,bandCounts,cells,streams,boundaries};
}
