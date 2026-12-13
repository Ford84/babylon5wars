// Visual plan from authoritative live waveform cells. Never bridge gaps.
import {boardContains} from './battle-setup.mjs';
import {advanceHex} from './movement-rules.mjs';
import {hexWorld} from './map-camera.mjs';
export const WAVEFORM_PERIOD_SECONDS=12;
export const WAVEFORM_HEIGHT=24;
export const WAVEFORM_CHUNK_HEXES=8;
export const WAVEFORM_SEGMENT_LIMIT=512;
const key=p=>p.q+','+p.r;
const order=(a,b)=>a.q-b.q||a.r-b.r;
const point=p=>Number.isInteger(p?.q)&&Number.isInteger(p?.r)&&Math.abs(p.q)<=10000&&Math.abs(p.r)<=10000;
const valid=f=>f?.hyperspaceKind==='waveform'&&typeof f.id==='string'&&Number.isInteger(f.speed)&&f.speed>=0&&f.speed<=20&&Number.isInteger(f.direction)&&f.direction>=0&&f.direction<6&&Array.isArray(f.hexes);
const vector=(a,b)=>{const x=b.x-a.x,z=b.z-a.z,len=Math.hypot(x,z);return {dx:x/len,dz:z/len,len};};
function phaseFor(id){let hash=0;for(const c of id)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;return hash/4294967296*Math.PI*2;}
export function waveformModelPlan(map,objects=[]){
 const fields=objects.filter(valid).sort((a,b)=>a.id.localeCompare(b.id)),occupied=new Set(),segments=[],visibleFields=new Set();
 for(const f of fields){
  const cells=[...new Map(f.hexes.filter(point).map(p=>[key(p),{q:p.q,r:p.r}])).values()].sort(order);
  if(!cells.length)continue;
  const a=cells[0],b=cells.at(-1),step=advanceHex({q:0,r:0},f.direction),move=vector(hexWorld(0,0),hexWorld(step.q,step.r));
  let tangent;
  if(cells.length===1){
   // A single hex has no defined row axis: perpendicular to travel.
   tangent={dx:-move.dz,dz:move.dx,len:move.len};
  }else{
   const dq=b.q-a.q,dr=b.r-a.r;
   if(!(dq===0||dr===0||dq+dr===0)||cells.some(p=>dq*(p.r-a.r)!==dr*(p.q-a.q)))continue;
   tangent=vector(hexWorld(a.q,a.r),hexWorld(b.q,b.r));tangent.len=move.len;
  }
  const {dx,dz,len:spacing}=tangent,origin=hexWorld(a.q,a.r),runs=[];
  let run=[];
  for(const p of cells){
   if(!boardContains(map,p)){if(run.length)runs.push(run);run=[];continue;}
   if(run.length){const prev=run.at(-1),dist=Math.max(Math.abs(p.q-prev.q),Math.abs(p.r-prev.r),Math.abs(p.q+p.r-prev.q-prev.r));if(dist!==1){runs.push(run);run=[];}}
   run.push(p);occupied.add(key(p));visibleFields.add(f.id);
  }
  if(run.length)runs.push(run);
  for(const cells of runs)for(let i=0;i<cells.length;i+=WAVEFORM_CHUNK_HEXES){
   const hexes=cells.slice(i,i+WAVEFORM_CHUNK_HEXES),start=hexWorld(hexes[0].q,hexes[0].r),length=spacing*hexes.length,x=start.x+dx*(length-spacing)/2,z=start.z+dz*(length-spacing)/2;
   segments.push({fieldId:f.id,hexes,x,z,dx,dz,length,offset:(x-origin.x)*dx+(z-origin.z)*dz,phase:phaseFor(f.id),speed:f.speed,direction:f.direction,moveX:move.dx,moveZ:move.dz,head:i===0,tail:i+hexes.length===cells.length});
  }
 }
 const count=Math.min(segments.length,WAVEFORM_SEGMENT_LIMIT);
 return {hexCount:occupied.size,fieldCount:visibleFields.size,segmentCount:segments.length,segments:Array.from({length:count},(_,i)=>segments[Math.floor((i+.5)*segments.length/count)])};
}
