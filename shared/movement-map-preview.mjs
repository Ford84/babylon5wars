import {advanceHex,movementHeading} from './movement-rules.mjs';
import {boardContains} from './battle-setup.mjs';

// A visual forecast of straight travel after the selected, validated action.
// Terrain can interrupt travel; the server remains authoritative.
export function movementMapPreview(ship,state,action,map,objects=[]){
 if(!ship||!state||!map||!Number.isInteger(state.facing))return null;
 const points=[],warnings=new Map(),terrain=new Map();
 for(const object of objects){
  for(const p of object.hexes??[]){
   const key=p.q+','+p.r;
   if(!terrain.has(key))terrain.set(key,[]);
   terrain.get(key).push(object.label??object.kind);
  }
 }
 const add=(p,forecast)=>{if(!boardContains(map,p))return false;
  points.push({q:p.q,r:p.r,forecast});
  for(const name of terrain.get(p.q+','+p.r)??[])warnings.set(name,(warnings.get(name)??0)+1);
  return true;
 };
 const last=state.history?.at(-1);
 if(['advance','slide'].includes(action?.type))for(const p of last?.path??[])if(!add(p,false))break;
 let p={q:state.q,r:state.r};
 if(!boardContains(map,p))return null;
 const heading=state.speed===0?null:movementHeading(state);
 for(let i=0;heading!==null&&i<Math.min(10000,state.remaining??0);i++){
  const next=advanceHex(p,heading);if(!add(next,true))break;p=next;
 }
 return {shipId:ship.id,origin:{q:ship.q,r:ship.r},points,ghost:{...p,facing:state.facing,travelFacing:heading},
  warnings:[...warnings].map(([label,hexes])=>({label,hexes}))};
}
