import {reviewedShadowFighterCarrier} from './shadow-fighter-bomb-carrier.mjs';
import {campaignFighterPurchase,independentFighterCatalog,newCampaignFighter,validateIndependentFighterRoster,independentMovementCapability,independentAftermath} from './campaign-fighters.mjs';
import {validateFleet,validateFleetPurchaseGroups,fleetEntryPoints} from './fleet-setup.mjs';
import {getBuiltinShip,listBuiltinShips} from './ship-catalog.mjs';
import {restoreCompletedCriticals} from './critical-repair.mjs';
import {shadowRepairForbidden} from './shadow-stage1.mjs';
import {reconcileSpecialistDamage} from './specialist-combat-state.mjs';
import {isCapacitorHull,reconcileCapacitors,reviewedVorlonCapacitorProfile} from './vorlon-power.mjs';
import {hasPhasing} from './shadow-phasing.mjs';
import {isStarbase,systemDamageCapacity} from './starbase-rules.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {hasFirstOneCapability} from './first-one-technology.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {validateCarryover} from './campaign-condition.mjs';
import {transferCampaignFighters} from './campaign-carrier-transfer.mjs';
import {settleCampaignCraft} from './campaign-craft-aftermath.mjs';
import {detectionRank} from './campaign-intelligence.mjs';

// Strategic hexes are not combat coordinates. Temporary legal positions are
// used solely to invoke the existing roster/date/purchase validators.
const members=s=>s.participants.map(p=>({user_id:p.id}));
const entry=(p,ownerId,i)=>({...p,ownerId,q:i,r:0,facing:0,speed:0});
function strip(x){const {ownerId,q,r,facing,speed,...purchase}=x;return purchase;}
const reviewed=new Set(listBuiltinShips().map(h=>h.id));
function lookup(id){return reviewed.has(id)?getBuiltinShip(id):null;}
// Fail at admission rather than allow a ship that cannot survive a second encounter.
// This is a provisional safety boundary, not completion of specialist adapters.
export function campaignHullSupported(h,specialistReady=false,missions=false){
 if(!h?.selectable||!h.automaticCombatReady||h.scenarioOnly||h.chameleonSensors!==undefined)return false;
 if(!isCapacitorHull(h)&&!hasPhasing(h)&&!h.shadowEquipment&&!isStarbase(h)&&!isOrbitalSatellite(h))return true;
 // Ordinary-reactor installations can use the printed recovery ramp.
 if(missions&&(isCapacitorHull(h)||hasPhasing(h)||h.shadowEquipment||h.shadow?.fighterBomb))return false;
 return specialistReady===true&&(!h.shadow?.fighterBomb||reviewedShadowFighterCarrier(h))&&(!isCapacitorHull(h)||reviewedVorlonCapacitorProfile(h));
}
function known(entries,s){for(const x of entries){const h=lookup(x.catalogId);if(!h)throw new RangeError('Choose a reviewed built-in hull');if(!campaignHullSupported(h,s?.definition?.specialistReady===true,s?.definition?.missions===true))throw new RangeError('Campaign adapter not yet supported: '+h.name);if(h.shadow?.fighterBomb&&!s.definition.logistics?.shadowBombLinkPulses)throw new RangeError('Configure Shadow Fighter Bomb link endurance in campaign logistics');}}
function reviewedHull(u){const h=lookup(u.catalogId);if(!h||!h.selectable||!h.automaticCombatReady||u.dataRevision!==(h.dataRevision??null))throw new RangeError('Campaign hull revision unavailable');if(u.condition?.initial!==true)validateCarryover(u.condition,u);return h;}
function strategicCondition(u){
 if(u.condition.initial===true)return null;
 const p=validateCarryover(u.condition,u);
 // Exclude temporary readiness, phase orders and tactical power allocations.
 // No invented conversion of a tactical turn to a strategic pulse.
 return effectiveCondition({libraryId:u.catalogId,condition:p.condition,...p.inventory,advancedSystems:p.advanced},p.sourceTurn+2);
}
function rank(u){if(u.kind==='fighter'||u.condition?.inventory?.osatControlLost===true)return 0;const h=reviewedHull(u),e=strategicCondition(u),ew=Math.max(0,(e?e.sensorStrength:h.sensorStrength??0)-(u.endurancePenalty??0));return ew===0?0:detectionRank({kind:u.kind,ew,base:isStarbase(h),elint:!!h.elint,advanced:hasFirstOneCapability(h,'advancedSensors')});}
export const campaignFleetRules={lookup,fighterCatalog:independentFighterCatalog,fighterPurchase:campaignFighterPurchase,newFighter:newCampaignFighter,validateFighters:validateIndependentFighterRoster,fighterAftermath:independentAftermath,catalog:(specialistReady=false,missions=false)=>listBuiltinShips().filter(h=>campaignHullSupported(lookup(h.id),specialistReady,missions)),stationaryHull:id=>isStarbase(lookup(id))||isOrbitalSatellite(lookup(id)),points:fleetEntryPoints,
 logisticsProfile(u){const h=reviewedHull(u),e=strategicCondition(u)??effectiveCondition({libraryId:u.catalogId},1);return {shipClass:h.class,freeThrust:e.freeThrust,systems:h.scs.systems.map(x=>({id:x.id,kind:x.kind,section:x.section,boxes:systemDamageCapacity(h,x),repairAllowed:!shadowRepairForbidden(h,x)&&!['pilot','tendril'].includes(x.kind)&&!(h.shadow?.fighterBomb&&x.kind==='structure')})),repairSupported:!h.scenarioOnly,serviceOperational:!e.shipDestroyed&&!e.commandDisabled&&!e.powerOff&&!u.enduranceImmobile&&(isStarbase(h)||e.freeThrust>(u.endurancePenalty??0))};},
 repairCriticals(u,ids){const p=validateCarryover(u.condition,u);const before={condition:structuredClone(p.condition),advancedSystems:structuredClone(p.advanced),...structuredClone(p.inventory)},after=structuredClone(before);for(const x of after.condition.repairCriticals??[])if(ids.includes(x.id)){x.completedTurn=p.sourceTurn;x.paid=x.cost;}restoreCompletedCriticals(before,after);p.condition=after.condition;p.advanced=after.advancedSystems;for(const k of Object.keys(p.inventory))p.inventory[k]=after[k];},
 reconcileRepair(u,q){const h=reviewedHull(u),p=validateCarryover(u.condition,u);reconcileRebuiltCampaignMagazines(p,h,q);if(h.shadowEquipment)reconcileSpecialistDamage(h,p.condition.damage,p.sourceTurn+1);if(isCapacitorHull(h)&&p.inventory.vorlonPower)p.inventory.vorlonPower=reconcileCapacitors(h,p.inventory.vorlonPower,p.condition);},detectionRank:rank,destroyed:(ship,turn)=>effectiveCondition(ship.private_state.trial,turn).shipDestroyed,settleCraft:settleCampaignCraft,transferFighters:transferCampaignFighters,
 movementCapability(u){if(u.kind==='fighter')return independentMovementCapability(u);const h=reviewedHull(u);
 const e=strategicCondition(u),mobile=!u.enduranceImmobile&&!isStarbase(h)&&!isOrbitalSatellite(h)&&(!e||!e.shipDestroyed&&e.freeThrust>(u.endurancePenalty??0)&&Object.values(e.thrusterRatings).some(n=>n>0)),elint=!!h.elint&&((e?.sensorStrength??h.sensorStrength??0)>(u.endurancePenalty??0)),shadowRange=rank(u);
 const commerce=h.faction==='Civilian'||h.scs?.systems?.some(s=>s.kind==='cargo')===true;
 return {mobile,jump:mobile&&Number.isFinite(h.jumpDelay)&&h.jumpDelay>0&&(!e||h.scs.systems.some(x=>['jump-engine','phasing-drive'].includes(x.kind)&&!e.destroyedSystems.includes(x.id))),elint,shadowRange,commerce};
 },
 validate(purchases,s,actor){known(purchases,s);const m=members(s);const e=validateFleet(purchases.map((p,i)=>entry(p,actor,i)),m,'standard','free',{ownerId:actor,battleYear:s.definition.year});validateFleetPurchaseGroups(e,m.filter(x=>x.user_id===actor));return e.map(strip);},
 validateCombined(s){const m=members(s);const e=s.units.filter(u=>u.kind==='ship').map((u,i)=>entry(u.purchase,u.ownerId,i%17));known(e,s);const autonomousOwners=m.filter(p=>s.units.some(u=>u.ownerId===p.user_id&&u.kind==='fighter')).map(p=>p.user_id);for(const p of m)validateIndependentFighterRoster(s,p.user_id,s.units.filter(u=>u.ownerId===p.user_id&&u.kind==='fighter').map(u=>u.purchase));try{if(e.length){const v=validateFleet(e,m,'standard','free',{battleYear:s.definition.year,autonomousOwners});validateFleetPurchaseGroups(v,m);}else if(autonomousOwners.length!==m.length)throw new RangeError('Both players need a force');}catch{throw new RangeError('Combined fleets no longer meet campaign deployment restrictions');}}
};

// Facility-rebuilt racks are usable but empty. Destroyed stock is never refunded.
export function reconcileRebuiltCampaignMagazines(p,h,q){
 if(q?.mode!=='facility')return;
 for(const t of q.targets){
  const sys=h.scs.systems.find(x=>x.id===t.id),rack=p.inventory.ballisticLaunchers?.[t.id];
  if(sys&&t.marked>=systemDamageCapacity(h,sys)&&rack?.magazineDestroyed===true){rack.magazineDestroyed=false;rack.stored=0;rack.missileCounts={};rack.chargedTurns=0;rack.online=false;delete rack.committedTurn;}
 }
}
