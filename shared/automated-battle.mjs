import {loseRecoveredObjects} from './recovery-objects.mjs';
import {dropoutExplanation} from './roll-presentation.mjs';
import {processFighterRepairs} from './fighter-repair.mjs';
import {repairActors,snapshotRepairTurn} from './battle-self-repair.mjs';
import {finishFighterCriticals} from './fighter-support.mjs';
import {podActors,refreshPods} from './breaching-pod-battle.mjs';
import {grappleActors,refreshGrapples} from './grappling-claw-battle.mjs';
import {refreshMarineSatellites} from './marine-mission-effects.mjs';
import {crashActors,marineActors,resolveMarineCaptures} from './boarding-battle.mjs';
import {ballisticLaunchActors} from './ballistic-battle.mjs';
import {executeWithDice} from './battle-dice.mjs';
import {scopedDice} from './dice.mjs';
import {laterTierShieldChoice} from './advanced-defences.mjs';
import {tractorActors,beginTractorPhase,refreshTractorLinks} from './battle-tractors.mjs';
import {activeCombatFlyers} from './flyer-shuttle.mjs';
import {COMBAT_FLYER,armedShuttleProfile,flyerDropout} from './combat-flyers.mjs';
import {combatFlyerTargeting,prepareCombatFlyerShipAttack} from './flyer-fire.mjs';
import {shuttleBoxes} from './flyer-shuttle.mjs';
import {finishSustainedMovement} from './sustained-movement-history.mjs';
import {applyExposure} from './advanced-defences.mjs';
import {finishAdvancedPowerTurn} from './advanced-ship-state.mjs';
import {interceptModifiers} from './weapon-interception.mjs';
import {fighterFlightStatus as interceptionFlightStatus} from './centauri-combat-data.mjs';
import {dispatchBattleCommand} from './battle-command-dispatch.mjs';
import {runPassiveActions} from './battle-passive.mjs';
import {advanceAutomaticPhases} from './battle-automatic-phases.mjs';
import {finishEWPhase} from './battle-ew-phase.mjs';
import {coordinateCombat,resolveShipTier} from './battle-combat-phase.mjs';
import {initialiseMovementPhase} from './battle-movement-phase.mjs';

import {initialiseBattle} from './battle-initialisation.mjs';
import {closeCombatTargets} from './close-combat-ew.mjs';
import {prepareFighterShipTier,advanceFighterShipTier} from './fighter-ship-tier.mjs';
import {fighterShipPreview} from './fighter-ship-combat.mjs';
import {fighterTargeting} from './fighter-targeting.mjs';

import {prepareFighterExchange,fighterExchangePrompt,finishFighterExchange} from './fighter-combat.mjs';
import {carrierEscapeOptions,carrierEscapePresentation,applyCarrierEscape} from './carrier-escape.mjs';

import {effectiveCCEWReserve} from './elint.mjs';

import {activeShuttles,activeFighterFlights,currentMover,shuttleCombatUnit,hangarOptions,closePoint} from './vorchan-operations.mjs';

import {beginCriticals} from './guided-criticals.mjs';

import {effectiveCondition,projectTrial,rollDie,finishShipTurn} from './ship-condition.mjs';
import {PLAY_PHASES,RULES_REVISION,SCENARIO_RULES} from './battle-phase-data.mjs';
import {buildBattleView} from './battle-view.mjs';
export {PLAY_PHASES,RULES_REVISION,SCENARIO_RULES};
const fail=m=>{throw new RangeError(m)};
const int=(n,min=0)=>Number.isInteger(n)&&n>=min;
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const members=s=>[...new Set(s.ships.filter(x=>live(x,s.turn)).map(x=>x.owner_id))];
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
export function createBattle(rows,players,mapPreset='standard',{passivePlayerId=null,combatFlow='guided',operations=false,mapEnvironment,interactiveDice=false,scenario=SCENARIO_RULES}={}){
 return completePassiveActions(initialiseBattle(rows,players,mapPreset,{passivePlayerId,combatFlow,operations,mapEnvironment,interactiveDice,scenario}));
}
export function requiredActors(s){
 if(s.status!=='active')return [];
 if(s.diceRequest)return [s.diceRequest.actorId];
 if(s.carrierEscape)return [s.carrierEscape.actorId];
 if(s.ballisticPending)return [s.ballisticPending.actorId];
 if(s.podPending)return [s.podPending.actorId];
 if(s.grapplePending)return [s.grapplePending.actorId];
 if(s.phase==='boarding_approach')return [...new Set([...crashActors(s),...grappleActors(s),...podActors(s)])];
 if(s.phase==='marine_attack')return marineActors(s);
 if(s.phase==='link_unlink')return tractorActors(s);
 if(s.phase==='adjust')return repairActors(s);
 if(s.phase==='ballistic_launch')return ballisticLaunchActors(s,attackShips(s));
 if(s.phase==='close_combat_ew')return [...new Set(ccewEligible(s).filter(x=>!Object.hasOwn(s.closeCombatEW,x.id)).map(x=>x.owner_id))];
 if(s.phase==='combat_pivot')return [...new Set([...activeFighterFlights(s),...activeCombatFlyers(s)].map(f=>f.owner_id))].filter(id=>!s.locks[id]);
 if(s.phase==='fighter_orders')return [...new Set([...activeFighterFlights(s),...activeCombatFlyers(s)].map(f=>f.owner_id))].filter(id=>!Object.hasOwn(s.fighterOrders||{},id));
 if(s.phase==='fighter_attack_result')return [s.fighterResultQueue?.[0]?.actorId].filter(Boolean);
 if(s.phase==='fighter_ship_damage')return [s.fighterShipPending.actorId];
 if(s.phase==='fighter_aspect')return [s.fighterAspects.find(x=>!x.direction)?.actorId].filter(Boolean);
 if(s.phase==='fighter_damage')return [fighterExchangePrompt(s.fighterExchange)?.actorId].filter(Boolean);
 if(s.phase==='critical_resolution'&&s.criticalResolution)return [s.criticalResolution.actorId];
 if(s.phase==='ew_disruption')return [s.elintDisruptions.find(x=>x.removed===null)?.actorId].filter(Boolean);
 const players=members(s);
 if(s.operations&&s.phase==='movement'){const unit=currentMover(s);return unit?[unit.owner_id]:[];}
 if(s.phase==='movement')return (s.moveOrder||[]).filter(id=>!s.locks[id]&&live(s.ships.find(x=>x.owner_id===id),s.turn)).slice(0,1);
 if(s.phase==='fire_resolution'&&s.resolution)return [s.resolution.actorId];
 if(s.phase==='fire_resolution'&&s.combatStarted)return [...new Set((s.pending||[]).map(x=>[...s.ships,...(s.fighterFlights||[])].find(y=>y.id===x.targetId)?.owner_id).filter(Boolean))];
 return players.filter(id=>!s.locks[id]);
}
function markShip(s,ship){s.unitPhaseLocks??={};s.unitPhaseLocks[ship.id]=true;if(s.ships.filter(x=>x.owner_id===ship.owner_id&&live(x,s.turn)).every(x=>s.unitPhaseLocks[x.id]))s.locks[ship.owner_id]=true;}
function next(s,phase){s.phase=phase;s.locks={};s.unitPhaseLocks={};s.unitPhaseStamp=s.turn+':'+phase;record(s,'phase_advanced',{to:phase});}
function checkVictory(s,die=rollDie){
 refreshPods(s);refreshGrapples(s);refreshTractorLinks(s);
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
 const alive=s.ships.filter(x=>live(x,s.turn));
 if(new Set(alive.map(x=>x.owner_id)).size<2){s.status='finished';s.winner=alive[0]?.owner_id||null;record(s,'battle_finished',{winner:s.winner});return true;}return false;
}
function startMovement(s,die=rollDie){return initialiseMovementPhase(s,{next,checkVictory:s=>checkVictory(s,die),die});}
function attackShips(s){return s.ships.map(x=>{const t=projectTrial(trial(x),s.turn);const targets=s.closeCombatEW?.[x.id]?.targets||{};t.ewAllocation={...t.ewAllocation,closeCombatTargets:targets};return {...x,private_state:{trial:t},sameHexPrevious:s.approaches[x.id]||{}};}).concat(s.operations?[...activeShuttles(s).map(x=>({...shuttleCombatUnit(x),sameHexPrevious:s.approaches?.[x.id]||{}})),...activeFighterFlights(s).map(f=>({...f,sameHexPrevious:s.approaches?.[f.id]||{}}))]:[]);}
function endTurn(s,die){
 refreshPods(s);
 refreshGrapples(s);

 if(s.operations&&s.fighterOrders&&s.fighterResolvedTurn!==s.turn){
  const flights=activeFighterFlights(s).map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]||{}})),shuttles=activeShuttles(s).map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]||{}})),small=[...flights,...shuttles],geometry=(a,b,o)=>{const g=fighterTargeting(a,b,{weaponId:o.weaponId??'primary',defenderDirection:s.fighterAspects?.find(x=>x.attackerId===a.id&&x.targetId===b.id)?.direction});return {...g,allowed:g.ready};};
  const orders=Object.values(s.fighterOrders).flat().filter(o=>flights.some(f=>f.id===o.attackerId)&&small.some(f=>f.id===o.targetId));
  const flyerOrders=Object.values(s.flyerOrders??{}).flat().filter(o=>shuttles.some(f=>f.id===o.attackerId&&f.craftType)&&small.some(f=>f.id===o.targetId));
  if(!s.fighterAspects){s.fighterAspects=orders.flatMap(o=>{const a=flights.find(f=>f.id===o.attackerId),b=small.find(f=>f.id===o.targetId),g=fighterTargeting(a,b,{weaponId:o.weaponId??'primary'});return g.incoming.choices?[{...o,actorId:b.owner_id,choices:g.incoming.choices,direction:Object.assign({},...s.defences.map(d=>d.directions||{}))[a.id+':'+b.id]??null}]:[];});}
  for(const o of flyerOrders){if(s.fighterAspects.some(a=>a.attackerId===o.attackerId&&a.targetId===o.targetId))continue;const a=small.find(x=>x.id===o.attackerId),b=small.find(x=>x.id===o.targetId),g=combatFlyerTargeting(a,b,{gun:o.gun,turn:s.turn});if(g.incoming.requiresChoice)s.fighterAspects.push({...o,actorId:b.owner_id,choices:g.incoming.choices,direction:Object.assign({},...s.defences.map(d=>d.directions||{}))[a.id+':'+b.id]??null});}
  if(s.fighterAspects.some(x=>!x.direction)){next(s,'fighter_aspect');return;}
  s.fighterResolvedTurn=s.turn;
  {const intercepts={};for(const d of s.defences)for(const [id,m] of Object.entries(d.fighterModifiers||{})){const v=intercepts[id]??={total:0,contributions:[]};v.total+=m.total;v.contributions.push(...m.contributions);}
  const committed=[...new Map(s.defences.flatMap(d=>d.fighterAttacks||[]).map(a=>[a.id,a])).values()];
  const allIntercepts=committed.length?interceptModifiers({declarations:s.declarations,defences:s.defences,ships:s.fireSnapshot||attackShips(s),fighterAttacks:committed,fighterModifiers:intercepts}):intercepts;
  s.fighterExchange=prepareFighterExchange(flights,orders,geometry,die,s.turn,allIntercepts,{shuttles,flyerOrders,aspects:s.fighterAspects,ships:s.ships.filter(x=>live(x,s.turn))});record(s,'fighter_attacks_revealed',{attacks:s.fighterExchange.attacks});if(s.combatFlow==='guided'&&s.fighterExchange.attacks.length){s.fighterResultQueue=s.fighterExchange.attacks.map(a=>({actorId:small.find(f=>f.id===a.attackerId).owner_id,attackId:a.attackId,result:a.result,intercept:a.intercept,presentation:a.presentation,attackerId:a.attackerId,targetId:a.targetId}));s.fighterResultTier='exchange';next(s,'fighter_attack_result');return;}if(fighterExchangePrompt(s.fighterExchange)){next(s,'fighter_damage');return;}finishFighterCombat(s,die);return;}
 }
 if(s.operations&&s.flyerDropoutResolvedTurn!==s.turn){for(const f of activeCombatFlyers(s)){if(armedShuttleProfile(f)!==COMBAT_FLYER||f.lastDamagedTurn!==s.turn||shuttleBoxes(f)-f.damage>=10)continue;const roll=scopedDice(die,{actorId:f.owner_id,unitId:f.id,label:'Combat Flyer Drop-Out',presentation:dropoutExplanation(shuttleBoxes(f)-f.damage)})(10),n=flyerDropout({...f,kind:'combat-flyer'},{turn:s.turn,roll,phase:'dropout'});Object.assign(f,n,{kind:'shuttle'});record(s,'combat_flyer_dropout',{craftId:f.id,roll,remaining:shuttleBoxes(f)-f.damage,droppedOut:f.status==='dropped-out'});}s.flyerDropoutResolvedTurn=s.turn;}
 if(s.operations&&s.fighterOrders&&s.fighterShipResolvedTurn!==s.turn){
  const flights=activeFighterFlights(s).map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]||{}})),flyers=activeCombatFlyers(s).map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]||{}})),ships=s.ships.filter(x=>live(x,s.turn));
  const flyerOrders=Object.values(s.flyerOrders??{}).flat().filter(o=>flyers.some(f=>f.id===o.attackerId)&&ships.some(x=>x.id===o.targetId));
  const orders=Object.values(s.fighterOrders).flat().filter(o=>ships.some(x=>x.id===o.targetId)&&flights.some(x=>x.id===o.attackerId));
  const aspects=s.fighterAspects??=[];
  const committedDirections=Object.assign({},...s.defences.map(d=>d.directions||{}));
  for(const o of orders){
   if(aspects.some(a=>a.attackerId===o.attackerId&&a.targetId===o.targetId))continue;
   const a=flights.find(x=>x.id===o.attackerId),b=ships.find(x=>x.id===o.targetId);
   const p=fighterShipPreview(a,b,{turn:s.turn,weaponId:o.weaponId??'primary'});
   if(p.incoming.requiresChoice)aspects.push({...o,actorId:b.owner_id,choices:p.incoming.choices,direction:committedDirections[a.id+':'+b.id]??null});
  }
  for(const o of flyerOrders){
   if(aspects.some(a=>a.attackerId===o.attackerId&&a.targetId===o.targetId))continue;
   const a=flyers.find(x=>x.id===o.attackerId),b=ships.find(x=>x.id===o.targetId),p=combatFlyerTargeting(a,b,{turn:s.turn,gun:o.gun});
   if(p.incoming.requiresChoice)aspects.push({...o,actorId:b.owner_id,choices:p.incoming.choices,direction:committedDirections[a.id+':'+b.id]??null});
  }
  s.fighterAspects=aspects;
  if(aspects.some(a=>!a.direction)){next(s,'fighter_aspect');return;}
  if(!s.fighterShipTier){
   const committed=[...new Map(s.defences.flatMap(d=>d.fighterAttacks||[]).map(a=>[a.id,a])).values()];
   const fighterAttacks=committed.map(a=>({...a,direction:committedDirections[a.source.id+':'+a.target.id]??a.direction,flightSize:a.source.craftType?1:Math.max(1,interceptionFlightStatus(s.fighterFlights.find(f=>f.id===a.source.id)||a.source).activeCount)}));
   const fighterModifiers={};for(const d of s.defences)for(const [id,m] of Object.entries(d.fighterModifiers||{})){const v=fighterModifiers[id]??={total:0,contributions:[]};v.total+=m.total;v.contributions.push(...m.contributions);}
   const intercepts=interceptModifiers({declarations:s.declarations,defences:s.defences,ships:s.fireSnapshot||attackShips(s),fighterAttacks,fighterModifiers});
   const shieldChoices=Object.assign({},...s.defences.map(d=>d.shieldChoices??{}));
   s.fighterShipTier=prepareFighterShipTier({flights,ships,orders,turn:s.turn,aspects,intercepts,shieldChoices},die);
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
 if(s.operations&&marineActors(s).length){next(s,'marine_attack');return;}
 if(s.operations){resolveMarineCaptures(s,die);finishFighterCriticals(s,die,record);}
 if(s.combatFlow!=='automatic'&&beginCriticals(s))return;
 for(const ship of s.ships){const resolved=finishShipTurn(trial(ship),s.turn,scopedDice(die,{actorId:ship.owner_id,unitId:ship.id,label:'End Of Turn Check'}));ship.private_state.trial=resolved.trial;record(s,'critical_checks',{shipId:ship.id,results:resolved.results});}
 postTurn(s,die);
}
function resolveFighterShipDamage(s,choices,die=null){
 const previousAttack=s.fighterShipTier.attackIndex,previousGroup=s.fighterShipTier.groupIndex;
 const r=advanceFighterShipTier(s.fighterShipTier,Object.fromEntries(s.ships.map(x=>[x.id,trial(x).condition.damage])),choices,die);
 s.fighterShipTier=r.tier;
 for(const ship of s.ships){const t=trial(ship);t.condition.damage=r.states[ship.id];for(const result of r.log.filter(x=>x.targetId===ship.id))for(const e of result.exposures??[])applyExposure(t,{...e,turn:s.turn});ship.private_state.trial=projectTrial(t,s.turn);}
 record(s,'fighter_ship_damage',{outcomes:r.log});
 s.fighterShipPending=r.pending;s.fighterShipChoices=r.pending&&r.tier.attackIndex===previousAttack&&r.tier.groupIndex===previousGroup?choices:{};
 if(r.pending){next(s,'fighter_ship_damage');return false;}
 s.fighterShipResolvedTurn=s.turn;s.fighterShipTier=null;return true;
}
function finishEW(s,die){return finishEWPhase(s,die,{attackShips,next,beginJump});}
function beginJump(s,die=rollDie){if(!s.operations){startMovement(s,die);return;}next(s,'jump_formation');}
function postTurn(s,die){
 if(s.operations)processFighterRepairs(s,{hangarOptions,live,record});
 if(s.operations){s.combatStarted=false;for(const ship of s.ships){const o=hangarOptions(s,ship);if(o.capacity===0)for(const x of s.shuttles.filter(x=>(x.carrierId===ship.id&&x.status==='aboard'||x.capturedBy===ship.id&&x.status==='captured'))){x.status='destroyed';x.damage=shuttleBoxes(x);record(s,'shuttle_lost_in_hangar',{shipId:ship.id,shuttleId:x.id});}}}
 if(!s.operations){completeTurn(s,die);return;}
 for(const p of s.jumpPoints){
  if(p.status==='forming'){p.status='open';record(s,'jump_point_activated',{pointId:p.id,shipId:p.shipId,activeTurn:p.activeTurn});}
  else if(p.status==='open'){const ship=s.ships.find(x=>x.id===p.shipId),e=effectiveCondition(trial(ship),s.turn);if(p.forcedClose||ship.withdrawn||e.shipDestroyed||e.powerOff||e.destroyedSystems.includes('jump_aft_centre')||s.turn>=p.activeTurn+3)closePoint(s,p);}
 }
 next(s,'vortex_closure');
}
function completeTurn(s,die=rollDie){
 if(checkVictory(s,die))return;
 if(s.operations&&s.phase==='hangar'&&beginTractorPhase(s)){next(s,'link_unlink');return;}
 // All combat, critical checks, hangar and tractor orders have finished.
 // Only owners with a legal, optional repair decision enter Adjust Ship Systems.
 if(repairActors(s).length){if(s.phase!=='adjust'){s.combatStarted=false;next(s,'adjust');}return;}
 for(const ship of s.ships.filter(x=>live(x,s.turn)))if(trial(ship).advancedSystems)ship.private_state.trial=finishAdvancedPowerTurn(trial(ship),s.turn);
 s.turn++;snapshotRepairTurn(s);refreshMarineSatellites(s);delete s.ballisticOrders;delete s.ballisticSalvos;delete s.ballisticTier;delete s.ballisticPending;s.attacks=[];s.declarations=[];s.defences=[];s.dice=[];s.choices={};s.pending=[];s.combatStarted=false;s.resolution=null;s.damageRolled=false;s.fireSnapshot=null;
 next(s,'power');
}
function combat(s,die){return coordinateCombat(s,die,{attackShips,members,endTurn});}
function resolveTier(s,die){return resolveShipTier(s,die,{attackShips,members,endTurn});}
function beginFighterOrders(s){
 finishSustainedMovement(s);
 if(activeFighterFlights(s).length||activeCombatFlyers(s).length){next(s,'combat_pivot');return;}
 openFighterOrders(s);
}
function ccewUnits(s){return [...activeFighterFlights(s),...activeShuttles(s).map(x=>({...x,id:x.carrierId+'-shuttle-flight',label:'Shuttle Group · '+(s.ships.find(y=>y.id===x.carrierId)?.label||x.carrierId)}))];}
function ccewEligible(s){return s.ships.filter(x=>live(x,s.turn)&&effectiveCCEWReserve(x,s.elintDisruptions)>0&&closeCombatTargets(x,ccewUnits(s)).length);}
function openFighterOrders(s){
 if(s.operations&&s.boardingApproachTurn!==s.turn){s.boardingApproachTurn=s.turn;if(crashActors({...s,locks:{}}).length||grappleActors({...s,locks:{}}).length||podActors({...s,locks:{}}).length){next(s,'boarding_approach');return;}}
 s.closeCombatEW={};
 if(ccewEligible(s).length){s.closeCombatEW={};next(s,'close_combat_ew');return;}
 startFighterDeclarations(s);
}
function startFighterDeclarations(s){
 const flights=activeFighterFlights(s),flyers=activeCombatFlyers(s);s.fighterOrders={};s.flyerOrders={};s.fighterExchange=null;s.fighterAspects=null;s.fighterResultQueue=[];s.fighterResultTier=null;s.fighterShipChoices={};
 if(![...flights,...flyers].some(f=>s.ships.some(x=>x.owner_id!==f.owner_id&&live(x,s.turn)))&&new Set(flights.map(f=>f.owner_id)).size<2){next(s,'fire_commit');return;}
 s.fighterOrders={};s.fighterExchange=null;next(s,'fighter_orders');
}
function finishFighterCombat(s,die){
 const result=finishFighterExchange(s.fighterExchange,die);
 for(const f of result.flights){const existing=s.fighterFlights.find(x=>x.id===f.id);Object.assign(existing,f);}
 for(const f of result.shuttles??[]){const existing=s.shuttles.find(x=>x.id===f.id);Object.assign(existing,f);}
 record(s,'fighter_exchange_resolved',{checks:result.checks,damage:result.damageLog});s.fighterCollateralAttacks=s.fighterExchange.collateralAttacks??[];s.fighterExchange=null;endTurn(s,die);
}
function settleAutomaticActions(s,die){return advanceAutomaticPhases(s,die,{members,next,markShip,checkVictory:s=>checkVictory(s,die),startMovement,completeTurn:s=>completeTurn(s,die),attackShips,finishEW,requiredActors,beginFighterOrders,combat});}
function executeCommand(state,playerId,command,die=rollDie){return executeWithDice(state,playerId,command,die,(base,actor,action,port)=>dispatchBattleCommand(base,actor,action,port,{requiredActors,checkVictory:s=>checkVictory(s,port),settleAutomaticActions,ccewEligible,ccewUnits,startFighterDeclarations,openFighterOrders,next,endTurn,finishFighterCombat,resolveFighterShipDamage:(s,c)=>resolveFighterShipDamage(s,c,port),markShip,attackShips,finishEW,beginJump,startMovement,completeTurn:s=>completeTurn(s,port),beginFighterOrders,combat,postTurn:s=>postTurn(s,port),resolveTier}));}
// The passive opponent uses the same validated commands and rules as a player.
// Only the server sets passivePlayerId, when creating an explicit solo test.
export function completePassiveActions(state,die=rollDie){return runPassiveActions(state,die,{requiredActors,ccewEligible,attackShips,executeCommand});}
export function executeBattle(state,playerId,command,die=rollDie){
 if(playerId===state.passivePlayerId)fail('The passive opponent is controlled by the server');
 return completePassiveActions(executeCommand(state,playerId,command,die),die);
}
export function battleView(s,playerId){return buildBattleView(s,playerId,{requiredActors,ccewEligible,ccewUnits});}
