// Compendium printed p92: target one fighter, never its entire flight.
// Virtual per-slot choices are pure; split only after an accepted tractor link.
import {fighterFlightData,fighterHangarBoxCost,fighterAllowedInHangar} from './fighter-catalog.mjs';
import {fighterFlightStatus} from './centauri-combat-data.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {fighterWeaponOptions} from './fighter-weapons.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
export const fighterCaptureId=(id,slot)=>JSON.stringify(['tractor-fighter',id,slot]);
export const capturedFighter=f=>f?.kind==='fighter-flight'&&f.status==='captured';
export function ordinaryTractorFighter(f){
 if(f?.kind!=='fighter-flight'||!f.flightType)return false;
 const d=fighterFlightData(f.flightType);
 return fighterHangarBoxCost(d)===1&&!d.specialRules?.individualCombat&&!['Vorlon Empire','Vorlons','Shadows'].includes(d.faction)&&!d.ammunitionWeapon?.snapFire&&fighterWeaponOptions(d).every(w=>!w.shotSlots&&!w.snapFire&&Number.isSafeInteger(w.guns)&&w.guns>0&&(w.guns===1||w.linked)&&(/^\d+d\d+([+-]\d+)?$/i.test(w.damage)||Number.isSafeInteger(w.fixedDamage)));
}
export function tractorFighterTargets(s){
 return (s.fighterFlights??[]).flatMap(f=>{
  if(f.status!=='deployed'||f.withdrawn||f.terrainLanded||f.escapedTurn===s.turn||!ordinaryTractorFighter(f)||f.tractorHeld)return [];
  return fighterFlightStatus(f).activeSlots.map(slot=>({...f,id:fighterCaptureId(f.id,slot),label:(f.label??f.id)+' · Fighter '+slot,tractorOriginalFlight:f.id,tractorSlot:slot,tractorThrust:fighterOperationalStats(f).freeThrust,fighters:f.fighters.filter(x=>x.slot===slot)}));
 });
}
export function detachTractorFighter(s,target){
 if(!target.tractorOriginalFlight)return target;
 const f=s.fighterFlights.find(x=>x.id===target.tractorOriginalFlight),slot=target.tractorSlot;
 check(f?.status==='deployed'&&fighterFlightStatus(f).activeSlots.includes(slot)&&!s.fighterFlights.some(x=>x.id===target.id),'Fighter no longer available');
 const craft=f.fighters.find(x=>x.slot===slot),root=f.partialFlightRoot??f.id;
 const detached={...structuredClone(f),id:target.id,label:target.label,partialFlightRoot:root,fighters:[structuredClone(craft)],tractorHeld:true};
 f.partialFlightRoot=root;f.fighters=f.fighters.filter(x=>x.slot!==slot);
 if(!fighterFlightStatus(f).activeCount)f.status=f.fighters.some(x=>x.droppedOut&&!x.destroyed)?'dropped-out':'disbanded';
 s.fighterFlights.push(detached);
 s.lastHexEntry??={};if(Object.hasOwn(s.lastHexEntry,f.id))s.lastHexEntry[detached.id]=s.lastHexEntry[f.id];
 s.approaches??={};if(s.approaches[f.id])s.approaches[detached.id]=structuredClone(s.approaches[f.id]);
 return detached;
}
export const friendlyFighterReturn=(carrier,f,link)=>link?.willing&&f.owner_id===carrier.owner_id;
export function tractorFighterBayCraft(f,carrier,link){
 const d=fighterFlightData(f.flightType);
 return {id:f.id,label:f.label,kind:friendlyFighterReturn(carrier,f,link)?'fighter':'prisoner',flightType:f.flightType,fighterClass:d.class,bayId:f.hangarBayId};
}
export const canReturnFighter=(h,f)=>fighterAllowedInHangar(h,fighterFlightData(f.flightType));
export function destroyCapturedFighter(f){const d=fighterFlightData(f.flightType);for(const x of f.fighters){x.destroyed=true;x.damage=d.structureBoxes;}f.status='destroyed';delete f.resistingPilot;}
