import {noteEnormousEntry,advanceEnormousCollision} from './enormous-collision.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {advanceEnergyMineAttack} from './energy-mine-battle.mjs';
import {queuePulsarAttack,advancePulsarAttack} from './pulsar-mine-battle.mjs';
import {rejoinDuringMovement} from './partial-fighter-launch.mjs';
import {fleetInitiativeSupport} from './fleet-initiative.mjs';
import {phaseRule} from './battle-phase-registry.mjs';
import {failBattle as fail,trialOf as trial,liveShip as live,livingShipOwners as members,recordBattleEvent as record} from './battle-state-access.mjs';

import {commitPodMovement,attachedPod} from './breaching-pod-battle.mjs';
import {commitGrappleTransfer,sourceGrapple} from './grappling-claw-battle.mjs';

import {enhancementInitiative,initiativeBonusBreakdown} from './ship-enhancement-rules.mjs';
import {launchPhaseRequired} from './ballistic-battle.mjs';

import {shuttleInitiativeBonus} from './flyer-shuttle.mjs';
import {initiativeOrder} from './battle-initiative.mjs';

import {applyCarrierEscape} from './carrier-escape.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';

import {hullProfile} from './vorchar.mjs';
import {activeSmallCraft,moveFighter,currentMover,noteEntry,enterJump,moveShuttle} from './vorchan-operations.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {unitInitiative,rollSluggishInitiative} from './initiative-sequence.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {refreshBattleChameleons} from './battle-chameleon.mjs';

const int=(n,min=0)=>Number.isInteger(n)&&n>=min;
export function dispatchBattleCommand(state,playerId,command,die,context){
 const {requiredActors,checkVictory,settleAutomaticActions,ccewEligible,ccewUnits,startFighterDeclarations,openFighterOrders,next,endTurn,finishFighterCombat,resolveFighterShipDamage,markShip,attackShips,finishEW,beginJump,startMovement,completeTurn,beginFighterOrders,combat,postTurn,resolveTier}=context;
 const s=structuredClone(state);s.journal=[];if(s.unitPhaseStamp!==s.turn+':'+s.phase){s.unitPhaseLocks={};s.unitPhaseStamp=s.turn+':'+s.phase;}
 if(s.combatFlow===undefined&&!s.combatStarted)s.combatFlow='guided';
 if(s.status!=='active')fail('This battle has finished');
 if(!command||typeof command.type!=='string')fail('Choose an available action');
 if(!requiredActors(s).includes(playerId))fail('Wait for your required action');
 if(s.carrierEscape){if(command.type!=='carrier-escape')fail('Resolve carrier escape first');const o=s.carrierEscape;applyCarrierEscape(s,o,playerId,command.selected);s.ships.find(x=>x.id===o.carrierId).escapeResolved=true;s.carrierEscape=null;record(s,'carrier_escape_resolved',{shipId:o.carrierId,selected:command.selected});checkVictory(s);if(!s.carrierEscape)settleAutomaticActions(s,die);return s;}
 if(s.collisionPending){if(advanceEnormousCollision(s,playerId,command,die)){checkVictory(s);if(s.status==='active'&&!s.carrierEscape)startFighterDeclarations(s);}settleAutomaticActions(s,die);return s;}
 if(s.energyMinePending){advanceEnergyMineAttack(s,playerId,command,die,attackShips(s));if(!s.energyMinePending)combat(s,die);settleAutomaticActions(s,die);return s;}
 if(s.pulsarPending){advancePulsarAttack(s,playerId,command,die);if(!s.pulsarPending){const resume=s.pulsarResume;s.pulsarResume=null;const unit=[...(s.fighterFlights??[]),...(s.shuttles??[])].find(x=>x.id===resume?.unitId);if(unit?.status==='deployed'){if(resume.pointId)enterJump(s,unit,resume.pointId);if(resume.done)s.unitLocks[unit.id]=true;const bounds=MAP_PRESETS[s.mapPreset];if(!boardContains(bounds,unit))unit.status='escaped';}checkVictory(s);}settleAutomaticActions(s,die);return s;}
 const phaseHandler=phaseRule(s.phase)?.command;
 if(phaseHandler)return phaseHandler(s,playerId,command,die,context);
 const available=s.ships.filter(x=>x.owner_id===playerId&&(s.phase==='critical_resolution'||live(x,s.turn)));
 if(command.type==='initiative'&&s.phase==='initiative'){
  const unit=s.operations&&command.unitId? [...available,...activeSmallCraft(s)].find(x=>x.id===command.unitId&&x.owner_id===playerId):available.find(x=>trial(x).initiative?.turn!==s.turn)||activeSmallCraft(s).find(x=>x.owner_id===playerId&&x.initiative?.turn!==s.turn);
  if(!unit)fail('Choose your unit');const shuttle=unit.kind==='shuttle'||unit.kind==='fighter-flight',old=shuttle?unit.initiative:trial(unit).initiative;if(old?.turn===s.turn)fail('This unit has already rolled initiative');
  // Voluntary initiative reduction is available to every ship; it is not a
  // CSS-only command which would identify the disguised vessel.
  const voluntaryPenalty=command.voluntaryPenalty??0;
  if(!Number.isInteger(voluntaryPenalty)||voluntaryPenalty>0||voluntaryPenalty< -20)fail('Invalid voluntary initiative modifier');
  const roll=die(20),sluggishDice=shuttle?null:rollSluggishInitiative(hullProfile(trial(unit).libraryId),die,{actorId:playerId,unitId:unit.id});
  const fleet=fleetInitiativeSupport(s,unit);
  const result=unitInitiative({roll,sluggishDice,voluntaryPenalty,fleetBonus:fleet.bonus,printedBonus:unit.kind==='fighter-flight'?fighterOperationalStats(unit).initiativeBonus:shuttle?shuttleInitiativeBonus(unit):enhancementInitiative(hullProfile(trial(unit).libraryId),trial(unit)),speed:unit.speed,immobile:!shuttle&&isOrbitalSatellite(hullProfile(trial(unit).libraryId)),launchedOrLanded:!shuttle&&trial(unit).hangarActionTurn===s.turn-1,newlyLaunched:shuttle&&unit.launchedTurn===s.turn-1,otherModifiers:shuttle?0:effectiveCondition(trial(unit),s.turn).initiativeModifier});
  if(fleet.bonus)result.fleetCommandSources=fleet.sources;
  if(!shuttle)result.bonusBreakdown=initiativeBonusBreakdown(hullProfile(trial(unit).libraryId),trial(unit));
  if(shuttle)unit.initiative={...result,turn:s.turn};else trial(unit).initiative={...result,turn:s.turn};record(s,'initiative_rolled',{shipId:unit.id,...result});
  if(!s.operations||[...available,...activeSmallCraft(s).filter(x=>x.owner_id===playerId)].every(x=>(['shuttle','fighter-flight'].includes(x.kind)?x.initiative:trial(x).initiative)?.turn===s.turn))s.locks[playerId]=true;
  if(members(s).every(p=>s.locks[p])){initiativeOrder(s,die);if(launchPhaseRequired(s,attackShips(s))){s.ballisticOrders=[];next(s,'ballistic_launch');}else next(s,'ew_commit');}
   settleAutomaticActions(s,die);return s;
 }
 if(s.operations&&s.phase==='movement'&&(s.podPending||attachedPod(currentMover(s)))){commitPodMovement(s,playerId,command,die,currentMover(s));settleAutomaticActions(s,die);return s;}
 if(s.operations&&s.phase==='movement'&&(s.grapplePending||sourceGrapple(s,currentMover(s)?.id))){commitGrappleTransfer(s,playerId,command,die,currentMover(s));settleAutomaticActions(s,die);return s;}
 if(s.operations&&s.phase==='movement'&&['shuttle','fighter-flight'].includes(currentMover(s)?.kind)){
  const mover=currentMover(s);
  if(mover.owner_id!==playerId)fail('Wait for your unit');
  if(command.type==='move'){
  const unit=currentMover(s),previous=structuredClone(unit),before={q:unit.q,r:unit.r};Object.assign(unit,unit.kind==='fighter-flight'?moveFighter(unit,command.action):moveShuttle(unit,command.action));noteEnormousEntry(s,previous,unit);noteEntry(s,unit,before);refreshBattleChameleons(s,effectiveCondition);
  if(unit.q!==before.q||unit.r!==before.r)for(const other of [...s.ships,...activeSmallCraft(s)].filter(x=>x.id!==unit.id&&x.q===unit.q&&x.r===unit.r)){s.approaches[unit.id]={...s.approaches[unit.id],[other.id]:{shooter:before,target:{q:other.q,r:other.r}}};s.approaches[other.id]={...s.approaches[other.id],[unit.id]:{shooter:{q:other.q,r:other.r},target:before}};}
  record(s,unit.kind==='fighter-flight'?'fighter_moved':'shuttle_moved',{shipId:unit.id,q:unit.q,r:unit.r,facing:unit.facing,speed:unit.speed,thrustSpent:unit.movement.spent});
  if((unit.q!==before.q||unit.r!==before.r)&&queuePulsarAttack(s,unit)){s.pulsarResume={unitId:unit.id,pointId:command.enterPointId??null,done:false};return s;}
  if(command.enterPointId)enterJump(s,unit,command.enterPointId);
  const bounds=MAP_PRESETS[s.mapPreset];if(!boardContains(bounds,unit))unit.status='escaped';

  }else if(command.type==='fighter-rejoin'&&mover.kind==='fighter-flight'){
   rejoinDuringMovement(s,mover,command.targetId,record);
  }else if(command.type==='movement-done'){
   if(mover.movement.remaining!==0)fail('Complete the unit’s remaining movement');
   if(queuePulsarAttack(s,mover)){s.pulsarResume={unitId:mover.id,done:true};return s;}
   s.unitLocks[mover.id]=true;
  }else if(command.type==='enter-jump'){if(queuePulsarAttack(s,mover)){s.pulsarResume={unitId:mover.id,pointId:command.pointId,done:true};return s;}enterJump(s,mover,command.pointId);s.unitLocks[mover.id]=true;checkVictory(s);}
  else fail('Choose a small craft movement action');
  settleAutomaticActions(s,die);return s;
 }
 const ship=s.operations&&s.phase==='movement'&&!['shuttle','fighter-flight'].includes(currentMover(s)?.kind)?currentMover(s):command.shipId?available.find(x=>x.id===command.shipId):available.find(x=>!s.unitPhaseLocks?.[x.id])||available[0];
 if(command.shipId&&(!ship||ship.owner_id!==playerId))fail('Choose your own active ship');
 if(!ship)fail('No surviving ship');
 let t=trial(ship),e=effectiveCondition(t,s.turn);
 const lock=()=>{markShip(s,ship);};
 if(['power','ew','jump','hangar','vortex','fire'].includes(command.type)&&s.unitPhaseLocks?.[ship.id])fail('This ship has already completed this phase');
 if(!((phaseRule(s.phase)?.shipCommands??[]).some(handler=>handler(s,playerId,command,die,{ship,t,e,lock},context))))fail('This action is not available in the current phase');
 settleAutomaticActions(s,die);
 return s;
}
