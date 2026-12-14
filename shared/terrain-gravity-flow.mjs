// Rule-aligned target geometry shared by forced movement and the visual plan.
import {boardHexes,boardContains} from './battle-setup.mjs';
import {isCloseBlackHole,CLOSE_BLACK_HOLE_EDGE} from './black-hole-battlefield.mjs';
import {planetaryEdgeHexes,planetaryGravityTarget} from './terrain-models.mjs';
import {advanceHex} from './movement-rules.mjs';
import {hexWorld} from './map-camera.mjs';
export const GRAVITY_FLOW_LIMIT=1800;
export const GRAVITY_FLOW_PERIOD=12;
const key=p=>p.q+','+p.r;
export const gravityDistance=(a,b)=>{const q=a.q-b.q,r=a.r-b.r;return (Math.abs(q)+Math.abs(r)+Math.abs(q+r))/2;};
export function gravityTarget(map,field,hazards){
 if(isCloseBlackHole(field))return {edgeCells:planetaryEdgeHexes(map,CLOSE_BLACK_HOLE_EDGE,0)};
 const body=field.bodyId&&hazards.find(h=>h.id===field.bodyId&&['planet','moon'].includes(h.type));
 if(field.bodyId&&!body)return null;
 return body?planetaryGravityTarget(map,body):field.source?{source:field.source}:Number.isInteger(field.edge)&&field.edge>=0&&field.edge<6?{edgeCells:[...boardHexes(map)].filter(p=>!boardContains(map,advanceHex(p,field.edge)))}:null;
}
export function gravityDistanceTo(target,p){
 return target.source?gravityDistance(p,target.source):target.edgeCells?.length?Math.min(...target.edgeCells.map(e=>gravityDistance(e,p))):Infinity;
}
export function gravityCandidates(target,p){
 if(!target)return [];
 const distance=gravityDistanceTo(target,p);
 return Array.from({length:6},(_,direction)=>({direction,...advanceHex(p,direction)})).filter(x=>gravityDistanceTo(target,x)<distance);
}
function rng(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
export function gravityFlowPlan(map,hazards=[]){
 const fields=hazards.filter(h=>h.type==='gravity').sort((a,b)=>String(a.id??'').localeCompare(String(b.id??''))).flatMap(h=>{
  const target=gravityTarget(map,h,hazards);if(!target)return [];
  const cells=[...new Map(h.hexes.filter(c=>boardContains(map,c)).map(c=>[key(c),c])).values()].sort((a,b)=>a.q-b.q||a.r-b.r);
  return cells.length?[{h,target,cells}]:[];
 });
 const budgets=fields.map(f=>Math.min(900,Math.ceil(f.cells.length+6*Math.sqrt(f.cells.length)))),counts=budgets.map(()=>0);
 let left=GRAVITY_FLOW_LIMIT;
 for(let pass=0;left>0;pass++){let used=0;for(let i=0;i<counts.length&&left>0;i++)if(pass<budgets[i]){counts[i]++;left--;used++;}if(!used)break;}
 const occupied=new Set(fields.flatMap(f=>f.cells.map(key))),tracks=[];
 fields.forEach(({h,target,cells},f)=>{
  const count=counts[f],random=rng([...String(h.id??'')].reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0),12345));
  const candidates=new Map();
  for(let i=0;i<count;i++){
   const cell=cells[Math.floor((i+.5)*cells.length/count)],k=key(cell);
   if(!candidates.has(k))candidates.set(k,gravityCandidates(target,cell));
   const options=candidates.get(k);if(!options.length)continue;
   // Equal legal directions represent the rules' heading-dependent tie,
   // without assuming a particular ship or exposing its position.
   const next=options[i%options.length],p=hexWorld(cell.q,cell.r),n=hexWorld(next.q,next.r),len=Math.hypot(n.x-p.x,n.z-p.z),dx=(n.x-p.x)/len,dz=(n.z-p.z)/len,offset=(random()-.5)*4;
   const strength=Math.min(20,Math.max(1,h.strength??1));
   tracks.push({q:cell.q,r:cell.r,fieldId:h.id,direction:next.direction,x:p.x-dz*offset,y:(random()-.5)*8,z:p.z+dx*offset,dx,dz,phase:random(),cycles:1+Math.min(5,Math.floor((strength-1)/3)),intensity:.48+.026*strength,length:2+random()*2.5});
  }
 });
 return {hexCount:occupied.size,fieldCount:fields.length,tracks};
}
