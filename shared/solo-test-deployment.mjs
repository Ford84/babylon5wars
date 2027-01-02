import {tirrithStationHex} from './tirrith-layout.mjs';
import {asturiasTestYear} from './asturias-deployment.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {isShadowOutpost} from './shadow-outpost.mjs';
import {listBuiltinShips,getBuiltinShip} from './ship-catalog.mjs';
import {MAP_PRESETS,boardHexes,boardCentre} from './battle-setup.mjs';
import {advanceHex} from './movement-rules.mjs';
import {defaultFleetPosition,combatFlyerCapacity,validateFleet,fleetDeploymentLimits,MAX_BATTLE_SHIPS} from './fleet-setup.mjs';

// Private multiplayer CSS hulls and host-valued Shadow Outposts are not eligible
// for ordinary solo test fleets. The Outpost has a dedicated stationary scenario.
// Resolve the full hull: listBuiltinShips intentionally omits the shadow capability record.
import {RELEASED_CSS_HULL_IDS} from './chameleon-release.mjs';
export const testShips=()=>listBuiltinShips().filter(x=>x.selectable&&x.automaticCombatReady&&!isShadowOutpost(getBuiltinShip(x.id))&&!RELEASED_CSS_HULL_IDS.includes(x.id));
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
// Pack all playable hulls into legal, alternating batches. The battle size
// limit remains the performance-tested 34, even as the catalogue grows.
export function circularTestBatches(members){
 const catalog=testShips();
 if(members.length!==2||catalog.length<2)throw new RangeError('Circular test requires two players and at least two playable ships');
 const host=members.find(m=>m.role==='host')??members[0],opponent=members.find(m=>m.user_id!==host.user_id),owners=[host,opponent];
 const remaining=[...catalog].sort((a,b)=>Number(b.faction==='Minbari')-Number(a.faction==='Minbari')),batches=[];
 const entry=(h,owner)=>({ownerId:owner.user_id,catalogId:h.id,...(asturiasTestYear(h.id)!==undefined?{asturiasScenarioYear:asturiasTestYear(h.id)}:{})});
 while(remaining.length){
  const batch=[];
  while(remaining.length&&batch.length<MAX_BATTLE_SHIPS){
   const owner=owners[batch.length%2];
   const i=remaining.findIndex(h=>{try{fleetDeploymentLimits([...batch,entry(h,owner)],[owner]);return true;}catch(e){if(!(e instanceof RangeError))throw e;return false;}});
   if(i<0)break;
   batch.push(entry(remaining.splice(i,1)[0],owner));
  }
  if(!batch.length)throw new RangeError('No legal circular test batch');
  // A lone final hull still needs an opponent. Use a non-unique base hull,
  // without removing any other hull from the catalogue or relaxing limits.
  if(batch.length===1){
   const other=catalog.find(h=>h.id!==batch[0].catalogId&&!h.uniqueVessel&&!h.variantOf&&!h.limitedDeploymentPercent);
   if(!other)throw new RangeError('No legal circular test opponent');
   batch.push(entry(other,opponent));
  }
  fleetDeploymentLimits(batch,owners);
  batches.push(batch);
 }
 return batches;
}
export function circularTestFleet(members,preset,batchIndex=0){
 const catalog=testShips(),centre=testCentre(preset),map=MAP_PRESETS[preset],order=circularTestBatches(members)[batchIndex];
 if(!order)throw new RangeError('Unknown circular test batch');
 const c=xy(centre),radius=5,used=new Set();
 const candidates=[];for(const p of boardHexes(map)){
  const v=xy(p);if(Math.abs(Math.hypot(v.x-c.x,v.y-c.y)-radius)<=1.1)candidates.push({...p,...v});
 }
 const entries=order.map((entry,i)=>{const h=catalog.find(x=>x.id===entry.catalogId);
  if(preset==='tirrith_system'&&entry.catalogId==='civilian-freedom-station-2258')return {...entry,...tirrithStationHex(),facing:0,speed:0,baseRotation:'clockwise',fighterFlights:{}};
  const angle=-Math.PI/2+i*2*Math.PI/order.length,x=c.x+radius*Math.cos(angle),y=c.y+radius*Math.sin(angle);
  const p=candidates.filter(v=>!used.has(v.q+','+v.r)).reduce((best,v)=>!best||Math.hypot(v.x-x,v.y-y)<Math.hypot(best.x-x,best.y-y)?v:best,null);
  if(!p)throw new RangeError('No free circular deployment hex');
  used.add(p.q+','+p.r);
  return {...entry,q:p.q,r:p.r,facing:inwardFacing(p,centre),speed:0,fighterFlights:{},...(isOrbitalSatellite(h)?{satelliteControl:'planetary'}:{}),...(combatFlyerCapacity(h)?{combatFlyers:0}:{})};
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
