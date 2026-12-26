import {surrenderPrompt,offerSurrender,acceptSurrender} from './ship-surrender.mjs';
import {chooseDewShipDamage} from './battle-dew-ship-combat.mjs';
import {recordDewMovementEnd} from './battle-dew-mines.mjs';
import {chooseForcedJump} from './forced-jump-entry.mjs';
import {fighterFlightStatus} from './centauri-combat-data.mjs';
import {triggerBattleMineEntry,chooseMineDamage} from './battle-mine-attacks.mjs';
import {observeBattleMineMovement} from './battle-minefield.mjs';
import {handleCombat} from './battle-command-combat.mjs';
import {scenarioAutonomousOwners} from './shadow-autonomous-scenario.mjs';
import {resolveMeteorInterception,startMeteorExposure,meteorTerrainEntries} from './terrain-meteor-strikes.mjs';
import {resolveTerrainSurface,applyDebrisEntry} from './terrain-surface.mjs';
import {resolveHyperspaceEntry} from './hyperspace-effect-stack.mjs';
import {clearForcedApproach} from './forced-jump-entry.mjs';
import {terrainUnitProfile} from './terrain-unit-profile.mjs';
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
import {activeSmallCraft,moveFighter,currentMover,noteEntry,entryOptions,enterJump,moveShuttle} from './vorchan-operations.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {movementHeading} from './movement-rules.mjs';
import {unitInitiative,rollSluggishInitiative} from './initiative-sequence.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {refreshBattleChameleons} from './battle-chameleon.mjs';
import {environmentalResistance,terrainEntries,resolveAtmospherePass,resolveAsteroidImpact} from './terrain-hazards.mjs';
import {applyTerrainSmallCraftDamage} from './terrain-hazard-damage.mjs';
import {noteDarkMatterMovement,hasDarkMatterZones} from './dark-matter-battle.mjs';

import {privatePhaseActor} from './battle-private-phases.mjs';
import {completeCSSPrivateDamage,completeCSSGroupedDamage} from './chameleon-private-phase.mjs';
const int=(n,min=0)=>Number.isInteger(n)&&n>=min;
export function dispatchBattleCommand(state,playerId,command,die,context){
 const {requiredActors,checkVictory,settleAutomaticActions,ccewEligible,ccewUnits,startFighterDeclarations,openFighterOrders,next,endTurn,finishFighterCombat,resolveFighterShipDamage,markShip,attackShips,finishEW,beginJump,startMovement,completeTurn,beginFighterOrders,combat,postTurn,resolveTier}=context;
 const s=structuredClone(state);s.journal=[];if(s.unitPhaseStamp!==s.turn+':'+s.phase){s.unitPhaseLocks={};s.unitPhaseStamp=s.turn+':'+s.phase;}
 if(s.combatFlow===undefined&&!s.combatStarted)s.combatFlow='guided';
 if(s.status!=='active')fail('This battle has finished');
 if(!command||typeof command.type!=='string')fail('Choose an available action');
 if(!requiredActors(s).includes(playerId))fail('Wait for your required action');
 if(surrenderPrompt(s)){
  if(command.type!=='surrender-accept')fail('Accept the pending surrender first');
  acceptSurrender(s,playerId,command.shipId);
  if(!checkVictory(s))settleAutomaticActions(s,die);return s;
 }
 if(command.type==='surrender-accept')fail('No surrender awaiting acceptance');
 if(s.dewPending){chooseDewShipDamage(s,playerId,command);endTurn(s,die);return s;}
 if(command.type==='dew-choice')fail('No DEW defender choice pending');
 if(s.forcedJumpPending){const resume=chooseForcedJump(s,playerId,command);context.resumeForcedMovement(s,resume);settleAutomaticActions(s,die);return s;}
 if(command.type==='forced-jump-choice')fail('No forced jump choice is pending');
 if(s.minePending){chooseMineDamage(s,playerId,command,die);if(!s.minePending){checkVictory(s);settleAutomaticActions(s,die);}return s;}
 if(command.type==='mine-choice')fail('No mine damage decision pending');
 if(s.meteorPending){
  const pending=s.meteorPending,{ship,complete}=resolveMeteorInterception(s,playerId,command,die);
  if(complete){
   if(!trial(ship).condition.damage.shipDestroyed)resolveTerrainSurface(s,ship,die);
   if(!trial(ship).condition.damage.shipDestroyed&&pending.from)resolveHyperspaceEntry(s,ship,pending.from,die);
   if(trial(ship).condition.damage.shipDestroyed){
    trial(ship).movement.state.remaining=0;
    if(s.operations)s.unitLocks[ship.id]=true;else markShip(s,ship);
   }
   checkVictory(s);
  }
  settleAutomaticActions(s,die);return s;
 }
 if(command.type==='meteor-intercept')fail('No meteor strike pending');
 if(privatePhaseActor(s)){
  if(s.privatePhaseTask.kind==='css-grouped-damage'){const kind=s.cssGroupedTier?.kind;completeCSSGroupedDamage(s,playerId,command);if(kind==='ballistic')combat(s,die);else endTurn(s,die);}
  else {completeCSSPrivateDamage(s,playerId,command);combat(s,die);}
  settleAutomaticActions(s,die);return s;
 }
 if(command.type==='private-phase-complete')fail('Action unavailable');
 if(s.carrierEscape){if(command.type!=='carrier-escape')fail('Resolve carrier escape first');const o=s.carrierEscape;applyCarrierEscape(s,o,playerId,command.selected);s.ships.find(x=>x.id===o.carrierId).escapeResolved=true;s.carrierEscape=null;record(s,'carrier_escape_resolved',{shipId:o.carrierId,selected:command.selected});checkVictory(s);if(!s.carrierEscape)settleAutomaticActions(s,die);return s;}
 if(s.collisionPending){if(advanceEnormousCollision(s,playerId,command,die)){checkVictory(s);if(s.status==='active'&&!s.carrierEscape)startFighterDeclarations(s);}settleAutomaticActions(s,die);return s;}
 if(s.energyMinePending){advanceEnergyMineAttack(s,playerId,command,die,attackShips(s));if(!s.energyMinePending)combat(s,die);settleAutomaticActions(s,die);return s;}
 if(s.pulsarPending){advancePulsarAttack(s,playerId,command,die);if(!s.pulsarPending){const resume=s.pulsarResume;s.pulsarResume=null;const unit=[...(s.fighterFlights??[]),...(s.shuttles??[])].find(x=>x.id===resume?.unitId);if(unit?.status==='deployed'){if(resume.pointId&&entryOptions(s,unit).some(p=>p.id===resume.pointId))enterJump(s,unit,resume.pointId);if(resume.done){if(!resume.pointId)recordDewMovementEnd(s,unit);s.unitLocks[unit.id]=true;}const bounds=MAP_PRESETS[s.mapPreset];if(!boardContains(bounds,unit))unit.status='escaped';}checkVictory(s);}settleAutomaticActions(s,die);return s;}
 // Ballistic decisions belong to the pending actor, not an arbitrary surviving capital ship.
 if(s.ballisticPending){if(command.type!=='ballistic-choice')fail('Resolve pending ballistic damage first');if(!handleCombat(s,playerId,command,die,{ship:null,t:null,e:null,lock:()=>fail('No ship lock for ballistic choice')},context))fail('Action unavailable');settleAutomaticActions(s,die);return s;}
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
  const stormInitiativeLoss=shuttle&&unit.terrainHazardEffects?.turn===s.turn?unit.terrainHazardEffects.initiativeLoss??0:0;
  const result=unitInitiative({roll,sluggishDice,voluntaryPenalty,fleetBonus:fleet.bonus,printedBonus:unit.kind==='fighter-flight'?fighterOperationalStats(unit).initiativeBonus:shuttle?shuttleInitiativeBonus(unit):enhancementInitiative(hullProfile(trial(unit).libraryId),trial(unit)),speed:unit.speed,immobile:!shuttle&&isOrbitalSatellite(hullProfile(trial(unit).libraryId)),launchedOrLanded:!shuttle&&trial(unit).hangarActionTurn===s.turn-1,newlyLaunched:shuttle&&!unit.scenarioDeployed&&unit.launchedTurn===s.turn-1,catapultOrRail:unit.kind==='fighter-flight'&&unit.normalExternalRailLaunch===true&&unit.emergencyLaunchTurn!==unit.launchedTurn,otherModifiers:shuttle?-stormInitiativeLoss:effectiveCondition(trial(unit),s.turn).initiativeModifier});
  if(fleet.bonus)result.fleetCommandSources=fleet.sources;
  if(!shuttle)result.bonusBreakdown=initiativeBonusBreakdown(hullProfile(trial(unit).libraryId),trial(unit));
  if(shuttle)unit.initiative={...result,turn:s.turn};else trial(unit).initiative={...result,turn:s.turn};record(s,'initiative_rolled',{shipId:unit.id,...result});
  if(!s.operations||[...available,...activeSmallCraft(s).filter(x=>x.owner_id===playerId)].every(x=>(['shuttle','fighter-flight'].includes(x.kind)?x.initiative:trial(x).initiative)?.turn===s.turn))s.locks[playerId]=true;
  if(members(s).every(p=>s.locks[p])){initiativeOrder(s,die);if(launchPhaseRequired(s,attackShips(s))&&!hasDarkMatterZones(s)){s.ballisticOrders=[];next(s,'ballistic_launch');}else next(s,'ew_commit');}
   settleAutomaticActions(s,die);return s;
 }
 if(s.operations&&s.phase==='movement'&&(s.podPending||attachedPod(currentMover(s)))){commitPodMovement(s,playerId,command,die,currentMover(s));settleAutomaticActions(s,die);return s;}
 if(s.operations&&s.phase==='movement'&&(s.grapplePending||sourceGrapple(s,currentMover(s)?.id))){commitGrappleTransfer(s,playerId,command,die,currentMover(s));settleAutomaticActions(s,die);return s;}
 if(s.operations&&s.phase==='movement'&&['shuttle','fighter-flight'].includes(currentMover(s)?.kind)){
  const mover=currentMover(s);
  if(mover.owner_id!==playerId||command.unitId&&command.unitId!==mover.id)fail('Wait for your unit');
  if(command.type==='move'){
  const count=command.action?.type==='advance'?command.action.hexes??1:1;
  if(!command.action||!int(count,1)||command.action.type==='advance'&&count>mover.movement.remaining)fail('Invalid small craft movement segment');
  for(let step=0;step<count;step++){
  const unit=mover,previous=structuredClone(unit),before={q:unit.q,r:unit.r},profile=terrainUnitProfile(unit),nebula=s.scenario?.terrainType==='nebula'&&!environmentalResistance(profile);Object.assign(unit,unit.kind==='fighter-flight'?moveFighter(unit,command.action,{nebula}):moveShuttle(unit,command.action,{nebula}));noteDarkMatterMovement(s,unit,before,{q:unit.q,r:unit.r});noteEnormousEntry(s,previous,unit);noteEntry(s,unit,before);if(unit.q!==before.q||unit.r!==before.r)observeBattleMineMovement(s,unit,[{q:unit.q,r:unit.r}]);if(!triggerBattleMineEntry(s,unit,before,die))return s;if(s.minefield?.combatResearch&&(unit.status!=='deployed'||unit.kind==='fighter-flight'&&fighterFlightStatus(unit).activeCount===0)){s.unitLocks[unit.id]=true;checkVictory(s);settleAutomaticActions(s,die);return s;}
  if(unit.q!==before.q||unit.r!==before.r){const entered={q:unit.q,r:unit.r};resolveHyperspaceEntry(s,unit,before,die);if(unit.q!==entered.q||unit.r!==entered.r)clearForcedApproach(s,unit);}
  if(unit.q!==before.q||unit.r!==before.r){const direction=movementHeading(unit),offset=((direction-unit.facing)%6+6)%6,incoming=offset===0?'forward':offset===3?'aft':offset===1||offset===2?'port':'starboard';for(const entry of meteorTerrainEntries(s.scenario?.terrainHazards??[],[{q:unit.q,r:unit.r}])){const hazard=s.scenario.terrainHazards.find(h=>h.id===entry.hazardId),speed=Math.abs(unit.speed);
   if(entry.hazardType==='atmosphere'){
    const atmosphericCapable=unit.kind==='fighter-flight'?(profile.atmosphericCapable!==false&&profile.specialRules?.atmosphericCapable!==false):(unit.stats?.atmosphericCapable!==false),effect=resolveAtmospherePass({thickness:hazard.thickness,speed,profile,atmosphericCapable});
    if(effect.effectiveThickness){if(unit.terrainAtmosphere?.turn!==s.turn)unit.terrainAtmosphere={turn:s.turn,effectiveThickness:0};unit.terrainAtmosphere.effectiveThickness=Math.max(unit.terrainAtmosphere.effectiveThickness,effect.effectiveThickness);}
    const applied=effect.damage?applyTerrainSmallCraftDamage({unit,damage:effect.damage,direction:incoming,die,turn:s.turn,armourBypass:true}):{trace:[]};record(s,'terrain_hazard_resolved',{shipId:unit.id,...entry,effectiveThickness:effect.effectiveThickness,speedDuringPass:speed,damage:effect.damage,damageType:effect.damage?'unarmoured-atmospheric-volley':null,damageTrace:applied.trace});
   }else if(entry.hazardType==='asteroid'){
    const roll=die(10),impact=resolveAsteroidImpact({speed,roll,profile}),applied=applyTerrainSmallCraftDamage({unit,damage:impact.damage,direction:incoming,die,turn:s.turn});record(s,'terrain_hazard_resolved',{shipId:unit.id,...entry,...impact,roll,damageTrace:applied.trace});
   }else if(entry.hazardType==='debris'){applyDebrisEntry(s,unit,hazard,incoming,die);
   }else if(entry.hazardType==='meteor-swarm'){
    startMeteorExposure(s,unit,entry,hazard,die);
   }else record(s,'terrain_hazard_entered',{shipId:unit.id,...entry});
  }}
  if((unit.q!==before.q||unit.r!==before.r)&&unit.status==='deployed'){const contact=resolveTerrainSurface(s,unit,die);if(contact){s.unitLocks[unit.id]=true;checkVictory(s);settleAutomaticActions(s,die);return s;}}
  refreshBattleChameleons(s,effectiveCondition);
  if(unit.q!==before.q||unit.r!==before.r)for(const other of [...s.ships,...activeSmallCraft(s)].filter(x=>x.id!==unit.id&&x.q===unit.q&&x.r===unit.r)){s.approaches[unit.id]={...s.approaches[unit.id],[other.id]:{shooter:before,target:{q:other.q,r:other.r}}};s.approaches[other.id]={...s.approaches[other.id],[unit.id]:{shooter:{q:other.q,r:other.r},target:before}};}
  record(s,unit.kind==='fighter-flight'?'fighter_moved':'shuttle_moved',{shipId:unit.id,q:unit.q,r:unit.r,facing:unit.facing,speed:unit.speed,thrustSpent:unit.movement.spent});
  const eligible=entryOptions(s,unit),requested=eligible.some(p=>p.id===command.enterPointId)?command.enterPointId:null;
  if((unit.q!==before.q||unit.r!==before.r)&&queuePulsarAttack(s,unit)){s.pulsarResume={unitId:unit.id,pointId:requested,done:false};return s;}
  if(requested){enterJump(s,unit,requested);checkVictory(s);break;}
  const bounds=MAP_PRESETS[s.mapPreset];if(!boardContains(bounds,unit))unit.status='escaped';
  if(unit.status!=='deployed'||unit.kind==='fighter-flight'&&fighterFlightStatus(unit).activeCount===0||unit.movement.remaining===0)break;
  if(!command.enterPointId&&(unit.q!==before.q||unit.r!==before.r)&&eligible.length){record(s,'movement_paused_for_jump',{shipId:unit.id,q:unit.q,r:unit.r,remaining:unit.movement.remaining});break;}
  }
  if(command.enterPointId&&mover.status==='deployed'&&(mover.kind!=='fighter-flight'||fighterFlightStatus(mover).activeCount>0))fail('Selected jump point was not crossed through its entry side');
  }else if(command.type==='fighter-rejoin'&&mover.kind==='fighter-flight'){
   rejoinDuringMovement(s,mover,command.targetId,record);
  }else if(command.type==='movement-done'){
   if(mover.movement.remaining!==0)fail('Complete the unit’s remaining movement');
   if(queuePulsarAttack(s,mover)){s.pulsarResume={unitId:mover.id,done:true};return s;}
   recordDewMovementEnd(s,mover);s.unitLocks[mover.id]=true;
  }else if(command.type==='enter-jump'){if(!entryOptions(s,mover).some(p=>p.id===command.pointId))fail('Enter an active jump point through its marked entry side');if(queuePulsarAttack(s,mover)){s.pulsarResume={unitId:mover.id,pointId:command.pointId,done:true};return s;}enterJump(s,mover,command.pointId);s.unitLocks[mover.id]=true;checkVictory(s);}
  else fail('Choose a small craft movement action');
  settleAutomaticActions(s,die);return s;
 }
 const ship=s.operations&&s.phase==='movement'&&!['shuttle','fighter-flight'].includes(currentMover(s)?.kind)?currentMover(s):command.shipId?available.find(x=>x.id===command.shipId):available.find(x=>!s.unitPhaseLocks?.[x.id])||available[0];
 if(command.shipId&&(!ship||ship.owner_id!==playerId))fail('Choose your own active ship');
 if(!ship&&scenarioAutonomousOwners(s).includes(playerId)&&s.phase==='fire_resolution'&&['defence','damage-choice','ballistic-choice'].includes(command.type)){
  if(!handleCombat(s,playerId,command,die,{ship:null,t:null,e:null,lock:()=>fail('No surviving ship')},context))fail('Action unavailable');settleAutomaticActions(s,die);return s;
 }
 if(!ship)fail('No surviving ship');
 let t=trial(ship),e=effectiveCondition(t,s.turn);
 const lock=()=>{markShip(s,ship);};
 if(['power','ew','jump','hangar','vortex','fire'].includes(command.type)&&s.unitPhaseLocks?.[ship.id])fail('This ship has already completed this phase');
 if(command.type==='surrender-offer'){
  offerSurrender(s,ship,playerId,command.recipientId);lock();settleAutomaticActions(s,die);return s;
 }
 if(!((phaseRule(s.phase)?.shipCommands??[]).some(handler=>handler(s,playerId,command,die,{ship,t,e,lock},context))))fail('This action is not available in the current phase');
 settleAutomaticActions(s,die);
 return s;
}
