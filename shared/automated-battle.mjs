import {finishTirrithPatrolTurn} from './tirrith-patrols.mjs';
import {deployTirrithCarrier} from './tirrith-patrol-deployment.mjs';
import {neutralFixedGateTargets,commitFixedGateDamage,neutralGateChoice,finishFixedGateTurn} from './fixed-gate-targets.mjs';
import {surrenderPrompt} from './ship-surrender.mjs';
import {survivingIndependentOwners} from './campaign-fighters.mjs';
import {advanceCampaignReadiness} from './campaign-readiness.mjs';
import {settleDewShipTier} from './battle-dew-ship-combat.mjs';
import {closeDewActivationResearchTurn} from './battle-dew-mines.mjs';
import {reinforcementOwners,prepareReinforcementFormation,settleReinforcementClosure,deployArrivedReinforcements} from './jump-reinforcements.mjs';
import {resolveWhirlpoolDrift} from './battle-hyperspace-whirlpool.mjs';
import {resumeGravityNet} from './battle-gravity-net.mjs';
import {finishMovementStart} from './battle-movement-phase.mjs';
import {resetMineDetectionSpend} from './battle-minefield.mjs';
import {capturedPilotOwners,resolveCapturedPilotFire} from './captured-pilot-battle.mjs';
import {npcScenarioStatus,npcScenarioOutcome} from './battle-ai-scenario.mjs';
import {refreshShadowTelepathy,shadowTelepathActors,applyShadowPsiInitiative,startShadowPsiMovement,finishShadowPsiMovement} from './shadow-special-battle.mjs';
import {scenarioAutonomousOwners} from './shadow-autonomous-scenario.mjs';
import {sampleEnergyCloud} from './shadow-energy-cloud.mjs';
import {isShadowFighter as shadowPolarityFlight} from './shadow-fighter-bombs.mjs';
import {expandPlanetaryDebris,terrainBlockingHexes} from './terrain-physical.mjs';
import {resolveRapidsAtTurnEnd} from './battle-hyperspace-rapids.mjs';
import {reconcileShadowBombs,finishShadowFighterTurn,refreshShadowFighterControl,shadowFighterDischargeActors} from './shadow-fighter-bomb-battle.mjs';
import {pendingVortexTransits,finishVortexTransits} from './shadow-vortex-battle.mjs';
import {finishShadowPhases,reconcileShadowRescueDestruction} from './shadow-phase-battle.mjs';
import {hasShadowDiffusers} from './shadow-diffusers.mjs';
import {settlePlanetCrackerTier} from './planet-cracker-battle.mjs';
import {finishCSSBurstCriticals} from './chameleon-burst-journal.mjs';
import {shieldProjectionSnapshot} from './advanced-defences.mjs';
import {finishCSSDefenceCriticals} from './chameleon-defences.mjs';
import {chameleonDisguised} from './chameleon-sensors.mjs';
import {startEnormousCollisions} from './enormous-collision.mjs';
import {enormousEWActors} from './enormous-ew.mjs';
import {isStarbase,rotateStarbase} from './starbase-rules.mjs';
import {hullProfile as baseHull} from './hull-registry.mjs';
import {hullProfile} from './hull-registry.mjs';
import {refreshSatelliteControl,satellitePivotOptions} from './orbital-satellite.mjs';
import {finishShipMissileTransfers} from './ship-missile-technology.mjs';
import {reconcileBattleCargo} from './battle-cargo.mjs';
import {startGravityNet} from './battle-gravity-net.mjs';
import {resolveGravityAtTurnEnd} from './terrain-hazard-events.mjs';
import {applyDeferredStructureArmourLoss} from './deferred-structure-armour.mjs';
import {applyBattleElectroPulseDropouts} from './electro-pulse-resolution.mjs';
import {phaseRule} from './battle-phase-registry.mjs';
import {failBattle as fail,trialOf as trial,liveShip as live,livingShipOwners as members,recordBattleEvent as record} from './battle-state-access.mjs';
import {loseRecoveredObjects} from './recovery-objects.mjs';
import {dropoutExplanation} from './roll-presentation.mjs';
import {resolveEmMissileFighterDropouts} from './confederation-em-fighter.mjs';
import {processFighterRepairs} from './fighter-repair.mjs';
import {repairActors,snapshotRepairTurn} from './battle-self-repair.mjs';
import {finishFighterCriticals} from './fighter-support.mjs';
import {podActors,refreshPods} from './breaching-pod-battle.mjs';
import {grappleActors,refreshGrapples} from './grappling-claw-battle.mjs';
import {refreshMarineSatellites} from './marine-mission-effects.mjs';
import {crashActors,marineActors,resolveMarineCaptures} from './boarding-battle.mjs';

import {executeWithDice} from './battle-dice.mjs';
import {scopedDice} from './dice.mjs';
import {laterTierShieldChoice} from './advanced-defences.mjs';
import {beginTractorPhase,refreshTractorLinks} from './battle-tractors.mjs';
import {activeCombatFlyers} from './flyer-shuttle.mjs';
import {COMBAT_FLYER,armedShuttleProfile,flyerDropout} from './combat-flyers.mjs';
import {combatFlyerTargeting,prepareCombatFlyerShipAttack} from './flyer-fire.mjs';
import {shuttleBoxes} from './flyer-shuttle.mjs';
import {finishSustainedMovement} from './sustained-movement-history.mjs';
import {applyExposure} from './advanced-defences.mjs';
import {finishAdvancedPowerTurn} from './advanced-ship-state.mjs';
import {laterFighterInterception} from './later-tier-defence.mjs';
import {dispatchBattleCommand} from './battle-command-dispatch.mjs';
import {runPassiveActions} from './battle-passive.mjs';
import {aiControllerPolicy} from './opponent-behaviour.mjs';
import {advanceAutomaticPhases} from './battle-automatic-phases.mjs';
import {finishEWPhase} from './battle-ew-phase.mjs';
import {coordinateCombat,resolveShipTier} from './battle-combat-phase.mjs';
import {initialiseMovementPhase} from './battle-movement-phase.mjs';

import {initialiseBattle} from './battle-initialisation.mjs';
import {beginBattleUnreliableTurn} from './battle-unreliable.mjs';
import {closeCombatTargets,shipAegisOptions,activeAegisTargets} from './close-combat-ew.mjs';
import {prepareFighterShipTier,advanceFighterShipTier} from './fighter-ship-tier.mjs';
import {resolveCSSGroupedTier,prepareCSSGroupedTier,replayCSSGroupedTier} from './chameleon-grouped-tier.mjs';
import {queueCSSGroupedDamage} from './chameleon-private-phase.mjs';
import {fighterShipPreview} from './fighter-ship-combat.mjs';
import {fighterWeaponReadiness as currentFighterWeaponReadiness} from './fighter-weapons.mjs';
import {fighterFlightData as currentFighterFlightData} from './fighter-catalog.mjs';
import {fighterTargeting} from './fighter-targeting.mjs';

import {prepareFighterExchange,fighterExchangePrompt,finishFighterExchange} from './fighter-combat.mjs';
import {resolveSmallCraftMineFire} from './battle-small-craft-mine-fire.mjs';
import {carrierEscapeOptions,carrierEscapePresentation,applyCarrierEscape} from './carrier-escape.mjs';

import {effectiveCCEWReserve} from './elint.mjs';

import {activeShuttles,activeFighterFlights,shuttleCombatUnit,hangarOptions,closePoint,settleJumpClosure} from './vorchan-operations.mjs';

import {applyRailLoss,leastOccupiedRail} from './carrier-bay-operations.mjs';
import {beginCriticals} from './guided-criticals.mjs';
import {launchPhaseRequired} from './ballistic-battle.mjs';
import {hasDarkMatterZones} from './dark-matter-battle.mjs';

import {effectiveCondition,projectTrial,rollDie,finishShipTurn} from './ship-condition.mjs';
import {PLAY_PHASES,RULES_REVISION,SCENARIO_RULES} from './battle-phase-data.mjs';
import {buildBattleView} from './battle-view.mjs';
import {hasBattleChameleon,refreshBattleChameleons} from './battle-chameleon.mjs';
export {PLAY_PHASES,RULES_REVISION,SCENARIO_RULES};
const int=(n,min=0)=>Number.isInteger(n)&&n>=min;
export function createBattle(rows,players,mapPreset='standard',{passivePlayerId=null,opponentBehaviour='passive',aiPlayers=null,combatFlow='guided',operations=false,mapEnvironment,interactiveDice=false,scenario=SCENARIO_RULES,initialDie,minefieldResearch=null,skipInitialDamageIds=[],campaignFlights=[]}={}){
 const battle=initialiseBattle(rows,players,mapPreset,{passivePlayerId,opponentBehaviour,aiPlayers,combatFlow,operations,mapEnvironment,interactiveDice,scenario,initialDie,minefieldResearch,skipInitialDamageIds,campaignFlights});
 if(battle.scenario?.npcScenario){updateNpcProgress(battle,0);const outcome=npcScenarioOutcome(battle.scenario.npcScenario,battle.npcInitialOwners,battle.npcInitialOwners,battle.npcObjectiveStatus,0);if(outcome){finishNpcBattle(battle,outcome);return battle;}}
 return completePassiveActions(battle);
}
import {privatePhaseActor} from './battle-private-phases.mjs';
export function requiredActors(s){
 if(s.status!=='active'||s.dimensionalClosureReady===true||s.dimensionalTurnReady===true)return [];
 for(const key of ['diceRequest','carrierEscape','ballisticPending','energyMinePending','pulsarPending','meteorPending','minePending','dewPending','collisionPending','podPending','grapplePending','forcedJumpPending'])if(s[key])return [s[key].actorId];
 const privateActor=privatePhaseActor(s);if(privateActor)return [privateActor];
 const surrender=surrenderPrompt(s);if(surrender)return [surrender.to];
 const specific=phaseRule(s.phase)?.requiredActors?.(s,{attackShips,ccewEligible});
 return specific??members(s).filter(id=>!s.locks[id]);
}
function markShip(s,ship){s.unitPhaseLocks??={};s.unitPhaseLocks[ship.id]=true;if(s.ships.filter(x=>x.owner_id===ship.owner_id&&live(x,s.turn)).every(x=>s.unitPhaseLocks[x.id]))s.locks[ship.owner_id]=true;}
function next(s,phase){s.phase=phase;s.locks={};s.unitPhaseLocks={};s.unitPhaseStamp=s.turn+':'+phase;record(s,'phase_advanced',{to:phase});}
function updateNpcProgress(s,completedTurn=s.turn-1){
 const cfg=s.scenario?.npcScenario;if(!cfg||s.status!=='active')return;
 const units=s.ships.map(u=>({id:u.id,owner_id:u.owner_id,q:u.q,r:u.r,withdrawn:u.withdrawn,escaped:u.escaped,destroyed:effectiveCondition(trial(u),s.turn).shipDestroyed}));
 const status=npcScenarioStatus(cfg,units,completedTurn,s.npcObjectiveStatus??[]);
 s.npcObjectiveStatus=status.objectives;
 for(const change of status.changes)record(s,'npc_objective_resolved',change);
}
function finishNpcBattle(s,outcome){s.status='finished';s.npcOutcome=outcome;s.winner=outcome.winners.length===1?outcome.winners[0]:null;record(s,'battle_finished',{winner:s.winner,...outcome});}
function checkVictory(s,die=rollDie){
 if(s.shadowTelepaths)refreshShadowTelepathy(s);
 reconcileShadowBombs(s);
 reconcileShadowRescueDestruction(s);
 refreshShadowFighterControl(s);
 refreshBattleChameleons(s,effectiveCondition);
 refreshPods(s);refreshGrapples(s);refreshTractorLinks(s);refreshSatelliteControl(s,hullProfile,effectiveCondition);
 if(s.operations){
  if(s.carrierEscape)return false;
  for(const ship of s.ships){
   if(!effectiveCondition(trial(ship),s.turn).shipDestroyed||ship.escapeResolved)continue;
   loseRecoveredObjects(s,ship);
   const o=carrierEscapeOptions(s,ship,scopedDice(die,{actorId:ship.owner_id,unitId:ship.id,label:'Carrier Escape',presentation:carrierEscapePresentation(s,ship)})(20));
   if(!o.craft.length){ship.escapeResolved=true;continue;}
   record(s,'carrier_escape_roll',{shipId:ship.id,roll:o.roll,count:o.count});
   if(o.count>0&&o.count<o.craft.length){s.carrierEscape=o;return false;}
   applyCarrierEscape(s,o,o.actorId,o.count?o.craft.map(x=>x.id):[]);ship.escapeResolved=true;
  }
 }
 if(s.operations)reconcileBattleCargo(s);
 if(pendingVortexTransits(s))return false;
 const alive=s.ships.filter(x=>live(x,s.turn)&&!trial(x).osatControlLost);
 // Local dimensional boards may legitimately contain only one fleet.
 // The separate coordinator owns global victory and absence checks.
 if(s.dimensionalBoard===true&&alive.length>0)return false;
 const survivingOwners=[...new Set([...alive.map(x=>x.owner_id),...scenarioAutonomousOwners(s),...survivingIndependentOwners(s),...(alive.length?reinforcementOwners(s):[])])];
 if(s.scenario?.npcScenario){
  updateNpcProgress(s);
  const cfg=s.scenario.npcScenario;
  s.npcInitialOwners??=[...new Set(s.ships.map(x=>x.owner_id))];
  const outcome=npcScenarioOutcome(cfg,s.npcInitialOwners,survivingOwners,s.npcObjectiveStatus??[],s.npcCompletedTurn??s.turn-1);
  if(outcome){finishNpcBattle(s,outcome);return true;}
  return false;
 }
 if(survivingOwners.length<2){s.status='finished';s.winner=survivingOwners[0]??null;record(s,'battle_finished',{winner:s.winner});return true;}return false;
}
function startMovement(s,die=rollDie){prepareReinforcementFormation(s,die);if(s.shadowTelepaths){refreshShadowTelepathy(s);startShadowPsiMovement(s);}refreshShadowFighterControl(s);return initialiseMovementPhase(s,{next,checkVictory:s=>checkVictory(s,die),die});}
function attackShips(s){const units=s.ships.map(x=>{const t=projectTrial(trial(x),s.turn);const targets=s.closeCombatEW?.[x.id]?.targets||{};const aegis=activeAegisTargets(x,s.turn,s.closeCombatEW?.[x.id]?.aegis?.assignments);t.ewAllocation={...t.ewAllocation,closeCombatTargets:targets,...(Object.keys(aegis).length?{aegisTargets:aegis}:{})};return {...x,private_state:{trial:t},sameHexPrevious:s.approaches[x.id]||{}};}).concat(s.operations?[...activeShuttles(s).map(x=>({...shuttleCombatUnit(x),sameHexPrevious:s.approaches?.[x.id]||{}})),...activeFighterFlights(s).map(f=>({...f,sameHexPrevious:s.approaches?.[f.id]||{}}))]:[]);return shieldProjectionSnapshot([...units,...neutralFixedGateTargets(s)],s.turn,{terrain:s.scenario?.terrainType??s.mapEnvironment});}
function endTurn(s,die){
 if(!settleDewShipTier(s,die))return;
 reconcileShadowBombs(s);
 settlePlanetCrackerTier(s);
 refreshPods(s);
 refreshGrapples(s);

 if(s.operations&&s.fighterOrders&&s.fighterResolvedTurn!==s.turn){
  const flights=activeFighterFlights(s).map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]||{}})),shuttles=activeShuttles(s).map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]||{}})),small=[...flights,...shuttles],geometry=(a,b,o)=>{const g=fighterTargeting(a,b,{blockingHexes:terrainBlockingHexes(s.scenario),weaponId:o.weaponId??'primary',defenderDirection:s.fighterAspects?.find(x=>x.attackerId===a.id&&x.targetId===b.id)?.direction});return {...g,allowed:g.ready};};
  const orders=Object.values(s.fighterOrders).flat().filter(o=>flights.some(f=>f.id===o.attackerId)&&small.some(f=>f.id===o.targetId));
  const flyerOrders=Object.values(s.flyerOrders??{}).flat().filter(o=>shuttles.some(f=>f.id===o.attackerId&&f.craftType)&&small.some(f=>f.id===o.targetId));
  if(!s.fighterAspects){s.fighterAspects=orders.flatMap(o=>{const a=flights.find(f=>f.id===o.attackerId),b=small.find(f=>f.id===o.targetId),g=fighterTargeting(a,b,{blockingHexes:terrainBlockingHexes(s.scenario),weaponId:o.weaponId??'primary'});return g.incoming.choices?[{...o,actorId:b.owner_id,choices:g.incoming.choices,direction:Object.assign({},...s.defences.map(d=>d.directions||{}))[a.id+':'+b.id]??null}]:[];});}
  for(const o of flyerOrders){if(s.fighterAspects.some(a=>a.attackerId===o.attackerId&&a.targetId===o.targetId))continue;const a=small.find(x=>x.id===o.attackerId),b=small.find(x=>x.id===o.targetId),g=combatFlyerTargeting(a,b,{blockingHexes:terrainBlockingHexes(s.scenario),gun:o.gun,turn:s.turn});if(g.incoming.requiresChoice)s.fighterAspects.push({...o,actorId:b.owner_id,choices:g.incoming.choices,direction:Object.assign({},...s.defences.map(d=>d.directions||{}))[a.id+':'+b.id]??null});}
  if(s.fighterAspects.some(x=>!x.direction)){next(s,'fighter_aspect');return;}
  s.fighterResolvedTurn=s.turn;
  {const allIntercepts=laterFighterInterception(s,attackShips(s),false);
  s.fighterExchange=prepareFighterExchange(flights,orders,geometry,die,s.turn,allIntercepts,{shuttles,flyerOrders,aspects:s.fighterAspects,ships:s.ships.filter(x=>live(x,s.turn)),ewContext:{units:attackShips(s),initial:s.ewSnapshot,disruptions:s.elintDisruptions}});record(s,'fighter_attacks_revealed',{attacks:s.fighterExchange.attacks});if(s.combatFlow==='guided'&&s.fighterExchange.attacks.length){s.fighterResultQueue=s.fighterExchange.attacks.map(a=>({actorId:small.find(f=>f.id===a.attackerId).owner_id,attackId:a.attackId,result:a.result,intercept:a.intercept,presentation:a.presentation,attackerId:a.attackerId,targetId:a.targetId}));s.fighterResultTier='exchange';next(s,'fighter_attack_result');return;}if(fighterExchangePrompt(s.fighterExchange)){next(s,'fighter_damage');return;}finishFighterCombat(s,die);return;}
 }
 if(s.operations&&s.flyerDropoutResolvedTurn!==s.turn){for(const f of activeCombatFlyers(s)){if(armedShuttleProfile(f)!==COMBAT_FLYER||f.lastDamagedTurn!==s.turn||shuttleBoxes(f)-f.damage>=10)continue;const roll=scopedDice(die,{actorId:f.owner_id,unitId:f.id,label:'Combat Flyer Drop-Out',presentation:dropoutExplanation(shuttleBoxes(f)-f.damage)})(10),n=flyerDropout({...f,kind:'combat-flyer'},{turn:s.turn,roll,phase:'dropout'});Object.assign(f,n,{kind:'shuttle'});record(s,'combat_flyer_dropout',{craftId:f.id,roll,remaining:shuttleBoxes(f)-f.damage,droppedOut:f.status==='dropped-out'});}s.flyerDropoutResolvedTurn=s.turn;}
 if(s.operations)resolveSmallCraftMineFire(s,die);
 if(s.operations&&s.fighterOrders&&s.fighterShipResolvedTurn!==s.turn){
  const flights=activeFighterFlights(s).map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]||{}})),flyers=activeCombatFlyers(s).map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]||{}})),ships=attackShips(s).filter(x=>x.neutralInstallation||s.ships.some(u=>u.id===x.id)&&live(x,s.turn));
  const flyerOrders=Object.values(s.flyerOrders??{}).flat().filter(o=>flyers.some(f=>f.id===o.attackerId)&&ships.some(x=>x.id===o.targetId));
  const orders=Object.values(s.fighterOrders).flat().filter(o=>ships.some(x=>x.id===o.targetId)&&flights.some(x=>x.id===o.attackerId)).filter(o=>{const f=flights.find(x=>x.id===o.attackerId);if(!o.weaponId?.startsWith('snap-')&&!shadowPolarityFlight(f))return true;return currentFighterWeaponReadiness(currentFighterFlightData(f.flightType),f,s.turn).some(w=>w.id===(o.weaponId??'primary')&&w.ready);});
  const aspects=s.fighterAspects??=[];
  const committedDirections=Object.assign({},...s.defences.map(d=>d.directions||{}));
  for(const o of orders){
   if(aspects.some(a=>a.attackerId===o.attackerId&&a.targetId===o.targetId))continue;
   const a=flights.find(x=>x.id===o.attackerId),b=ships.find(x=>x.id===o.targetId);
   const p=fighterShipPreview(a,b,{blockingHexes:terrainBlockingHexes(s.scenario),turn:s.turn,weaponId:o.weaponId??'primary'});
   if(p.incoming.requiresChoice)aspects.push({...o,actorId:b.owner_id,choices:p.incoming.choices,direction:committedDirections[a.id+':'+b.id]??null});
  }
  for(const o of flyerOrders){
   if(aspects.some(a=>a.attackerId===o.attackerId&&a.targetId===o.targetId))continue;
   const a=flyers.find(x=>x.id===o.attackerId),b=ships.find(x=>x.id===o.targetId),p=combatFlyerTargeting(a,b,{blockingHexes:terrainBlockingHexes(s.scenario),turn:s.turn,gun:o.gun});
   if(p.incoming.requiresChoice)aspects.push({...o,actorId:b.owner_id,choices:p.incoming.choices,direction:committedDirections[a.id+':'+b.id]??null});
  }
  s.fighterAspects=aspects;
  if(aspects.some(a=>!a.direction)){next(s,'fighter_aspect');return;}
  if(!s.fighterShipTier){
   const intercepts=laterFighterInterception(s,attackShips(s),true);
   const shieldChoices=Object.assign({},...s.defences.map(d=>d.shieldChoices??{}));
   if(hasBattleChameleon(s)){
    if((s.cssInteractiveResearch!==2&&flyerOrders.length)||(s.fighterCollateralAttacks??[]).length)fail('CSS combat flyer or fighter collateral resolution is not enabled');
    const entries=orders.map(o=>{
     const flight=flights.find(f=>f.id===o.attackerId),target=ships.find(x=>x.id===o.targetId),weaponId=o.weaponId??'primary',id=JSON.stringify(['fighter-flight',flight.id,s.turn,weaponId]);
     return {flight,target,interception:intercepts[id]?.total??0,options:{turn:s.turn,weaponId,defenderDirection:aspects.find(x=>x.attackerId===flight.id&&x.targetId===target.id)?.direction??null,selectedShieldId:laterTierShieldChoice({attacker:flight,target,turn:s.turn,selectedId:shieldChoices[id]})}};
    });
    for(const order of flyerOrders){
     const flyer=flyers.find(f=>f.id===order.attackerId),target=ships.find(x=>x.id===order.targetId),id=JSON.stringify(['combat-flyer',flyer.id,s.turn,order.gun]);
     entries.push({flyer,target,order,interception:intercepts[id]?.total??0,options:{defenderDirection:aspects.find(x=>x.attackerId===flyer.id&&x.targetId===target.id)?.direction??null,selectedShieldId:laterTierShieldChoice({attacker:flyer,target,turn:s.turn,selectedId:shieldChoices[id]})}});
    }
    const args={kind:'fighter',entries,targets:ships.filter(x=>entries.some(e=>e.target.id===x.id)),turn:s.turn};
    let r;
    if(s.cssInteractiveResearch===2){
     s.cssGroupedTier??=prepareCSSGroupedTier(args,die);
     r=replayCSSGroupedTier(s.cssGroupedTier,{interactivePrivate:true});
     if(r.pending){queueCSSGroupedDamage(s,r.pending);return;}
     delete s.cssGroupedTier;
    }else r=resolveCSSGroupedTier(args,die);
    for(const update of r.flightUpdates)Object.assign(s.fighterFlights.find(f=>f.id===update.id),update);
    for(const update of r.craftUpdates??[])Object.assign(s.shuttles.find(f=>f.id===update.id),{weaponHistory:update.weaponHistory});
    for(const ship of s.ships){
     const row=r.states[ship.id];if(!row)continue;
     const t=trial(ship);t.condition.damage=row.real;
     if(row.css)t.chameleon={...row.css,combatJournal:[...(row.css.combatJournal??[]),...r.privateResults.filter(a=>a.targetId===ship.id).map(a=>({...a,turn:s.turn,kind:'fighter'}))].slice(-200)};
     for(const e of row.exposures??[])applyExposure(t,{...e,turn:s.turn});
     ship.private_state.trial=projectTrial(t,s.turn);
    }
    record(s,'css_grouped_fire',{kind:'fighter',attacks:r.publicResults});
    s.fighterShipResolvedTurn=s.turn;s.fighterShipTier=null;
    refreshBattleChameleons(s,effectiveCondition);
    return endTurn(s,die);
   }
   s.fighterShipTier=prepareFighterShipTier({flights,ships,orders,turn:s.turn,aspects,intercepts,shieldChoices,ewContext:{units:attackShips(s),initial:s.ewSnapshot,disruptions:s.elintDisruptions,firstOneRules:s.scenario?.firstOneRules}},die);
   s.fighterShipTier.baseSectionChoices=structuredClone(s.baseSectionChoices??{});
   for(const a of s.fighterShipTier.attacks)Object.assign(s.fighterFlights.find(f=>f.id===a.attackerId),a.flight);
   for(const o of flyerOrders){
    const flyer=flyers.find(f=>f.id===o.attackerId),target=ships.find(x=>x.id===o.targetId);
    const a=prepareCombatFlyerShipAttack(flyer,target,o,s.turn,die,{defenderDirection:aspects.find(x=>x.attackerId===flyer.id&&x.targetId===target.id)?.direction??null,intercepts,selectedShieldId:laterTierShieldChoice({attacker:flyer,target,turn:s.turn,selectedId:shieldChoices[JSON.stringify(['combat-flyer',flyer.id,s.turn,o.gun])]})});
    Object.assign(flyer,a.flyer);Object.assign(s.shuttles.find(x=>x.id===flyer.id),a.flyer);s.fighterShipTier.attacks.push(a);
   }
   const directAttacks=[...s.fighterShipTier.attacks];s.fighterShipTier.attacks.unshift(...(s.fighterCollateralAttacks??[]));s.fighterCollateralAttacks=[];
   record(s,'fighter_ship_attacks',{attacks:s.fighterShipTier.attacks,skipped:s.fighterShipTier.skipped});
   if(s.combatFlow==='guided'&&directAttacks.length){s.fighterResultQueue=directAttacks.map(a=>({actorId:[...flights,...flyers].find(f=>f.id===a.attackerId).owner_id,attackId:a.attackId,result:a.result,intercept:a.intercept,presentation:a.presentation,attackerId:a.attackerId,targetId:a.targetId}));s.fighterResultTier='ship';next(s,'fighter_attack_result');return;}
  }
  if(!resolveFighterShipDamage(s,{},die))return;
 }
 if(s.operations){
  resolveCapturedPilotFire(s,die);applyBattleElectroPulseDropouts(s,record);
  if(s.emMissileDropoutsResolvedTurn!==s.turn){const r=resolveEmMissileFighterDropouts(s.fighterFlights??[],s.turn,die);s.fighterFlights=r.flights;for(const event of r.events)record(s,'em_missile_fighter_dropout',event);s.emMissileDropoutsResolvedTurn=s.turn;}
 }
 if(s.operations&&marineActors(s).length){next(s,'marine_attack');return;}
 if(s.operations){resolveMarineCaptures(s,die);finishFighterCriticals(s,die,record);}
 if((s.combatFlow!=='automatic'||s.ships.some(ship=>hasShadowDiffusers(hullProfile(trial(ship).libraryId))))&&beginCriticals(s))return;
 for(const ship of s.ships){const t=trial(ship);if(chameleonDisguised(t.chameleon)&&t.chameleon.apparentDefences){
  const apparent=finishCSSDefenceCriticals(t.chameleon,hullProfile(t.chameleon.disguiseHullId),s.turn,scopedDice(die,{actorId:ship.owner_id,unitId:ship.id,label:'End Of Turn Check'}));t.chameleon=apparent.css;
  if(apparent.results.length)record(s,'css_apparent_defence_criticals',{shipId:ship.id,results:apparent.results});
 }
 if(chameleonDisguised(t.chameleon)){const burst=finishCSSBurstCriticals(t.chameleon,s.turn,scopedDice(die,{actorId:ship.owner_id,unitId:ship.id,label:'End Of Turn Check'}));t.chameleon=burst.css;if(burst.results.length)record(s,'css_apparent_burst_criticals',{shipId:ship.id,results:burst.results});}
 const before=trial(ship).condition.damage,resolved=finishShipTurn(trial(ship),s.turn,scopedDice(die,{actorId:ship.owner_id,unitId:ship.id,label:'End Of Turn Check',...(chameleonDisguised(trial(ship).chameleon)?{privateTo:ship.owner_id}:{})}),ids=>leastOccupiedRail(s,ship,ids));ship.private_state.trial=resolved.trial;
 for(const result of resolved.results)applyRailLoss(s,ship,result);
 for(const event of applyDeferredStructureArmourLoss(before).events)record(s,'structure_armour_reduced',{shipId:ship.id,...event});record(s,'critical_checks',{shipId:ship.id,results:resolved.results});}
 postTurn(s,die);
}
function resolveFighterShipDamage(s,choices,die=null){
 const previousAttack=s.fighterShipTier.attackIndex,previousGroup=s.fighterShipTier.groupIndex;
 const r=advanceFighterShipTier(s.fighterShipTier,Object.fromEntries([...s.ships.map(x=>[x.id,trial(x).condition.damage]),...(s.jumpPoints??[]).filter(p=>p.fixedGate&&p.condition).map(p=>[p.id,p.condition.damage])]),choices,die);
 s.fighterShipTier=r.tier;s.baseSectionChoices=r.tier.baseSectionChoices??s.baseSectionChoices??{};
 for(const ship of s.ships){const t=trial(ship);t.condition.damage=r.states[ship.id];for(const result of r.log.filter(x=>x.targetId===ship.id))for(const e of result.exposures??[])applyExposure(t,{...e,turn:s.turn});ship.private_state.trial=projectTrial(t,s.turn);}
 commitFixedGateDamage(s,r.states);
 record(s,'fighter_ship_damage',{outcomes:r.log});
 s.fighterShipPending=r.pending;s.fighterShipChoices=r.pending&&r.tier.attackIndex===previousAttack&&r.tier.groupIndex===previousGroup?choices:{};
 if(r.pending){const neutral=neutralGateChoice(s,r.pending,die);if(neutral){const key={system:'systemChoice',hitChart:'sideChoice',regenerative:'regenerativeFacing'}[r.pending.choiceType];if(!key)throw new RangeError('Unsupported neutral fighter damage choice');return resolveFighterShipDamage(s,{...s.fighterShipChoices,[key]:neutral.value},die);}next(s,'fighter_ship_damage');return false;}
 s.fighterShipResolvedTurn=s.turn;s.fighterShipTier=null;return true;
}
function finishEW(s,die){return finishEWPhase(s,die,{attackShips,next,beginJump});}
function beginJump(s,die=rollDie){if(s.shadowTelepaths&&s.telepathyPhaseTurn!==s.turn){s.telepathyPhaseTurn=s.turn;next(s,'telepathic_attacks');refreshShadowTelepathy(s);if(shadowTelepathActors(s).length)return;}if(s.phase==='telepathic_attacks'&&applyShadowPsiInitiative(s))initiativeOrder(s,die);if(hasDarkMatterZones(s)&&s.ballisticLaunchTurn!==s.turn&&launchPhaseRequired(s,attackShips(s))){s.ballisticOrders=[];next(s,'ballistic_launch');return;}if(!s.operations){startMovement(s,die);return;}next(s,'jump_formation');}
function postTurn(s,die){
 // Resolve the end-of-turn displacement before closing or activating vortices.
 // The original end-of-turn placement is retained; no ordinary fire phase is rerun.
 if(s.operations&&(s.scenario?.hyperspaceRapids?.length||(s.scenario?.terrainHazards??[]).some(h=>h.type==='gravity'))){if(!resolveRapidsAtTurnEnd(s,'post-turn',die)||!resolveGravityAtTurnEnd(s,die,'post-turn'))return;}
 if(s.operations)finishVortexTransits(s);
 if(s.operations)reconcileBattleCargo(s);
 if(s.operations)processFighterRepairs(s,{hangarOptions,live,record});
 if(s.operations){s.combatStarted=false;for(const ship of s.ships){const o=hangarOptions(s,ship);if(o.capacity===0)for(const x of s.shuttles.filter(x=>(x.carrierId===ship.id&&x.status==='aboard'||x.capturedBy===ship.id&&x.status==='captured'))){x.status='destroyed';x.damage=shuttleBoxes(x);record(s,'shuttle_lost_in_hangar',{shipId:ship.id,shuttleId:x.id});}}}
 if(!s.operations){completeTurn(s,die);return;}
 settleReinforcementClosure(s);finishFixedGateTurn(s,die);settleJumpClosure(s);
 if(checkVictory(s,die))return;
 next(s,'vortex_closure');
 if(s.dimensionalBoard===true)s.dimensionalClosureReady=true;
}
function completeTurn(s,die=rollDie){
 if(s.operations)reconcileBattleCargo(s);
 if(checkVictory(s,die))return;
 if(s.operations&&s.phase==='hangar'&&beginTractorPhase(s)){next(s,'link_unlink');return;}
 // All combat, critical checks, hangar and tractor orders have finished.
 // Only owners with a legal, optional repair decision enter Adjust Ship Systems.
 if(s.shadowFighterDischargePreparedTurn!==s.turn){
 if(repairActors(s).length){if(s.phase!=='adjust'){s.combatStarted=false;next(s,'adjust');}return;}
 // Legacy saves already beyond closure may still need their original drift.
 if(!resolveRapidsAtTurnEnd(s,'complete-turn',die)||!resolveGravityAtTurnEnd(s,die,'complete-turn'))return;
 if(s.operations)finishVortexTransits(s);
 for(const ship of s.ships.filter(x=>live(x,s.turn))){const t=trial(ship);const result=finishShipMissileTransfers(hullProfile(t.libraryId),t,s.turn,effectiveCondition(t,s.turn).destroyedSystems);ship.private_state.trial=result.trial;}
 for(const ship of s.ships.filter(x=>live(x,s.turn)))if(trial(ship).advancedSystems)ship.private_state.trial=finishAdvancedPowerTurn(trial(ship),s.turn);
 s.shadowFighterDischargePreparedTurn=s.turn;
 }
 if(s.operations&&shadowFighterDischargeActors(s).length){if(s.phase!=='shadow_fighter_discharge')next(s,'shadow_fighter_discharge');return;}
 finishShadowFighterTurn(s);finishShadowPhases(s);for(const ship of s.ships.filter(x=>live(x,s.turn)))finishBattleWarp(ship,s.turn,die,(type,details)=>record(s,type,details));if(s.scenario?.npcScenario){s.npcCompletedTurn=s.turn;updateNpcProgress(s,s.turn);}if(checkVictory(s,die))return;
 if(s.shadowTelepaths)for(const ship of s.ships)delete trial(ship).shadowTelepathControl;
 finishTirrithPatrolTurn(s,(b,p,owner)=>deployTirrithCarrier(b,p,owner,die));closeDewActivationResearchTurn(s);s.turn++;deployArrivedReinforcements(s);resetMineDetectionSpend(s);delete s.planetCrackerTier;delete s.baseSectionChoices;delete s.baseSectionInitial;delete s.collisionEntries;delete s.collisionQueue;delete s.collisionPending;delete s.electroPulseDropouts;snapshotRepairTurn(s);refreshMarineSatellites(s);delete s.ballisticOrders;delete s.ballisticSalvos;delete s.ballisticTier;delete s.ballisticPending;delete s.energyMinePending;delete s.energyMineTier;delete s.pulsarPending;delete s.pulsarResume;delete s.meteorPending;delete s.pulsarLedgers;s.attacks=[];s.declarations=[];s.defences=[];s.dice=[];s.choices={};s.pending=[];s.combatStarted=false;s.resolution=null;s.damageRolled=false;s.fireSnapshot=null;
 next(s,'power');
 sampleEnergyCloud(s);
 beginBattleUnreliableTurn(s,die);
 if(s.scenario?.id==='campaign-encounter')advanceCampaignReadiness(s,die);
 if(s.dimensionalBoard===true)s.dimensionalTurnReady=true;
}
function combat(s,die){return coordinateCombat(s,die,{attackShips,members,endTurn});}
function resolveTier(s,die){return resolveShipTier(s,die,{attackShips,members,endTurn});}
function beginFighterOrders(s){
 if(s.shadowTelepaths){refreshShadowTelepathy(s);finishShadowPsiMovement(s);}
 expandPlanetaryDebris(s);
 refreshShadowFighterControl(s);
 if(startGravityNet(s)){next(s,'weapon_movement');return;}
 finishSustainedMovement(s);
 for(const ship of s.ships.filter(x=>live(x,s.turn)&&isStarbase(baseHull(trial(x).libraryId)))){
  const rotated=rotateStarbase(baseHull(trial(ship).libraryId),ship,s.turn);
  if(rotated.baseRotatedTurn===s.turn&&ship.baseRotatedTurn!==s.turn){const before=ship.facing;ship.facing=rotated.facing;ship.baseRotatedTurn=s.turn;const m=trial(ship).movement?.state;if(m)Object.assign(m,{facing:ship.facing,motionFacing:ship.facing});s.journal.push({turn:s.turn,phase:'combat_pivot',type:'starbase_rotated',shipId:ship.id,before,facing:ship.facing,direction:ship.baseRotation});}
 }
 s.osatPivotOwners=[...new Set(satellitePivotOptions(s,hullProfile,effectiveCondition).map(x=>x.ownerId))];
 if(activeFighterFlights(s).length||activeCombatFlyers(s).length||s.osatPivotOwners.length){next(s,'combat_pivot');return;}
 openFighterOrders(s);
}
function ccewUnits(s){return [...activeFighterFlights(s),...activeShuttles(s).map(x=>({...x,id:x.carrierId+'-shuttle-flight',label:'Shuttle Group · '+(s.ships.find(y=>y.id===x.carrierId)?.label||x.carrierId)}))];}
function ccewEligible(s){return s.ships.filter(x=>live(x,s.turn)&&(effectiveCCEWReserve(x,s.elintDisruptions,s.ships,s.ewSnapshot??s.ships)>0&&closeCombatTargets(x,ccewUnits(s)).length||shipAegisOptions(x,ccewUnits(s),s.turn)?.targets.length));}
function openFighterOrders(s){
 // All physical boarding approaches are inside the published CSS detection
 // radius. Resolve contact before generating actual-hull boarding options.
 refreshBattleChameleons(s,effectiveCondition);
 if(s.enormousEWTurn!==s.turn){s.enormousEWTurn=s.turn;s.locks={};if(enormousEWActors(s).length){next(s,'enormous_ew');return;}}
 if(s.operations&&s.boardingApproachTurn!==s.turn){s.boardingApproachTurn=s.turn;if(crashActors({...s,locks:{}}).length||grappleActors({...s,locks:{}}).length||podActors({...s,locks:{}}).length){next(s,'boarding_approach');return;}}
 s.closeCombatEW={};
 if(ccewEligible(s).length){s.closeCombatEW={};next(s,'close_combat_ew');return;}
 startFighterDeclarations(s);
}
function startFighterDeclarations(s){
 if(startEnormousCollisions(s)){if(s.phase!=='collision_resolution')next(s,'collision_resolution');return;}
 const flights=activeFighterFlights(s),flyers=activeCombatFlyers(s);s.fighterOrders={};s.flyerOrders={};s.capturedPilotOrders={};s.smallCraftMineOrders={};s.fighterExchange=null;s.fighterAspects=null;s.fighterResultQueue=[];s.fighterResultTier=null;s.fighterShipChoices={};
 if(!capturedPilotOwners(s).length&&![...flights,...flyers].some(f=>s.ships.some(x=>x.owner_id!==f.owner_id&&live(x,s.turn)))&&new Set(flights.map(f=>f.owner_id)).size<2){next(s,'fire_commit');return;}
 s.fighterOrders={};s.fighterExchange=null;next(s,'fighter_orders');
}
function finishFighterCombat(s,die){
 const result=finishFighterExchange(s.fighterExchange,die);
 for(const f of result.flights){const existing=s.fighterFlights.find(x=>x.id===f.id);Object.assign(existing,f);}
 for(const f of result.shuttles??[]){const existing=s.shuttles.find(x=>x.id===f.id);Object.assign(existing,f);}
 record(s,'fighter_exchange_resolved',{checks:result.checks,damage:result.damageLog});s.fighterCollateralAttacks=s.fighterExchange.collateralAttacks??[];s.fighterExchange=null;endTurn(s,die);
}
// Trusted coordinator only; no client command exposes these gates.
export function releaseDimensionalLocalClosure(state,die=rollDie){
 if(state.dimensionalBoard!==true||state.phase!=='vortex_closure'||state.dimensionalClosureReady!==true)fail('Local board is not sealed for dimensional closure');
 const s=structuredClone(state);s.journal=[];delete s.dimensionalClosureReady;settleAutomaticActions(s,die);return s;
}
function settleAutomaticActions(s,die){return advanceAutomaticPhases(s,die,{members,next,markShip,checkVictory:s=>checkVictory(s,die),startMovement,completeTurn:s=>completeTurn(s,die),attackShips,finishEW,requiredActors,beginFighterOrders,startFighterDeclarations,combat});}
function resumeForcedMovement(s,continuation,die){
 if(continuation==='post-turn')postTurn(s,die);
 else if(continuation==='complete-turn')completeTurn(s,die);
 else if(continuation==='whirlpool-before'){if(resolveWhirlpoolDrift(s,'before',die))finishMovementStart(s,x=>checkVictory(x,die));}
 else if(continuation==='whirlpool-after'){/* Automatic movement completion resumes the saved drift. */}
 else if(continuation==='gravity-net'){if(resumeGravityNet(s)&&!checkVictory(s,die))beginFighterOrders(s);}
 else fail('Unknown forced movement continuation');
}
function executeCommand(state,playerId,command,die=rollDie){const result=executeWithDice(state,playerId,command,die,(base,actor,action,port)=>refreshBattleChameleons(dispatchBattleCommand(base,actor,action,port,{requiredActors,checkVictory:s=>checkVictory(s,port),settleAutomaticActions,ccewEligible,ccewUnits,startFighterDeclarations,openFighterOrders,next,endTurn,finishFighterCombat,resolveFighterShipDamage:(s,c)=>resolveFighterShipDamage(s,c,port),markShip,attackShips,finishEW,beginJump,startMovement,completeTurn:s=>completeTurn(s,port),beginFighterOrders,combat,postTurn:s=>postTurn(s,port),resumeForcedMovement:(s,kind)=>resumeForcedMovement(s,kind,port),resolveTier}),effectiveCondition));if(!result.diceRequest)updateNpcProgress(result);return result;}
// The passive opponent uses the same validated commands and rules as a player.
// Only server-authored controller identities are permitted.
export function completePassiveActions(state,die=rollDie){return runPassiveActions(state,die,{requiredActors,ccewEligible,attackShips,executeCommand});}
export function canContinueAI(state){const required=requiredActors(state);return !!(state.aiPlayers||state.passivePlayerId)&&required.length>0&&required.every(id=>aiControllerPolicy(state,id)!==null);}
export function executeBattle(state,playerId,command,die=rollDie){
 if(aiControllerPolicy(state,playerId)!==null)fail('The passive opponent is controlled by the server');
 if(command?.type==='continue-ai'){if(!canContinueAI(state))fail('No AI-only action is waiting');return completePassiveActions({...state,journal:[]},die);}
 const next=executeCommand(state,playerId,command,die);
 // AI target memory is metadata, not an order: retain it across dice checkpoint replay.
 if(state.aiTargets)next.aiTargets={...state.aiTargets};
 return completePassiveActions(next,die);
}
export function battleView(s,playerId){if(hasBattleChameleon(s))fail('Chameleon battle views are unavailable until private combat and journal integration is complete');return buildBattleView(s,playerId,{requiredActors,ccewEligible,ccewUnits});}

// Isolated offline research only: one authoritative command, no passive actor persisted.
export function executeResearchStep(state,actorId,policy,die){
 if(state.interactiveDice||state.passivePlayerId||state.aiPlayers||!requiredActors(state).includes(actorId))fail('Invalid research step');
 const nextState=runPassiveActions({...state,passivePlayerId:actorId},die,{requiredActors,ccewEligible,attackShips,executeCommand,policy,stepOnly:true});
 return {...nextState,passivePlayerId:null};
}
import {finishBattleWarp} from './battle-warp.mjs';
