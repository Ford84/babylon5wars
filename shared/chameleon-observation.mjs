// Kitchen Sink 10.6.1: observable impossible actions compromise a disguise.
import {enhancementMovementHull} from './ship-enhancement-rules.mjs';
import {turnCostAtSpeed,vorchanTurnDelayAtSpeed,turnChartDivisor} from './staged-movement.mjs';
import {adjustTurnDelay} from './speed-integration.mjs';
import {crewTurnDelay,crewFor} from './crew-rules.mjs';
import {engineSystem} from './lcv-rules.mjs';
import {fixedSystemPower} from './advanced-ship-state.mjs';
import {independentGunCount} from './independent-guns.mjs';
import {hasShipTrait} from './ship-traits.mjs';
// Deliberately generous undamaged upper bound: every installed power consumer
// could be off. Do not reveal due to guessed opponent power or secret damage.
// A bound is not a complete apparent movement budget.
export function apparentEngineUpperBound(hull){
 const engine=engineSystem(hull),e=hull?.engineEfficiency,cost=hull?.accelerationCost;
 if(!engine||!Number.isFinite(engine.iconValue)||!Number.isFinite(cost)||cost<=0||!Number.isFinite(e?.thrust)||!Number.isFinite(e?.power)||e.power<=0)return null;
 const crew=crewFor(hull),power=Math.max(0,hull.extraPower+crew.extraPower+Object.values(fixedSystemPower(hull)).reduce((n,v)=>n+v,0));
 const thrust=engine.iconValue+crew.freeThrust+Math.floor(power*e.thrust/e.power);
 return Number.isSafeInteger(thrust)&&thrust>=0?thrust:null;
}
export function apparentAccelerationUpperBound(hull){
 const profile=enhancementMovementHull(hull,{}),thrust=apparentEngineUpperBound(profile);
 return thrust===null?null:Math.floor(thrust/profile.accelerationCost);
}
export function impossibleApparentAcceleration(hull,action){
 if(action?.type!=='speed'||!Number.isInteger(action.change))return false;
 // Traits can modify acceleration or generate free thrust. Only apply the
 // conventional bound when the actual printed profile has ordinary movement.
 if(hull.agile||hull.graviticDrive||hull.advancedMovement||hasShipTrait(hull,'sluggish')||hasShipTrait(hull,'slow-acceleration'))return false;
 const max=apparentAccelerationUpperBound(hull);
 return max!==null&&Math.abs(action.change)>max;
}
// Observe a conventional movement sequence using only public intent, speed
// and traversed hexes. Never use real thruster allocations, shortening choices,
// purchased thrust or actual engine expenditure. The false vessel may have
// chosen any legal shortening up to its generous undamaged engine ceiling.
export function apparentMovementStep(hull,previous,{turn,speed,action}){
 const profile=enhancementMovementHull(hull,{}),max=apparentEngineUpperBound(profile);
 const skip=()=>({turn,speed:action?.type==='speed'?speed+action.change:speed,skipped:true,variants:[]});
 if(!Number.isSafeInteger(turn)||!Number.isSafeInteger(speed)||!action||max===null||profile.agile||profile.graviticDrive||profile.advancedMovement||hasShipTrait(profile,'sluggish')||hasShipTrait(profile,'slow-acceleration')||!Array.isArray(profile.turnCost)||profile.turnCost.length!==12||!Array.isArray(profile.turnDelay)||profile.turnDelay.length!==12)return {impossible:false,state:skip()};
 if(previous?.turn===turn&&(previous.skipped||previous.speed!==speed))return {impossible:false,state:skip()};
 if(!['speed','advance','slide','turn'].includes(action.type))return {impossible:false,state:skip()};
 const start={spent:0,delay:0,original:0,hexes:0};
 const variants=previous?.turn===turn?previous.variants:previous?.turn===turn-1&&!previous.skipped?previous.variants.map(v=>({...v,spent:0})): [start];
 const nextSpeed=action.type==='speed'?speed+action.change:speed;
 const delayAt=n=>crewTurnDelay(vorchanTurnDelayAtSpeed(n,profile.turnDelay,turnChartDivisor(profile,'turnDelay',3)),n,profile);
 const next=new Map();
 const keep=v=>{
  if(v.spent>max)return;
  // Same observable remaining delay and speed-change history: cheapest
  // feasible expenditure dominates. Future shortening choices are independent.
  const key=[v.delay,v.original,v.hexes].join(':');
  if(!next.has(key)||next.get(key).spent>v.spent)next.set(key,v);
 };
 for(const v of variants){
  if(action.type==='speed'){
   if(!Number.isSafeInteger(action.change))return {impossible:false,state:skip()};
   const original=v.delay>0?delayAt(nextSpeed):v.original;
   const delay=v.delay>0?adjustTurnDelay({oldRequired:v.original,hexesSinceTurn:v.hexes,newRequired:original}).remaining:0;
   keep({...v,spent:v.spent+Math.ceil(Math.abs(action.change)*profile.accelerationCost),delay,original});
  }else if(action.type==='advance'||action.type==='slide'){
   const hexes=action.type==='slide'?1:action.hexes;
   if(!Number.isSafeInteger(hexes)||hexes<1)return {impossible:false,state:skip()};
   keep({...v,spent:v.spent+(action.type==='slide'?Math.ceil(Math.abs(speed)/5):0),delay:Math.max(0,v.delay-hexes),hexes:v.delay>0?v.hexes+hexes:v.hexes});
  }else{
   if(v.delay>0||((action.steps??1)>1))continue;
   const cost=turnCostAtSpeed(speed,profile.turnCost,turnChartDivisor(profile,'turnCost',2)),delay=delayAt(speed);
   const shortening=Math.min(Math.max(0,delay-1),max-v.spent-cost);
   // Bound resource use for abnormal scenario speeds/large generated profiles.
   if(shortening>4096||next.size>4096)return {impossible:false,state:skip()};
   for(let n=0;n<=shortening;n++)keep({spent:v.spent+cost+n,delay:delay-n,original:delay-n,hexes:0});
  }
 }
 return {impossible:next.size===0,state:{turn,speed:nextSpeed,variants:[...next.values()]}};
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
