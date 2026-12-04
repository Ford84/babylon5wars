// Kitchen Sink 10.1.5.4: internal hangar grapple during the ship's own movement.
// The rule is distinct from powered tractor beams and offensive grappling claws.
// Only explicitly derelict/disabled independent shuttle units are represented here;
// abstract fighter dropouts, resisting pilots and escape pods are not silently converted.
import {configuredCarrierHull,hasIndependentBays,hangarBayStates,bayFits} from './hangar-bays.mjs';
import {carrierBayOccupants,shuttleBayCraft} from './carrier-bay-operations.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {movementHeading} from './movement-rules.mjs';
import {shuttleBoxes} from './flyer-shuttle.mjs';
const heading=x=>x.speed===0?null:movementHeading({facing:x.facing,motionFacing:x.motionFacing??x.facing,speed:x.speed});
export function hangarGrappleOptions(s,ship){
 if(!s.operations||s.phase!=='movement'||!ship||ship.kind||ship.withdrawn)return [];
 const t=ship.private_state?.trial;if(!t)return [];
 const hull=configuredCarrierHull(hullProfile(t.libraryId),t.hangarConversions);
 if(!hasIndependentBays(hull))return [];
 const e=effectiveCondition(t,s.turn);if(e.shipDestroyed||e.powerOff||t.jump?.maintaining)return [];
 const bays=hangarBayStates(hull,t,{destroyedSystems:e.destroyedSystems}),occupants=carrierBayOccupants(s,ship);
 const source={...ship,motionFacing:t.movement?.state?.motionFacing??ship.facing};
 return (s.shuttles??[]).filter(c=>c.status==='deployed'&&(c.derelict===true||c.disabled===true)&&c.damage<shuttleBoxes(c)&&c.q===ship.q&&c.r===ship.r&&Math.abs(c.speed)===Math.abs(ship.speed)&&heading(c)===heading(source)&&!c.podAttachment&&!(s.tractorLinks??[]).some(l=>l.targetId===c.id||l.sourceId===c.id)).flatMap(c=>bays.filter(b=>b.capacity>0&&!t.powerAllocation?.deactivated?.includes(b.systemId)&&bayFits(hull,b,[...occupants.filter(x=>x.bayId===b.systemId),shuttleBayCraft(c)])).map(b=>({craftId:c.id,label:c.label,bayId:b.systemId})));
}
export function recoverHangarGrapple(s,ship,{craftId,bayId}){
 if(!hangarGrappleOptions(s,ship).some(o=>o.craftId===craftId&&o.bayId===bayId))throw new RangeError('No eligible derelict craft and open compatible hangar bay');
 const craft=s.shuttles.find(c=>c.id===craftId);
 // Keep original ownership and damage. Disabled craft stay captured, never auto-reactivated.
 Object.assign(craft,{status:'captured',capturedBy:ship.id,capturedTurn:s.turn,hangarBayId:bayId});
 s.unitLocks??={};s.unitLocks[craftId]=true;
 s.journal.push({turn:s.turn,phase:s.phase,type:'hangar_grapple_recovered',shipId:ship.id,craftId,bayId});
 return craft;
}
