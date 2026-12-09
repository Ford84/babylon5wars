// Kitchen Sink 10.1.5.4: internal grapples in the carrier's movement step.
// Escape pods need an intact hangar but do not occupy a fighter/shuttle box.
import {configuredCarrierHull,hasIndependentBays,hangarBayStates,bayFits} from './hangar-bays.mjs';
import {carrierBayOccupants,shuttleBayCraft} from './carrier-bay-operations.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {movementHeading} from './movement-rules.mjs';
import {shuttleBoxes} from './flyer-shuttle.mjs';
import {fighterFlightData,fighterHangarBoxCost} from './fighter-catalog.mjs';
const heading=x=>x.speed===0?null:movementHeading({facing:x.facing,motionFacing:x.motionFacing??x.facing,speed:x.speed});
export function hangarGrappleOptions(s,ship){
 if(!s.operations||s.phase!=='movement'||!ship||ship.kind||ship.withdrawn)return [];
 const t=ship.private_state?.trial;if(!t)return [];
 const hull=configuredCarrierHull(hullProfile(t.libraryId),t.hangarConversions);
 if(!hasIndependentBays(hull))return [];
 const e=effectiveCondition(t,s.turn);if(e.shipDestroyed||e.powerOff||t.jump?.maintaining)return [];
 const bays=hangarBayStates(hull,t,{destroyedSystems:e.destroyedSystems}),occupants=carrierBayOccupants(s,ship);
 const source={...ship,motionFacing:t.movement?.state?.motionFacing??ship.facing};
 const matches=c=>c.q===ship.q&&c.r===ship.r&&Math.abs(c.speed)===Math.abs(ship.speed)&&heading(c)===heading(source);
 const available=b=>b.capacity>0&&!t.powerAllocation?.deactivated?.includes(b.systemId);
 const choices=(c,descriptor)=>bays.filter(b=>available(b)&&(!descriptor||bayFits(hull,b,[...occupants.filter(x=>x.bayId===b.systemId),descriptor]))).map(b=>({craftId:c.id,label:c.label,bayId:b.systemId,kind:c.kind}));
 const shuttles=(s.shuttles??[]).filter(c=>c.status==='deployed'&&(c.derelict===true||c.disabled===true)&&c.damage<shuttleBoxes(c)&&matches(c)&&!c.podAttachment&&!(s.tractorLinks??[]).some(l=>l.targetId===c.id||l.sourceId===c.id));
 const contacts=(s.recoveryObjects??[]).filter(c=>c.status==='adrift'&&matches(c));
 return [...shuttles.flatMap(c=>choices(c,shuttleBayCraft(c))),...contacts.flatMap(c=>c.kind==='escape-pod'?choices(c,null):c.kind==='derelict-fighter'&&fighterHangarBoxCost(fighterFlightData(c.flightType))===1?choices(c,{id:c.id,kind:'fighter',flightType:c.flightType,fighterClass:fighterFlightData(c.flightType).class}):[])];
}
export function recoverHangarGrapple(s,ship,{craftId,bayId}){
 const option=hangarGrappleOptions(s,ship).find(o=>o.craftId===craftId&&o.bayId===bayId);
 if(!option)throw new RangeError('No eligible derelict craft and open compatible hangar bay');
 const contact=(s.recoveryObjects??[]).find(c=>c.id===craftId);
 if(contact){
  Object.assign(contact,{status:contact.kind==='escape-pod'?'recovered':'transferred',recoveredBy:ship.id,recoveredTurn:s.turn,hangarBayId:bayId});
  if(contact.kind==='derelict-fighter'){
   const f={id:contact.id+':salvage',kind:'fighter-flight',label:contact.label,flightType:contact.flightType,owner_id:contact.owner_id,carrierId:ship.id,originalCarrierId:contact.originalCarrierId,hangarBayId:bayId,status:'aboard',q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.private_state.trial.movement?.state?.motionFacing??ship.facing,speed:ship.speed,recoveredTurn:s.turn,hangarInterruptedTurns:0,fighters:[{...structuredClone(contact.fighter??{}),slot:1,damage:contact.damage,derelictRecovered:true,droppedOut:true,pilot:'killed',repairing:false}]};
   delete f.fighters[0].recovery;
   s.fighterFlights??=[];s.fighterFlights.push(f);
  }
 }else{
  const craft=s.shuttles.find(c=>c.id===craftId);
  Object.assign(craft,{status:'captured',capturedBy:ship.id,capturedTurn:s.turn,hangarBayId:bayId});
  s.unitLocks??={};s.unitLocks[craftId]=true;
 }
 s.journal.push({turn:s.turn,phase:s.phase,type:'hangar_grapple_recovered',shipId:ship.id,craftId,bayId,kind:option.kind});
 return contact??s.shuttles.find(c=>c.id===craftId);
}
