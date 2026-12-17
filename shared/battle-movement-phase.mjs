import {isShadowOutpost} from './shadow-outpost.mjs';
import {resolveWhirlpoolDrift} from './battle-hyperspace-whirlpool.mjs';
import {terrainUnitProfile} from './terrain-unit-profile.mjs';
import {isCapacitorHull,settleVorlonMovement} from './vorlon-power.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {isLightCombatVessel,engineSystem} from './lcv-rules.mjs';
import {driftRecoveryObjects} from './recovery-objects.mjs';
import {attachedPod,refreshPods} from './breaching-pod-battle.mjs';
import {refreshGrapples,sourceGrapple,followGrapples} from './grappling-claw-battle.mjs';
import {crewFor,crewTurnDelay} from './crew-rules.mjs';
import {tractorTargetLink,tractorSourceLink,breakTractorByThrust,releaseTractorForCondition,movementHull} from './battle-tractors.mjs';
import {beginSustainedMovement,sampleSustainedMovement} from './sustained-movement-history.mjs';
import {projectTrial,rollDie} from './ship-condition.mjs';
import {beginHyperspaceCurrent,currentMotion,hyperspaceCurrentForUnit} from './hyperspace-currents.mjs';
import {vorchanTurnDelayAtSpeed,turnChartDivisor} from './staged-movement.mjs';
import {adjustTurnDelay} from './speed-integration.mjs';
import {hullSystems,hullProfile} from './vorchar.mjs';
import {thrusterGroups} from './manoeuvre-thrusters.mjs';
import {speedThrusterSection} from './advanced-movement.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from './vorchan-trial-library.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
import {activeShuttles,activeFighterFlights,newShuttleMovement,newFighterMovement} from './vorchan-operations.mjs';
import {newStagedMovement} from './staged-movement.mjs';
import {orientationAtMovementStart,normaliseHaltedPivot} from './orientation-stage.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {unreliableTurnEffects} from './unreliable-systems.mjs';
import {environmentalResistance} from './terrain-hazards.mjs';
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
export function initialiseMovementPhase(s,{next,checkVictory,die=rollDie}){
 refreshGrapples(s);next(s,'movement');
 const current=beginHyperspaceCurrent(s,die);
 if(s.operations)driftRecoveryObjects(s,current);
 beginSustainedMovement(s);
 const beforeGrappleMovement=new Map(s.ships.map(x=>[x.id,structuredClone(x)]));
 for(const ship of s.ships.filter(x=>live(x,s.turn))){
  const t=trial(ship),old=t.movement?.state;
  const powerHull=hullProfile(t.libraryId);if(isCapacitorHull(powerHull))Object.assign(t,settleVorlonMovement(powerHull,t,s.turn));
  t.terrainNebulaTurn=s.scenario?.terrainType==='nebula'&&!environmentalResistance(powerHull)?s.turn:null;
  const base=isStarbase(hullProfile(t.libraryId)),immobile=base||isShadowOutpost(powerHull)||isOrbitalSatellite(hullProfile(t.libraryId));
  if(base||isShadowOutpost(powerHull)||immobile&&!t.osatTowed)ship.speed=0;
  const unitCurrent=hyperspaceCurrentForUnit(current,powerHull);
  if(unitCurrent&&!immobile)t.hyperspaceCurrent=unitCurrent;
  const haltRotation=t.condition.damage.shadowTelepathy?.turn===s.turn&&t.condition.damage.shadowTelepathy.haltRotation||t.shadowTelepathControl?.turn===s.turn&&t.shadowTelepathControl.straightLineOnly;
  const state=old?{...(haltRotation?{...old,turn:s.turn}:orientationAtMovementStart({...old,turn:s.turn-1},s.turn)),q:ship.q,r:ship.r,speed:ship.speed,remaining:Math.abs(ship.speed),moved:0,thrustSpent:0,started:false,history:[],slideDirection:null,normalSinceSlide:true,version:0}:newStagedMovement(ship);
  if(current&&!immobile){const previousSpeed=state.speed;Object.assign(state,currentMotion(state,unitCurrent));state.remaining=Math.abs(state.speed);
   if(previousSpeed!==state.speed&&state.turnDelayRemaining>0){const hull=movementHull(t)||LIB,delay=crewTurnDelay(vorchanTurnDelayAtSpeed(state.speed,hull.turnDelay,turnChartDivisor(hull,'turnDelay',3)),state.speed,hull);state.turnDelayRemaining=adjustTurnDelay({oldRequired:state.turnDelayOriginal??state.turnDelayRemaining,hexesSinceTurn:state.hexesSinceTurn??0,newRequired:delay}).remaining;state.turnDelayOriginal=delay;}
  }
  if(!haltRotation)Object.assign(state,normaliseHaltedPivot(state));state.turn=s.turn;ship.facing=state.facing;ship.speed=state.speed;state.remaining=Math.abs(state.speed);
  t.movement={turn:s.turn,purchasedThrust:t.powerAllocation.purchasedThrust,engineThrustSpent:0,thrusterLedger:{},state};
  const e=effectiveCondition(t,s.turn);
  if(t.terrainNebulaTurn===s.turn)e.thrusterRatings=Object.fromEntries(Object.entries(e.thrusterRatings).map(([id,rating])=>[id,Math.max(0,rating-1)]));
  if(e.engineShort==='runaway'&&!e.powerOff&&!sourceGrapple(s,ship.id)&&t.grappleMovement?.canManoeuvre!==false){
   if(tractorTargetLink(s,ship.id))breakTractorByThrust(s,ship.id);
   if(tractorSourceLink(s,ship.id))releaseTractorForCondition(s,ship.id);
   const hull=movementHull(t)||LIB,engine=engineSystem(hull);
   const thrust=Math.max(0,(engine?.iconValue??10)+crewFor(hull).freeThrust-t.condition.effects.engineLoss-unreliableTurnEffects(t,s.turn).engineLoss-(e.marineHavoc?.thrust??0)),groups=thrusterGroups(t.libraryId),section=hull.graviticDrive?speedThrusterSection(state,1,{graviticDrive:true}):'aft',main=groups[section].filter(id=>e.thrusterRatings[id]>0);
   if(isLightCombatVessel(hull)&&!e.destroyedSystems.includes(engine.id)){
    ship.speed+=Math.floor(thrust/hull.accelerationCost);state.speed=ship.speed;state.remaining=Math.abs(ship.speed);t.movement.engineThrustSpent=thrust;state.thrustSpent=thrust;state.started=true;record(s,'forced_acceleration',{shipId:ship.id,thrust,speed:ship.speed});
   }else if(main.length){
    if(state.extendedTurn||!hull.graviticDrive&&(state.pivotActive||state.pivotInProgress)){const d=t.condition.damage.tracks.primary_structure;d.marked=Math.min(hullSystems(t.libraryId).find(system=>system.id==='primary_structure').boxes,d.marked+thrust);}
    else{ship.speed+=Math.floor(thrust/hull.accelerationCost);state.speed=ship.speed;state.remaining=Math.abs(ship.speed);}
    const ledger=Object.fromEntries(Object.entries(e.thrusterRatings).map(([id,rating])=>[id,{rating,used:0}]));
    for(let i=0;i<thrust;i++)ledger[main[i%main.length]].used++;
    t.movement.thrusterLedger=ledger;t.movement.engineThrustSpent=thrust;state.thrustSpent=thrust;state.started=true;
    record(s,'forced_acceleration',{shipId:ship.id,thrust,speed:ship.speed});
   }else{t.movement.engineThrustSpent=thrust;state.thrustSpent=thrust;state.started=true;record(s,'forced_acceleration',{shipId:ship.id,thrust,speed:ship.speed,noOperationalMainThrusters:true});}
   if(state.extendedTurn){record(s,'extended_turn_forced_cancel',{shipId:ship.id,forfeitedThrust:state.extendedTurn.initialThrust,reason:'Runaway engine prevents completing the extended turn'});state.extendedTurn=null;}
  }
  if(!Object.keys(t.movement.thrusterLedger).length)t.movement.thrusterLedger=Object.fromEntries(Object.entries(e.thrusterRatings).map(([id,rating])=>[id,{rating,used:0}]));
  if(sourceGrapple(s,ship.id)){state.remaining=0;state.extendedTurn=null;}
  ship.private_state.trial=projectTrial(t,s.turn);
 }
 if(s.operations){for(const x of activeShuttles(s)){const c=attachedPod(x)?null:hyperspaceCurrentForUnit(current,terrainUnitProfile(x));if(c)Object.assign(x,currentMotion(x,c),{hyperspaceCurrent:c});newShuttleMovement(x,s.turn);if(attachedPod(x)){x.movement.remaining=0;x.movement.started=true;x.movement.extendedTurn=null;}if(tractorTargetLink(s,x.id)?.kind==='capture'){const source=s.ships.find(ship=>ship.id===tractorTargetLink(s,x.id).sourceId);if(current&&source){x.speed=source.speed;x.motionFacing=trial(source).movement?.state.motionFacing??source.facing;}x.movement.remaining=0;x.movement.started=true;x.movement.extendedTurn=null;}}for(const x of activeFighterFlights(s)){const c=hyperspaceCurrentForUnit(current,fighterFlightData(x.flightType));if(c)Object.assign(x,currentMotion(x,c),{hyperspaceCurrent:c});newFighterMovement(x,s.turn);if(tractorTargetLink(s,x.id)?.kind==='capture'){const source=s.ships.find(ship=>ship.id===tractorTargetLink(s,x.id).sourceId);if(source){x.speed=source.speed;x.motionFacing=trial(source).movement?.state.motionFacing??source.facing;}x.movement.remaining=0;x.movement.started=true;x.movement.extendedTurn=null;}}}
 for(const ship of s.ships)if(ship.private_state?.trial?.grappleMovement)followGrapples(s,beforeGrappleMovement.get(ship.id),ship);
 if(!resolveWhirlpoolDrift(s,'before',die))return;
 finishMovementStart(s,checkVictory);
}
export function finishMovementStart(s,checkVictory){refreshPods(s);sampleSustainedMovement(s);checkVictory(s);}
