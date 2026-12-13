// Public render data only: direction and severity come from the authoritative
// scenario projection. Do not derive them from a label or any unit's resistance.
import {boardContains} from './battle-setup.mjs';
import {advanceHex} from './movement-rules.mjs';
import {hexWorld} from './map-camera.mjs';
export const RAPIDS_PERIOD_SECONDS=12;
export const RAPIDS_RIBBON_LIMIT=1200;
export const RAPIDS_CHUNK_HEXES=8;
const key=p=>p.q+','+p.r;
const order=(a,b)=>a.q-b.q||a.r-b.r;
function rng(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
function valid(f){return f?.hyperspaceKind==='rapids'&&typeof f.id==='string'&&Number.isInteger(f.severity)&&f.severity>=1&&f.severity<=10&&Number.isInteger(f.flowDirection)&&f.flowDirection>=0&&f.flowDirection<6&&Array.isArray(f.hexes);}
export function rapidsModelPlan(map,objects=[]){
 const fields=objects.filter(valid).sort((a,b)=>a.id.localeCompare(b.id)),occupied=new Set(),chunks=[];
 for(const f of fields){
  const cells=new Map(f.hexes.filter(p=>Number.isInteger(p?.q)&&Number.isInteger(p?.r)&&boardContains(map,p)).map(p=>[key(p),{q:p.q,r:p.r}]));
  if(!cells.size)continue;
  for(const k of cells.keys())occupied.add(k);
  const forward=f.flowDirection,back=(forward+3)%6;
  // Partition the exact footprint into contiguous straight runs along the
  // current; no interpolated segment is allowed to bridge an unpainted hex.
  for(const first of [...cells.values()].sort(order)){
   if(cells.has(key(advanceHex(first,back))))continue;
   const run=[first];let p=advanceHex(first,forward);
   while(cells.has(key(p))){run.push(cells.get(key(p)));p=advanceHex(p,forward);}
   const a=hexWorld(first.q,first.r),n=hexWorld(p.q,p.r),total=Math.hypot(n.x-a.x,n.z-a.z),spacing=total/run.length,dx=(n.x-a.x)/total,dz=(n.z-a.z)/total;
   const seed=[...f.id].reduce((s,c)=>Math.imul(s,31)+c.charCodeAt(0),Math.imul(first.q+10000,65537)+first.r+10000);
   const random=rng(seed),lanes=1+Math.floor((f.severity+1)/3);
   // Shared lane parameters and spatial phase make adjacent chunks continuous.
   const laneData=Array.from({length:lanes},(_,i)=>({offset:(i-(lanes-1)/2)*1.8,y:(random()-.5)*9,phase:random()*Math.PI*2,width:.85+random()*.55+f.severity*.055}));
   for(let i=0;i<run.length;i+=RAPIDS_CHUNK_HEXES){
    const hexes=run.slice(i,i+RAPIDS_CHUNK_HEXES),start=hexWorld(hexes[0].q,hexes[0].r),length=spacing*hexes.length;
    chunks.push({fieldId:f.id,flowDirection:forward,severity:f.severity,hexes,dx,dz,x:start.x+dx*(length-spacing)/2,z:start.z+dz*(length-spacing)/2,length,head:i===0,tail:i+hexes.length===run.length,lanes:laneData});
   }
  }
 }
 // Allocate first lanes evenly over the board; then add detail. Under the
 // global cap, unrepresented hexes keep their ordinary tactical overlay.
 const tracks=[];
 for(let lane=0;lane<5&&tracks.length<RAPIDS_RIBBON_LIMIT;lane++){
  const candidates=chunks.filter(c=>lane<c.lanes.length),count=Math.min(candidates.length,RAPIDS_RIBBON_LIMIT-tracks.length);
  for(let i=0;i<count;i++){
   const c=candidates[Math.floor((i+.5)*candidates.length/count)],l=c.lanes[lane];
   const {lanes,...chunk}=c;
   tracks.push({...chunk,lane,x:c.x-c.dz*l.offset,z:c.z+c.dx*l.offset,y:l.y,phase:l.phase,width:l.width,cycles:1+c.severity,intensity:.28+.048*c.severity,turbulence:.20+.075*c.severity});
  }
 }
 return {hexCount:occupied.size,fieldCount:new Set(chunks.map(c=>c.fieldId)).size,chunkCount:chunks.length,tracks};
}
