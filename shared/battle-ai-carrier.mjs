import {planFighterLaunches} from './partial-fighter-launch.mjs';
import {validateCarrierBayOrders} from './carrier-bay-operations.mjs';
import {configuredCarrierHull} from './hangar-bays.mjs';
import {hullProfile} from './hull-registry.mjs';
import {fighterMovementOptions,moveFighter,fighterCombatPivot} from './small-craft-movement.mjs';
import {fighterFlightData} from './centauri-combat-data.mjs';
import {fighterWeaponReadiness,fighterOrderKey} from './fighter-weapons.mjs';
import {fighterWeaponArc} from './fighter-targeting.mjs';
import {enormousBlockingHexes,bearingDegrees,lineOfSight} from './weapon-targeting.mjs';
import {hexDistance} from './phases.mjs';
import {advanceHex,movementHeading} from './movement-rules.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';

export function aiHangarCommand(ship,options,baseline,hasEnemy){
 if(options.autonomousShuttleOperation?.kind==='carrier-transfer'||!hasEnemy||!options.available||options.lossRequired||!options.rate)return baseline;
 const t=ship.private_state.trial,h=configuredCarrierHull(hullProfile(t.libraryId),t.hangarConversions);
 const candidates=(options.fighterAboard??[]).flatMap(f=>f.activeSlots.map(slot=>f.id+':'+slot)).sort();
 let selected=[];
 for(const id of candidates){
  if(selected.length>=options.rate)break;
  const slots=[...selected,id];
  try{
   planFighterLaunches(options,{launchFighterSlots:slots,loss:baseline.loss??[]});
   validateCarrierBayOrders(h,options,{loss:baseline.loss??[],launch:[],launchFighters:[],launchFighterSlots:slots,recover:[],tractorRecover:[],recoverFighters:[]});
   selected=slots;
  }catch(e){if(!(e instanceof RangeError))throw e;}
 }
 return selected.length?{...baseline,launchFighterSlots:selected}:baseline;
}
const targets=o=>o.enemies.filter(e=>e.ownerId!==o.actorId&&!e.contactOnly&&!e.destroyed&&!e.withdrawn&&hullProfile(e.libraryId)).map(e=>({...e,owner_id:e.ownerId,public_state:{libraryId:e.libraryId,rolled:!!e.rolled}}));
const nearest=(f,ts)=>[...ts].sort((a,b)=>hexDistance(f,a)-hexDistance(f,b)||a.id.localeCompare(b.id))[0];
function bearingError(f,t){const angle=bearingDegrees(f,t).angle;if(!Number.isFinite(angle))return 180;const d=((angle-(-60+60*f.facing))%360+360)%360;return Math.min(d,360-d);}
function endpoint(f,map){let p={q:f.q,r:f.r};for(let i=0;i<f.movement.remaining;i++){p=advanceHex(p,movementHeading(f));if(!boardContains(map,p))return null;}return {...f,...p};}
function positionScore(f,t,map){const end=endpoint(f,map);if(!end)return -10000;const distance=hexDistance(end,t);return -3*Math.abs(distance-1)-bearingError(end,t)/30-f.movement.spent*.3-Math.abs(f.speed)*.15;}
export function aiFighterMovement(o,flight,baseline,{nebula=false}={}){
 const target=nearest(flight,targets(o)),map=MAP_PRESETS[o.mapPreset]??MAP_PRESETS.standard;
 if(!target||!flight.movement)return baseline;
 const initial=positionScore(flight,target,map);
 const candidates=[];
 for(const {action} of fighterMovementOptions(flight)){
  if(!['advance','speed','turn','slide','pivot'].includes(action.type))continue;
  try{
   const next=moveFighter(flight,action,{nebula});
   if(action.type==='speed'&&(next.speed<0||next.speed>8))continue;
   const score=positionScore(next,target,map);
   candidates.push({action,score});
  }catch(e){if(!(e instanceof RangeError))throw e;}
 }
 candidates.sort((a,b)=>b.score-a.score||JSON.stringify(a.action).localeCompare(JSON.stringify(b.action)));
 return candidates[0]?.score>initial+.05?{type:'move',action:candidates[0].action}:baseline;
}
export function aiFighterPivot(o,flight){
 const target=nearest(flight,targets(o));if(!target)return null;
 const initial=bearingError(flight,target),choices=[];
 for(const steps of [-3,-2,-1,1,2,3])try{const f=fighterCombatPivot(flight,steps);choices.push({steps,error:bearingError(f,target)});}catch(e){if(!(e instanceof RangeError))throw e;}
 choices.sort((a,b)=>a.error-b.error||Math.abs(a.steps)-Math.abs(b.steps)||a.steps-b.steps);
 return choices[0]?.error<initial?{type:'fighter-combat-pivot',unitId:flight.id,steps:choices[0].steps}:null;
}
export function aiFighterOrders(o,flights,{validateOrder=()=>true}={}){
 const enemies=targets(o),blockingHexes=enormousBlockingHexes(enemies),orders=[];
 for(const f of flights.filter(x=>x.owner_id===o.actorId&&x.status==='deployed')){
  const data=fighterFlightData(f.flightType),keys=new Set();
  for(const w of fighterWeaponReadiness(data,f,o.turn).filter(w=>w.ready&&!w.snapFire)){
   const key=fighterOrderKey(f,data,w.id);if(keys.has(key))continue;
   const ranked=[...enemies].sort((a,b)=>hexDistance(f,a)-hexDistance(f,b)||a.id.localeCompare(b.id));
   for(const target of ranked){
    try{
     if(!fighterWeaponArc(f,target,bearingDegrees(f,target),w)||!lineOfSight({shooter:f,target,blockingHexes}).clear)continue;
     const order={attackerId:f.id,targetId:target.id,weaponId:w.id};
     if(!validateOrder(order))continue;
     orders.push(order);keys.add(key);break;
    }catch(e){if(!(e instanceof RangeError))throw e;}
   }
  }
 }
 return orders;
}
