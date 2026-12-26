import {jumpFormationDirection,jumpPointAllowsEntry,oppositeJumpEnvironment} from './jump-direction.mjs';
import {advancedJumpDetonationRisk} from './advanced-jump-recharge.mjs';
import {isShadowFighter} from './shadow-fighter-bombs.mjs';
import {recordVortexTransit} from './shadow-vortex-battle.mjs';
import {shadowPhaseAvailability} from './shadow-phase-battle.mjs';
import {hasPhasing,phaseRestrictions} from './shadow-phasing.mjs';
import {isCapacitorHull,vorlonJumpCost,payVorlonJump,capacitorCharge,jumpPointRange,jumpPointMayMaintain} from './vorlon-power.mjs';
import {thresholdExplanation} from './roll-presentation.mjs';
import {attachedPod} from './breaching-pod-battle.mjs';
import {sourceGrapple,targetGrapples,leaveWithGrapples} from './grappling-claw-battle.mjs';
import {crewQuality,crewJumpDelay} from './crew-rules.mjs';
import {scopedDice} from './dice.mjs';
import {tractorTargetLink,tractorSourceLink} from './battle-tractors.mjs';
import {hullProfile,hullSystems} from './vorchar.mjs';
import {hexDistance} from './phases.mjs';
import {advanceHex} from './movement-rules.mjs';
import {DEFAULT_MAP_ENVIRONMENT} from './map-environment.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {fighterFlightStatus} from './centauri-combat-data.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {chameleonDisguised} from './chameleon-sensors.mjs';
import {observeCSSJump} from './battle-chameleon.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {jumpPlacementAllowed,recordJumpApproach,jumpApproach} from './jump-point-placement.mjs';

import {failBattle as fail,recordBattleEvent as log} from './battle-state-access.mjs';
export const jumpDestination=oppositeJumpEnvironment;
export function jumpAvailability(s,ship){
 const t=ship.private_state.trial,e=effectiveCondition(t,s.turn),j=t.jump||{readyTurn:1};
 if(hasPhasing(hullProfile(t.libraryId)))return shadowPhaseAvailability(s,ship);
 if(!hullProfile(t.libraryId)?.jumpDelay){
  const installed=hullProfile(t.libraryId)?.scs?.systems?.some(system=>system.kind==='jump-engine');
  return {ready:false,reasons:[installed?'Jump Engine Delay Unspecified':'No Jump Engine'],risk:0};
 }
 const reasons=[];
 const hull=hullProfile(t.libraryId),engine=hullSystems(t.libraryId).find(x=>x.kind==='jump-engine');
 if(!engine)return {ready:false,reasons:['No Jump Engine'],risk:0};
 if(isCapacitorHull(hull)){try{const cost=vorlonJumpCost(hull,t,s.turn);if(capacitorCharge(t.vorlonPower)<cost||t.powerAllocation?.unusedPower<cost)reasons.push('Insufficient stored capacitor power');}catch(err){reasons.push(err.message);}}
 if(e.shipDestroyed||ship.withdrawn)reasons.push('Ship Unavailable');
 if(e.powerOff||t.powerAllocation?.deactivated?.includes(engine.id)||e.burstPower?.forced?.includes(engine.id))reasons.push('Jump Engine Unpowered');
 if(e.destroyedSystems.includes(engine.id))reasons.push('Jump Engine Destroyed');
 if(e.shadowCloud?.drainJumpDrive)reasons.push('Energy Damping Field drains the jump engine');
 if(j.readyTurn>s.turn)reasons.push('Recharging Until Turn '+j.readyTurn);
 if(s.jumpPoints?.some(p=>p.shipId===ship.id&&p.status!=='closed'))reasons.push('Jump Point Already Open');
 return {ready:!reasons.length,reasons,risk:advancedJumpDetonationRisk(t.condition.damage.tracks[engine.id]?.marked??0,engine.boxes,isCapacitorHull(hull)?j.extraRechargePoints??0:0)};
}
export function jumpCheck(s,ship,die){
 const t=ship.private_state.trial,engine=hullSystems(t.libraryId).find(x=>x.kind==='jump-engine');
 if(!engine)fail('No Jump Engine');
 const marked=t.condition.damage.tracks[engine.id]?.marked??0,boxes=engine.boxes,risk=advancedJumpDetonationRisk(marked,boxes,isCapacitorHull(hullProfile(t.libraryId))?t.jump?.extraRechargePoints??0:0);
 if(!risk)return null;
 if(t.jump?.lastCheck?.turn===s.turn){const {roll,risk,exploded}=t.jump.lastCheck;return {roll,risk,exploded};}
 const roll=scopedDice(die,{actorId:ship.owner_id,unitId:ship.id,label:'Jump Engine Check',...(chameleonDisguised(t.chameleon)?{privateTo:ship.owner_id}:{}),presentation:thresholdExplanation({title:'Jump Engine Check Results',threshold:risk,lines:[marked+' Of '+boxes+' Jump Engine Boxes Damaged',...((t.jump?.extraRechargePoints??0)>1?['Extra Recharge Points: '+t.jump.extraRechargePoints]:[]),'Explosion Risk: '+risk+'%'],success:'Engine Explodes; Ship Destroyed',failure:'Engine Survives'})})(100),exploded=roll<=risk,result={roll,risk,exploded};
 ship.private_state.trial.jump.lastCheck={turn:s.turn,...result};
 if(exploded){ship.private_state.trial.condition.damage.shipDestroyed=true;for(const p of s.jumpPoints.filter(p=>p.shipId===ship.id&&p.status!=='closed'))p.forcedClose=true;}
 log(s,'jump_engine_check',{shipId:ship.id,...result});return result;
}
export function openJumpPoint(s,ship,{q,r,facing,reverse=false},die){
 const direction=jumpFormationDirection(s.mapEnvironment??DEFAULT_MAP_ENVIRONMENT,reverse);
 if(reverse&&s.dimensionalBoard&&!s.linkedReverseFormation)fail('Reverse jump points require a linked entrance coordinator; unavailable in this dimensional trial');
 if(hasPhasing(hullProfile(ship.private_state.trial.libraryId)))fail('Phasing Drives do not create jump points');
 const a=jumpAvailability(s,ship),bounds=MAP_PRESETS[s.mapPreset];
 if(!a.ready)fail(a.reasons.join('; '));
 if(![q,r,facing].every(Number.isInteger)||facing<0||facing>5||!boardContains(bounds,{q,r})||hexDistance(ship,{q,r})>jumpPointRange(hullProfile(ship.private_state.trial.libraryId)))fail(jumpPointRange(hullProfile(ship.private_state.trial.libraryId))===4?'Choose a jump-point hex within four hexes and an entry side':'Choose a jump-point hex within the permitted range and an entry side');
 if(s.jumpPoints.some(p=>p.status!=='closed'&&p.q===q&&p.r===r))fail('A jump point already occupies that hex');
 const enormous=s.ships.filter(u=>!u.withdrawn&&!u.private_state?.trial?.condition?.damage?.shipDestroyed&&hullProfile(u.private_state?.trial?.libraryId??u.public_state?.libraryId)?.class==='enormous');
 if(!jumpPlacementAllowed({bounds,ship,range:jumpPointRange(hullProfile(ship.private_state.trial.libraryId)),point:{q,r},points:s.jumpPoints,hazards:[...(s.scenario?.terrainHazards??[]),...(s.scenario?.planetCracker?.objects??[])],enormous}))fail('Jump point formation is unavailable in that hex');
 const t=ship.private_state.trial,hull=hullProfile(t.libraryId);if(isCapacitorHull(hull)){const cost=vorlonJumpCost(hull,t,s.turn);Object.assign(t,payVorlonJump(hull,t,s.turn));t.powerAllocation={...t.powerAllocation,unusedPower:t.powerAllocation.unusedPower-cost};}
 const check=jumpCheck(s,ship,die);if(check?.exploded)return check;
 const p={id:ship.id+'-jump-'+s.turn,kind:'jump-point',shipId:ship.id,owner_id:ship.owner_id,label:ship.label+(reverse?' · Reverse Jump Point · Exit Only':' · Jump Point'),generatorLabel:ship.label,q,r,facing,openedTurn:s.turn,activeTurn:s.turn+1,status:'forming',...direction};s.jumpPoints.push(p);observeCSSJump(s,ship,p,'open',hullProfile);log(s,'jump_point_opened',{shipId:ship.id,point:{...p}});return check;
}
export function checkPointRange(s,ship){for(const p of s.jumpPoints||[])if(p.shipId===ship.id&&p.status!=='closed'&&hexDistance(ship,p)>jumpPointRange(hullProfile(ship.private_state.trial.libraryId)))p.forcedClose=true;}
export function noteEntry(s,unit,from){recordJumpApproach(s,unit,from);}
export function entryOptions(s,unit){if(!unit||unit.withdrawn||unit.escaped||unit.terrainLanded||unit.private_state?.trial?.condition?.damage?.shipDestroyed)return [];if(['shuttle','fighter-flight'].includes(unit.kind)){if(unit.status!=='deployed'||unit.kind==='fighter-flight'&&fighterFlightStatus(unit).activeCount===0)return [];}else if(unit.private_state?.trial){const hull=hullProfile(unit.private_state.trial.libraryId);if(hull&&(isStarbase(hull)||isOrbitalSatellite(hull)))return [];}if(isShadowFighter(unit))return [];if(phaseRestrictions(unit.private_state?.trial?.condition?.damage,s.turn).mode||unit.private_state?.trial?.condition?.damage?.shadowRescue)return [];if(attachedPod(unit))return [];if(sourceGrapple(s,unit.id))return [];if(tractorSourceLink(s,unit.id)||tractorTargetLink(s,unit.id))return [];return (s.jumpPoints||[]).filter(p=>(!s.dimensionalBoard||p.linkedProjection===true&&!['shuttle','fighter-flight'].includes(unit.kind)&&unit.private_state?.trial?.dimensionalTransitionTurn!==s.turn&&![...(s.shuttles??[]),...(s.fighterFlights??[])].some(c=>c.carrierId===unit.id&&c.status==='deployed')&&!unit.private_state?.trial?.autonomousShuttleOperation&&!unit.private_state?.trial?.fighterHangarOperations?.length)&&jumpPointAllowsEntry(p,s.mapEnvironment??DEFAULT_MAP_ENVIRONMENT,s.turn)&&p.q===unit.q&&p.r===unit.r&&(()=>{const from=jumpApproach(s,unit),edge=advanceHex(p,p.facing);return from&&from.q===edge.q&&from.r===edge.r;})());}
export function enterJump(s,unit,id){
 if(!unit)fail('No active unit to enter a jump point');
 if(tractorSourceLink(s,unit.id)||tractorTargetLink(s,unit.id))fail('Release tractor before jump entry');
 const p=entryOptions(s,unit).find(p=>p.id===id);if(!p)fail('Enter an active jump point through its marked entry side');
 if(s.dimensionalBoard&&p.linkedProjection){s.linkedJumpTransits??=[];if(s.linkedJumpTransits.some(x=>x.unitId===unit.id&&x.turn===s.turn))fail('Duplicate linked jump transit');s.linkedJumpTransits.push({unitId:unit.id,pointId:p.id,turn:s.turn});}
 const pending=p.fixedGate?false:recordVortexTransit(s,unit,p);
 if(unit.kind==='shuttle'||unit.kind==='fighter-flight'){unit.status='escaped';unit.escaped=!pending;}else{unit.withdrawn=true;unit.escaped=!pending;}
 s.unitLocks??={};s.unitLocks[unit.id]=true;
 unit.escapedTo=p.destinationEnvironment??jumpDestination(s.mapEnvironment);if(targetGrapples(s,unit.id).length)leaveWithGrapples(s,unit);
 if(unit.movement)unit.movement.remaining=0;
 if(unit.private_state?.trial.movement)unit.private_state.trial.movement.state.remaining=0;
 const own=s.jumpPoints.find(p=>p.shipId===unit.id&&p.status!=='closed');if(own)own.forcedClose=true;
 log(s,'unit_entered_jump_point',{shipId:unit.id,pointId:p.id,destinationEnvironment:unit.escapedTo});
}
// A generator losing its vortex does not eject or kill units already in transit.
// Ordinary collapse is at closure; a disruptor hit stops new entries immediately.
export function jumpClosureReason(s,p){
 if(!p||p.status==='closed')return 'Already Closed';
 if(p.fixedGate)return null;
 if(p.linkedProjection||p.reinforcementArrival)return p.disrupted?'Vortex Disrupted':null;
 if(p.disrupted)return 'Vortex Disrupted';
 const ship=s.ships.find(x=>x.id===p.shipId);
 if(!ship?.private_state?.trial)return 'Generator Unavailable';
 const t=ship.private_state.trial,hull=hullProfile(t.libraryId),e=effectiveCondition(t,s.turn),engine=hullSystems(t.libraryId).find(x=>x.kind==='jump-engine');
 if(ship.withdrawn||ship.escaped||e.shipDestroyed)return 'Generator Unavailable';
 if(!engine||e.destroyedSystems.includes(engine.id))return 'Jump Engine Destroyed';
 if(e.powerOff||t.jump?.powered===false||t.powerAllocation?.turn===s.turn&&t.powerAllocation.deactivated?.includes(engine.id)||e.shadowCloud?.drainJumpDrive)return 'Jump Engine Unpowered';
 if(p.forcedClose||hexDistance(ship,p)>jumpPointRange(hull))return 'Generator Left Formation Range Or Entered A Vortex';
 if(p.status==='open'&&p.activeTurn<=s.turn&&!jumpPointMayMaintain(hull,t,s.turn,p.activeTurn))return isCapacitorHull(hull)?'Autonomous Vorlon Cannot Maintain':'Maximum Four Usable Turns';
 return null;
}
export function closePoint(s,p,reason='Voluntary Closure'){
 if(!p||p.fixedGate||p.status==='closed')return false;
 p.status='closed';p.closedTurn=s.turn;p.closeReason=reason;
 const ship=s.ships.find(x=>x.id===p.shipId),t=ship?.private_state?.trial;
 let readyTurn=null;
 if(t){const hull=hullProfile(t.libraryId);readyTurn=s.turn+crewJumpDelay(hull.jumpDelay,crewQuality(hull));t.jump??={};t.jump.readyTurn=readyTurn;t.jump.maintaining=false;delete t.jump.extraRechargePoints;delete t.jump.extraRechargeTurn;observeCSSJump(s,ship,p,'close',hullProfile);}
 log(s,'jump_point_closed',{shipId:p.shipId,pointId:p.id,readyTurn,reason});return true;
}
export function settleJumpClosure(s){
 for(const p of s.jumpPoints??[]){
  if(p.status==='closed'||p.fixedGate||p.reinforcementArrival||p.linkedProjection)continue;
  const reason=jumpClosureReason(s,p);
  if(reason){closePoint(s,p,reason);continue;}
  if(p.status==='forming'){p.status='open';log(s,'jump_point_activated',{pointId:p.id,shipId:p.shipId,activeTurn:p.activeTurn});}
 }
}
export function checkMaintainedJump(s,ship,die){
 const p=s.jumpPoints?.find(x=>x.shipId===ship.id&&x.status==='open'&&x.activeTurn<=s.turn);
 if(!p||!ship.private_state.trial.jump?.maintaining)return null;
 // Reaching the last permitted usable turn does not cancel that turn's check.
 const t=ship.private_state.trial,e=effectiveCondition(t,s.turn),hull=hullProfile(t.libraryId),engine=hullSystems(t.libraryId).find(x=>x.kind==='jump-engine');
 if(!engine||e.shipDestroyed||ship.withdrawn||e.powerOff||e.destroyedSystems.includes(engine.id)||t.jump.powered===false||t.powerAllocation?.deactivated?.includes(engine.id)||e.shadowCloud?.drainJumpDrive||p.disrupted)return null;
 return jumpCheck(s,ship,die);
}
export function vortexClosure(s,ship,maintain){
 if(typeof maintain!=='boolean')fail('Choose whether to maintain the jump point');
 const p=s.jumpPoints.find(p=>p.shipId===ship.id&&p.status==='open'&&p.activeTurn<=s.turn);if(!p)fail('No active jump point');
 const reason=jumpClosureReason(s,p);
 if(maintain&&reason)fail('This jump point must close: '+reason);
 if(maintain){observeCSSJump(s,ship,p,'maintain',hullProfile);ship.private_state.trial.jump.maintaining=true;log(s,'jump_point_maintained',{shipId:ship.id,pointId:p.id,nextTurn:s.turn+1});}
 else closePoint(s,p,reason??'Voluntary Closure');
}
