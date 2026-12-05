import {listBuiltinShips} from './ship-catalog.mjs';
import {MAP_PRESETS,boardHexes,boardCentre} from './battle-setup.mjs';
import {advanceHex} from './movement-rules.mjs';
import {defaultFleetPosition,combatFlyerCapacity,validateFleet,MAX_BATTLE_SHIPS} from './fleet-setup.mjs';

export const testShips=()=>listBuiltinShips().filter(x=>x.selectable&&x.automaticCombatReady);
export function testCentre(preset){const m=MAP_PRESETS[preset];if(!m)throw new RangeError('Unknown map');const c=boardCentre(m);return {q:Math.floor(c.q),r:Math.floor(c.r)};}
// Axial coordinates projected onto a Euclidean hex lattice. One common
// centre, evenly spaced ideal points, nearest available legal hex, and
// the closest permitted 60-degree inward heading. Keep test range fixed
// on the three board sizes so every hull can engage at short range.
const xy=({q,r})=>({x:q+r/2,y:Math.sqrt(3)*r/2});
export function inwardFacing(point,centre){
 const p=xy(point),c=xy(centre);let best=0,score=-Infinity;
 for(let i=0;i<6;i++){const n=xy(advanceHex(point,i)),v=(n.x-p.x)*(c.x-p.x)+(n.y-p.y)*(c.y-p.y);if(v>score+1e-9){best=i;score=v;}}
 return best;
}
export function circularTestFleet(members,preset){
 const catalog=testShips(),centre=testCentre(preset),map=MAP_PRESETS[preset];
 if(members.length!==2||catalog.length<2||catalog.length>MAX_BATTLE_SHIPS)throw new RangeError('Circular test requires two players and 2–'+MAX_BATTLE_SHIPS+' playable ships');
 const host=members.find(m=>m.role==='host')??members[0],opponent=members.find(m=>m.user_id!==host.user_id);
 // Put the White Star under human control by default; other hulls alternate.
 const order=[...catalog].sort((a,b)=>Number(b.faction==='Minbari')-Number(a.faction==='Minbari'));
 const c=xy(centre),radius=5,used=new Set();
 const candidates=[];for(const p of boardHexes(map)){
  const v=xy(p);if(Math.abs(Math.hypot(v.x-c.x,v.y-c.y)-radius)<=1.1)candidates.push({...p,...v});
 }
 const entries=order.map((h,i)=>{
  const angle=-Math.PI/2+i*2*Math.PI/order.length,x=c.x+radius*Math.cos(angle),y=c.y+radius*Math.sin(angle);
  const p=candidates.filter(v=>!used.has(v.q+','+v.r)).reduce((best,v)=>!best||Math.hypot(v.x-x,v.y-y)<Math.hypot(best.x-x,best.y-y)?v:best,null);
  if(!p)throw new RangeError('No free circular deployment hex');
  used.add(p.q+','+p.r);
  return {ownerId:(i%2?opponent:host).user_id,catalogId:h.id,q:p.q,r:p.r,facing:inwardFacing(p,centre),speed:0,fighterFlights:{},...(combatFlyerCapacity(h)?{combatFlyers:0}:{})};
 });
 return validateFleet(entries,members,preset,'free');
}
export function twoShipTestFleet(members,preset,mode='free'){
 const h=testShips()[0];return members.map((m,i)=>({ownerId:m.user_id,catalogId:h.id,fighterFlights:{},...defaultFleetPosition(i,0,preset,mode)}));
}
export function swapTestSides(entries,members){
 if(members.length!==2)throw new RangeError('Two players required');
 return entries.map(x=>({...x,ownerId:members.find(m=>m.user_id!==x.ownerId).user_id}));
}
