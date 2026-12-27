import {hexDistance} from './phases.mjs';
import {fixedGateActivationAllowed,fixedGateLimits,resolveFixedGateRequests} from './fixed-jump-gate-rules.mjs';
import {launchSurfaceCraft} from './terrain-surface.mjs';
import {hasFighterBombCarrier} from './shadow-fighter-bombs.mjs';
import {applyShadowFighterRecovery} from './shadow-fighter-bomb-battle.mjs';
import {announceShadowPhase} from './shadow-phase-battle.mjs';
import {hasPhasing} from './shadow-phasing.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {hullProfile as baseHull} from './hull-registry.mjs';
import {hullProfile} from './hull-registry.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {currentMover,applyHangar,openJumpPoint,enterJump,vortexClosure,checkMaintainedJump} from './vorchan-operations.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {revealForObservedHangar} from './battle-chameleon.mjs';
const fail=m=>{throw new RangeError(m)};
const int=(n,min=0)=>Number.isInteger(n)&&n>=min;
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const members=s=>[...new Set(s.ships.filter(x=>live(x,s.turn)).map(x=>x.owner_id))];
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
export function handleOperations(s,playerId,command,die,{ship,t,e,lock},context){
 const {checkVictory,next,startMovement,completeTurn}=context;
 if(command.type==='jump'&&s.phase==='jump_formation'&&s.operations){
  if(typeof command.open!=='boolean')fail('Choose whether to open a jump point');
  if(command.reverse!==undefined&&(typeof command.reverse!=='boolean'||!command.open||hasPhasing(hullProfile(t.libraryId))))fail('Reverse direction is only an ordinary jump point formation option');
  if(['sourceEnvironment','destinationEnvironment','generatorEnvironment','endpointEnvironment','vortexRole','linkedProjection','reverseEntrance','linkedReverseFormation'].some(k=>Object.hasOwn(command,k)))fail('Jump direction and endpoint ownership are server determined');
  let gateRequest;
  if(command.fixedGateRequest!==undefined){
   const request=command.fixedGateRequest,point=s.jumpPoints?.find(p=>p.fixedGate&&p.id===request?.pointId);
   if(command.open||!point||!fixedGateActivationAllowed(point,s.turn,hexDistance(ship,point))||!Number.isInteger(request.duration)||request.duration<1||request.duration>fixedGateLimits(point.condition).duration)fail('Fixed gate activation is unavailable');
   gateRequest={pointId:point.id,shipId:ship.id,ownerId:playerId,distance:hexDistance(ship,point),duration:request.duration};
  }
  if(hasPhasing(hullProfile(t.libraryId)))announceShadowPhase(s,ship,command,die);
  else if(command.open)openJumpPoint(s,ship,command,die);
  else checkMaintainedJump(s,ship,die);
  if(gateRequest)(s.fixedGateRequests??=[]).push(gateRequest);
  lock();if(!checkVictory(s)&&members(s).every(p=>s.locks[p])){
   for(const point of s.jumpPoints??[]){
    if(!point.fixedGate)continue;
    const requests=(s.fixedGateRequests??[]).filter(r=>r.pointId===point.id&&s.ships.some(u=>u.id===r.shipId&&live(u,s.turn)));
    const winner=resolveFixedGateRequests(point,s.turn,requests,()=>die(20),die);
    if(winner)record(s,'fixed_gate_activated',{pointId:point.id,shipId:winner.shipId,ownerId:winner.ownerId,duration:winner.duration});
   }
   s.fixedGateRequests=[];
   startMovement(s,die);
  }
 }else if(command.type==='vortex'&&s.phase==='vortex_closure'&&s.operations){
  vortexClosure(s,ship,command.maintain);lock();if(members(s).every(p=>s.locks[p]))next(s,'hangar');
 }else if(command.type==='hangar'&&s.phase==='hangar'&&s.operations){
  const start=s.journal.length;if(hasFighterBombCarrier(hullProfile(t.libraryId)))applyShadowFighterRecovery(s,ship,command,die);else{if(command.shadowRecover!==undefined)fail('Not a Fighter Bomb carrier');applyHangar(s,ship,command,die);}launchSurfaceCraft(s,playerId,command.terrainLaunchIds??[]);revealForObservedHangar(s,ship,s.journal.slice(start),hullProfile);lock();if(members(s).every(p=>s.locks[p]))completeTurn(s);
 }else if(command.type==='enter-jump'&&s.phase==='movement'&&s.operations){
  const unit=currentMover(s);if(!unit||unit.owner_id!==playerId||command.shipId&&command.shipId!==unit.id)fail('Wait for your unit’s movement');if(unit?.private_state?.trial&&(isOrbitalSatellite(hullProfile(unit.private_state.trial.libraryId))||isStarbase(baseHull(unit.private_state.trial.libraryId))))fail('Stationary installation cannot enter a jump point independently');enterJump(s,unit,command.pointId);s.unitLocks[unit.id]=true;checkVictory(s);
 }else return false;
 return true;
}
