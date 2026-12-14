import {dewShipEntries} from './battle-dew-ship-combat.mjs';
import {recordDewMovementEnd} from './battle-dew-mines.mjs';
import {mineShotOptions} from './battle-stationary-mine-fire.mjs';
import {surfaceLaunchOptions} from './terrain-surface.mjs';
import {resolveWhirlpoolDrift} from './battle-hyperspace-whirlpool.mjs';
import {moveBattleWaveforms} from './battle-hyperspace-waveforms.mjs';
import {shadowBombLaunchOptions} from './shadow-fighter-bomb-battle.mjs';
import {vortexDisruptorOptions} from './shadow-vortex-battle.mjs';
import {shadowHalfOptions} from './shadow-phase-battle.mjs';
import {isPlanetCrackerHull} from './planet-cracker-beam.mjs';
import {planetCrackerAvailable} from './planet-cracker-battle.mjs';
import {fighterAdaptiveOptionsForOwner} from './fighter-advanced-defences.mjs';
import {graviticShieldConfig,graviticEmitterOnline,commitShieldProjectors} from './gravitic-shields.mjs';
import {cssAdaptiveDecisionRequired,apparentAdaptiveArmour,commitCSSAdaptiveEW} from './chameleon-defences.mjs';
import {chameleonDisguised} from './chameleon-sensors.mjs';
import {modernFireAvailable} from './vorlon-combat-bridge.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {initiativeOrder} from './battle-initiative.mjs';
import {activeSmallCraft} from './small-craft-state.mjs';
import {launchPhaseRequired} from './ballistic-battle.mjs';
import {hasBackupCommand,availableCommandSystems,currentCommandSystem} from './command-systems.mjs';
import {hangarGrappleOptions} from './hangar-grapple.mjs';
import {interruptFighterHangar} from './fighter-hangar.mjs';
import {interruptHangarOperations} from './hangar-duration.mjs';
import {sourceGrapple,grappleTransferOptions} from './grappling-claw-battle.mjs';
import {incomingBallisticShips} from './ballistic-ship-tier.mjs';
import {ballisticProfile} from './ballistic-battle.mjs';
import {independentGunCount} from './array-weapons.mjs';
import {shotTargets} from './pulse-target-interface.mjs';
import {fighterDefensiveReserve,resolveFighterDefensiveFire} from './fighter-defensive-fire.mjs';
import {weaponTypeForRecord} from './weapon-types.mjs';
import {incomingShipAspects} from './small-craft-pulse.mjs';
import {battleShieldDecisions} from './shield-decisions.mjs';
import {tractorTargetLink} from './battle-tractors.mjs';
import {advancedFireReadiness,verifiedSustainedConditions} from './advanced-fire-resolution.mjs';
import {adaptiveDecisionRequired,commitAdaptiveDecision} from './advanced-defences.mjs';
import {jumpAvailability,jumpCheck,hangarOptions,currentMover} from './vorchan-operations.mjs';
import {hullProfile} from './vorchar.mjs';
import {fixedEWForUnits,elintBudget} from './elint.mjs';
import {resolveElectromagneticStorms} from './terrain-hazard-events.mjs';
import {hasMovementOptions,requiresFinalMovementDecision} from './movement-options.mjs';
import {weaponReadiness} from './weapon-readiness.mjs';
import {meteorDefenceChoices} from './terrain-meteor-defence.mjs';
import {inDarkMatter,hasDarkMatterZones} from './dark-matter-battle.mjs';
import {checkMountArc as __arc} from './weapon-targeting.mjs';
import {validateDefensiveAssignment} from './fire-orders.mjs';
import {attackId} from './weapon-resolution.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {trialOf as trial,liveShip as live,recordBattleEvent as record} from './battle-state-access.mjs';
export const PHASE_AUTOMATIC=Object.freeze({
 power:(s,die)=>{
  if(s.terrainStormTurn===s.turn)return false;
  const affected=resolveElectromagneticStorms(s,die);s.terrainStormTurn=s.turn;
  record(s,'terrain_storm_turn_started',{affectedShipIds:affected});
  return true;
 },
 collision_resolution:(s,die,{checkVictory,startFighterDeclarations})=>{
  if(s.collisionPending||s.collisionResolvedTurn!==s.turn)return false;
  if(!checkVictory(s)&&!s.carrierEscape)startFighterDeclarations(s);
  return true;
 },
 initiative:(s,die,{members,next,attackShips})=>{
  const bases=s.ships.filter(x=>live(x,s.turn)&&isStarbase(hullProfile(trial(x).libraryId)));if(!bases.length)return false;
  let changed=false;
  for(const ship of bases)if(trial(ship).initiative?.turn!==s.turn){trial(ship).initiative={turn:s.turn,roll:null,total:0,printedBonus:0,immobile:true};record(s,'initiative_not_applicable',{shipId:ship.id,reason:'Stationary base'});changed=true;}
  for(const id of members(s))if(!s.locks[id]&&s.ships.filter(x=>x.owner_id===id&&live(x,s.turn)).every(x=>trial(x).initiative?.turn===s.turn)&&activeSmallCraft(s).filter(x=>x.owner_id===id).every(x=>x.initiative?.turn===s.turn)){s.locks[id]=true;changed=true;}
  if(members(s).every(id=>s.locks[id])){initiativeOrder(s,die);if(launchPhaseRequired(s,attackShips(s))&&!hasDarkMatterZones(s)){s.ballisticOrders=[];next(s,'ballistic_launch');}else next(s,'ew_commit');return true;}
  return changed;
 },
 jump_formation:(s,die,context)=>{
  if(!(s.operations&&true))return false;
  let changed=false;
  const {members,markShip,checkVictory,startMovement}=context;
   // Private fleets commit a common formation barrier even when an engine
   // is absent, destroyed or recharging. The same risk checks occur when
   // the owner commits, but are not an opposing readiness signal.
   if(s.cssInteractiveResearch===2){if(members(s).every(p=>s.locks[p])){startMovement(s,die);return true;}return false;}
   for(const ship of s.ships.filter(x=>!['shuttle','fighter-flight'].includes(x.kind)&&live(x,s.turn)&&!s.locks[x.owner_id]&&!s.unitPhaseLocks?.[x.id]))if(!jumpAvailability(s,ship).ready){const p=s.jumpPoints.find(p=>p.shipId===ship.id&&p.status==='open');if(p&&hullProfile(trial(ship).libraryId).jumpDelay&&!effectiveCondition(trial(ship),s.turn).powerOff&&!hullProfile(trial(ship).libraryId).scs.systems.some(x=>x.kind==='jump-engine'&&effectiveCondition(trial(ship),s.turn).destroyedSystems.includes(x.id)))jumpCheck(s,ship,die);markShip(s,ship);changed=true;}
   if(checkVictory(s)){changed=true;}else if(members(s).every(p=>s.locks[p])){startMovement(s,die);changed=true;}

  return changed;
 },
 vortex_closure:(s,die,context)=>{
  if(!(s.operations&&true))return false;
  let changed=false;
  const {members,next,markShip}=context;
   for(const ship of s.ships.filter(x=>!['shuttle','fighter-flight'].includes(x.kind)&&live(x,s.turn)&&!s.locks[x.owner_id]&&!s.unitPhaseLocks?.[x.id]))if(!s.jumpPoints.some(p=>p.shipId===ship.id&&p.status==='open'&&p.activeTurn<=s.turn)){markShip(s,ship);changed=true;}
   if(members(s).every(p=>s.locks[p])){next(s,'hangar');changed=true;}

  return changed;
 },
 hangar:(s,die,context)=>{
  if(!(s.operations&&true))return false;
  let changed=false;
  const {members,markShip,completeTurn}=context;
   // In the private coordinator every surviving ship completes the public
   // hangar barrier, even if it has no usable hangar. Hidden servicing or
   // losses must not cause a distinguishable automatic readiness change.
   if(s.cssInteractiveResearch===2){if(members(s).every(p=>s.locks[p])){completeTurn(s);return true;}return false;}
   for(const ship of s.ships.filter(x=>!['shuttle','fighter-flight'].includes(x.kind)&&live(x,s.turn)&&!s.locks[x.owner_id]&&!s.unitPhaseLocks?.[x.id])){const o=hangarOptions(s,ship);if(!surfaceLaunchOptions(s,ship.owner_id).length&&!o.shadowRecovery?.length&&!o.autonomousShuttleOperation&&!o.lossRequired&&!o.rejoinFlights?.length&&(!o.available||!o.aboard.length&&!o.recover.length&&!o.fighterAboard.length&&!o.tractorRecover?.length&&!o.fighterSupport.recover.length&&!o.fighterSupport.ammo.length&&!o.fighterSupport.pilots.length&&!o.fighterSupport.combine.length)){if(!o.available){interruptHangarOperations(s,ship);interruptFighterHangar(s,ship);}markShip(s,ship);changed=true;}}
   if(members(s).every(p=>s.locks[p])){completeTurn(s);changed=true;}

  return changed;
 },
 ew_commit:(s,die,context)=>{
  if(!(true))return false;
  let changed=false;
  const {members,markShip,attackShips,finishEW}=context;
   for(const ship of s.ships.filter(x=>!['shuttle','fighter-flight'].includes(x.kind)&&live(x,s.turn)&&!s.locks[x.owner_id]&&!s.unitPhaseLocks?.[x.id])){
    const t=trial(ship),e=effectiveCondition(t,s.turn),available=e.sensorStrength+(e.sensorStrength?t.powerAllocation.extraEW:0);
    if(s.scenario?.terrainType==='nebula'){t.ewAllocation={turn:s.turn,defensive:0,offensive:{},elint:{defensive:{},disruption:{},blanket:0},available,closeCombatReserve:0,unallocated:available};markShip(s,ship);record(s,'ew_automatic',{shipId:ship.id,reason:'Nebula prevents electronic warfare'});changed=true;continue;}
    const hull=hullProfile(t.libraryId),backup=hasBackupCommand(hull);
    // A surviving alternative C&C is a player decision even when current sensors are disabled.
    if(backup&&availableCommandSystems(hull,t).length>1)continue;
    const g=graviticShieldConfig(hull);if(Object.values(g?.emitters??{}).some(x=>x.projector&&graviticEmitterOnline(g,t.advancedSystems,t.powerAllocation,x.id,s.turn,e.destroyedSystems,t.powerAllocation?.deactivated??[])))continue;
    const fixed=fixedEWForUnits(e.ewLock,attackShips(s)),previous=fixed?fixed.defensive+Object.values(fixed.offensive).reduce((a,b)=>a+b,0)+elintBudget(fixed.elint):0;
    const meteorDecision=(s.scenario?.terrainHazards??[]).some(h=>h.type==='meteor-swarm')&&meteorDefenceChoices({ship,hull,trial:t,turn:s.turn}).length>0;
    const pingDecision=available>0&&inDarkMatter(s,ship);
    if(!meteorDecision&&!pingDecision&&!fighterAdaptiveOptionsForOwner(s,ship.owner_id).length&&!adaptiveDecisionRequired(t,s.turn)&&!cssAdaptiveDecisionRequired(t.chameleon,s.turn)&&(available===0||fixed&&available>=previous&&(!e.offensiveLimited||Object.values(fixed.offensive).reduce((a,b)=>a+b,0)<=Math.floor(available/2)))){commitAdaptiveDecision(t,s.turn);if(chameleonDisguised(t.chameleon)&&apparentAdaptiveArmour(t.chameleon))t.chameleon=commitCSSAdaptiveEW(t.chameleon,hullProfile(t.chameleon.disguiseHullId),s.turn,{});t.ewAllocation={turn:s.turn,...(backup?{commandSystemId:currentCommandSystem(hull,t)}:{}),defensive:available&&fixed?fixed.defensive:0,offensive:available&&fixed?fixed.offensive:{},elint:available&&fixed?structuredClone(fixed.elint||{}):{},available,closeCombatReserve:0,pingEW:0,unallocated:Math.max(0,available-(available?previous:0))};markShip(s,ship);changed=true;record(s,'ew_automatic',{shipId:ship.id,reason:available?'Command-Fixed Allocation':'No Active Sensors'});}
   }
   if(members(s).every(p=>s.locks[p])){finishEW(s,die);changed=true;}

  return changed;
 },
 movement:(s,die,context)=>{
  if(!(true))return false;
  let changed=false;
  const {members,requiredActors,beginFighterOrders}=context;
   const actor=requiredActors(s)[0],ship=s.operations?currentMover(s):s.ships.find(x=>x.owner_id===actor);
   if(ship&&sourceGrapple(s,ship.id)&&!grappleTransferOptions({...s,grappleMoverId:ship.id},ship.owner_id).some(o=>o.canDeliver||o.recover.length)){recordDewMovementEnd(s,ship);s.unitLocks[ship.id]=true;changed=true;}
   else if(ship&&(!s.operations||!['shuttle','fighter-flight'].includes(currentMover(s)?.kind))&&!tractorTargetLink(s,ship.id)&&!sourceGrapple(s,ship.id)&&trial(ship).movement.state.remaining===0&&!(ship.owner_id!==s.passivePlayerId&&requiresFinalMovementDecision(ship,s.turn))&&!hasMovementOptions(ship,s.turn,s.mapPreset)&&shadowHalfOptions(s,ship).length<2&&!hangarGrappleOptions(s,ship).length){if(s.operations){recordDewMovementEnd(s,ship);s.unitLocks[ship.id]=true;}else s.locks[actor]=true;record(s,'movement_automatic',{shipId:ship.id,reason:'No Remaining Movement Or Working Manoeuvre'});changed=true;}
   if(s.operations?!currentMover(s):members(s).every(p=>s.locks[p])){resolveWhirlpoolDrift(s,'after',die);moveBattleWaveforms(s,die);if((s.hyperspaceWhirlpoolState||s.hyperspaceWaveformState)&&context.checkVictory(s))return true;beginFighterOrders(s);changed=true;}

  return changed;
 },
 fire_commit:(s,die,context)=>{
  if(!(true))return false;
  let changed=false;
  const {members,next,markShip,attackShips}=context;
   const ships=attackShips(s);
   for(const ship of ships.filter(x=>!['shuttle','fighter-flight'].includes(x.kind)&&live(x,s.turn)&&!s.locks[x.owner_id]&&!s.unitPhaseLocks?.[x.id])){
    const enemies=ships.filter(x=>x.owner_id!==ship.owner_id&&(['shuttle','fighter-flight'].includes(x.kind)||live(x,s.turn)));
    const hull=hullProfile(trial(ship).libraryId);
    const any=isPlanetCrackerHull(hull)?planetCrackerAvailable(s,ship):hull.powerModel==='capacitor'?modernFireAvailable(ship,s.turn):hull.weaponMounts.some(m=>{
     if(m.weaponId==='vortex-disruptor')return vortexDisruptorOptions(s,ship).some(o=>o.mountId===m.id);
     if(ballisticProfile(m.weaponId)||['gravity-net','pulsar-mine'].includes(m.weaponId))return false;
     const w=hull.weapons.find(w=>w.id===m.weaponId),a=trial(ship).advancedSystems?.sustained?.[m.id];
     const ordinary=Array.from({length:independentGunCount(m.weaponId)},(_,i)=>i+1).some(gun=>weaponReadiness({trial:trial(ship),mountId:m.id,turn:s.turn,gun,rateOfFireTurns:w.firingOptions.length>1?Math.min(...w.firingOptions.map(o=>o.turns)):null}).ready)&&enemies.some(enemy=>__arc({shooter:ship,target:enemy,arc:m.arc,sameHexPrevious:ship.sameHexPrevious?.[enemy.id]??null}).allowed);
     if(ordinary)return true;
     if(!a||!w.modes.includes('Sustained')||!weaponReadiness({trial:trial(ship),mountId:m.id,turn:s.turn,mode:'Sustained'}).ready)return false;
     return enemies.some(enemy=>{try{return advancedFireReadiness({weapon:w,trial:trial(ship),mountId:m.id,turn:s.turn,order:{mode:'Sustained'},conditions:verifiedSustainedConditions({source:ship,target:enemy,mount:m,turn:s.turn})}).ready;}catch{return false;}});
    });
    const ballisticChoice=(s.ballisticSalvos??[]).some(a=>a.sourceId===ship.id&&!a.cancelled&&!a.resolved)||incomingBallisticShips(s,ships,ship.owner_id).some(a=>hull.weaponMounts.some(m=>hull.weapons.find(w=>w.id===m.weaponId)?.intercept<0));
    if(!any&&!ballisticChoice&&!dewShipEntries(s,ships,ship.owner_id).length&&!mineShotOptions(s,ship,ships).length&&!(shadowBombLaunchOptions(s,ship)?.maximum>0)){s.declarations.push({playerId:ship.owner_id,fire:{shots:[]}});markShip(s,ship);record(s,'fire_automatic',{shipId:ship.id,reason:'No Legal Weapon Fire'});changed=true;}
   }
   if(members(s).every(p=>s.locks[p])){next(s,'fire_resolution');record(s,'fire_revealed',{declarations:s.declarations});changed=true;}

  return changed;
 },
 fire_resolution:(s,die,context)=>{
  if(!(true&&!s.combatStarted))return false;
  let changed=false;
  const {members,attackShips,combat}=context;
   const ships=attackShips(s);
   for(const ship of ships.filter(x=>!['shuttle','fighter-flight'].includes(x.kind)&&live(x,s.turn)&&!s.locks[x.owner_id]).filter((x,i,a)=>a.findIndex(y=>y.owner_id===x.owner_id)===i)){
    const incoming=s.declarations.flatMap(d=>d.fire.shots.filter(x=>x.role==='offensive'&&ships.some(y=>y.id===x.targetId&&y.owner_id===ship.owner_id)));
    const reserves=s.declarations.filter(d=>d.playerId===ship.owner_id).flatMap(d=>d.fire.shots.filter(x=>x.role==='defensive'));
    const boundary=incomingShipAspects(s.declarations,ships,ship.owner_id).size>0;
    const canIntercept=reserves.some(reserve=>incoming.some(shot=>{try{return validateDefensiveAssignment({playerId:ship.owner_id,ships,declarations:s.declarations,assignments:[{shipId:reserve.shipId,mountId:reserve.mountId,gun:reserve.gun,attackId:attackId(shot)}]}).assignments.length>0;}catch{return false;}}));
    const flyerIncoming=Object.values(s.flyerOrders??{}).flat().filter(o=>ships.some(x=>x.id===o.targetId&&x.owner_id===ship.owner_id));
    const fighterOrders=Object.values(s.fighterOrders??{}).flat();
    const fighterDefence=fighterOrders.filter(o=>o.role==='defensive').some(o=>{const flight=ships.find(x=>x.id===o.attackerId&&x.owner_id===ship.owner_id);if(!flight)return false;return incoming.some(shot=>{try{const source=ships.find(x=>x.id===shot.shipId),targets=shotTargets(shot,ships),h=hullProfile(source.public_state.libraryId),w=h.weapons.find(w=>w.id===h.weaponMounts.find(m=>m.id===shot.mountId).weaponId),attack={id:attackId(shot),source,target:targets[0],targets,interceptable:weaponTypeForRecord(w).interceptable===true},g=fighterDefensiveReserve(flight,s.turn,o.weaponId).groups[0];return !!resolveFighterDefensiveFire({flight,turn:s.turn,weaponId:o.weaponId,assignments:[{groupId:g.id,attackId:attack.id}],attacks:[attack]}).modifiers[attack.id];}catch{return false;}});});
    if(!boundary&&!canIntercept&&!fighterDefence&&!dewShipEntries(s,ships,ship.owner_id).length&&!flyerIncoming.length&&!incomingBallisticShips(s,ships,ship.owner_id).length&&!battleShieldDecisions(s,ships,ship.owner_id).length){s.defences.push({playerId:ship.owner_id,defence:{assignments:[]},directions:{}});s.locks[ship.owner_id]=true;record(s,'defence_automatic',{shipId:ship.id,reason:'No Defensive Decision Required'});changed=true;}
   }
   if(members(s).every(p=>s.locks[p])){combat(s,die);changed=true;}

  return changed;
 }
});
