// Kitchen Sink 10.6.1: observable impossible actions compromise a disguise.
import {crewFor} from './crew-rules.mjs';
import {engineSystem} from './lcv-rules.mjs';
import {fixedSystemPower} from './advanced-ship-state.mjs';
import {independentGunCount} from './independent-guns.mjs';
import {hasShipTrait} from './ship-traits.mjs';
// Deliberately generous undamaged upper bound: every installed power consumer
// could be off. Do not reveal due to guessed opponent power or secret damage.
// A bound is not a complete apparent movement budget.
export function apparentAccelerationUpperBound(hull){
 const engine=engineSystem(hull),e=hull?.engineEfficiency,cost=hull?.accelerationCost;
 if(!engine||!Number.isFinite(engine.iconValue)||!Number.isFinite(cost)||cost<=0||!Number.isFinite(e?.thrust)||!Number.isFinite(e?.power)||e.power<=0)return null;
 const crew=crewFor(hull),power=Math.max(0,hull.extraPower+crew.extraPower+Object.values(fixedSystemPower(hull)).reduce((n,v)=>n+v,0));
 const thrust=engine.iconValue+crew.freeThrust+Math.floor(power*e.thrust/e.power);
 return Math.floor(thrust/cost);
}
export function impossibleApparentAcceleration(hull,action){
 if(action?.type!=='speed'||!Number.isInteger(action.change))return false;
 // Traits can modify acceleration or generate free thrust. Only apply the
 // conventional bound when the actual printed profile has ordinary movement.
 if(hull.agile||hull.graviticDrive||hull.advancedMovement||hasShipTrait(hull,'sluggish')||hasShipTrait(hull,'slow-acceleration'))return false;
 const max=apparentAccelerationUpperBound(hull);
 return max!==null&&Math.abs(action.change)>max;
}
// Count gun firings, not mounts. A Twin Array's independent barrels count
// separately; a weapon's modes must also exist on the simulated vessel.
export function apparentWeaponsCompatible(hull,observed){
 const available=new Map();
 for(const mount of hull.weaponMounts??[]){
  const weapon=hull.weapons?.find(w=>w.id===mount.weaponId);if(!weapon)continue;
  const item=available.get(weapon.id)??{count:0,modes:new Set()};
  item.count+=independentGunCount(weapon);for(const mode of weapon.modes??[])item.modes.add(mode);
  available.set(weapon.id,item);
 }
 const used=new Map();
 for(const shot of observed){
  const item=available.get(shot.weaponId),count=(used.get(shot.weaponId)??0)+1;
  if(!item||count>item.count||shot.mode&&!item.modes.has(shot.mode))return false;
  used.set(shot.weaponId,count);
 }
 return true;
}
