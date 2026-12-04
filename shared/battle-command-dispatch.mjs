import {commitFighterBallistics} from './fighter-ballistic.mjs';
import {podActors,commitPodAttach,commitPodMovement,attachedPod} from './breaching-pod-battle.mjs';
import {commitGrapple,commitGrappleTransfer,grappleActors,sourceGrapple} from './grappling-claw-battle.mjs';
import {commitCrash,commitMarine,crashActors,marineActors} from './boarding-battle.mjs';
import {enhancementInitiative,initiativeBonusBreakdown} from './ship-enhancement-rules.mjs';
import {launchPhaseRequired,ballisticLaunchActors,commitShipBallistics,revealBallisticLaunches,unitLaunchOptions,ballisticLaunchUnits} from './ballistic-battle.mjs';
import {tractorActors,commitTractorOrders,resolveTractorOrders,tractorTargetLink} from './battle-tractors.mjs';
import {activeCombatFlyers,flyerCombatPivotForShuttle} from './flyer-shuttle.mjs';
import {validateCombatFlyerOrders} from './flyer-fire.mjs';
import {shuttleInitiativeBonus} from './flyer-shuttle.mjs';
import {initiativeOrder} from './battle-initiative.mjs';
import {allocateCloseCombatEW} from './close-combat-ew.mjs';
import {fighterShipPreview} from './fighter-ship-combat.mjs';
import {fighterTargeting} from './fighter-targeting.mjs';
import {commitFighterOrders,fighterOrdersReady} from './fighter-orders.mjs';
import {advanceFighterExchange,fighterExchangePrompt} from './fighter-combat.mjs';
import {applyCarrierEscape} from './carrier-escape.mjs';
import {fighterFlightData} from './centauri-combat-data.mjs';
import {effectiveCCEWReserve} from './elint.mjs';
import {hullProfile} from './vorchar.mjs';
import {activeSmallCraft,activeFighterFlights,moveFighter,fighterCombatPivot,currentMover,noteEntry,enterJump,moveShuttle} from './vorchan-operations.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {unitInitiative} from './initiative-sequence.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {handlePower} from './battle-command-power.mjs';
import {commitRepairOrders,repairActors} from './battle-self-repair.mjs';
import {handleEw} from './battle-command-ew.mjs';
import {handleOperations} from './battle-command-operations.mjs';
import {handleMovement} from './battle-command-movement.mjs';
import {handleCombat} from './battle-command-combat.mjs';
const fail=m=>{throw new RangeError(m)};
const int=(n,min=0)=>Number.isInteger(n)&&n>=min;
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const members=s=>[...new Set(s.ships.filter(x=>live(x,s.turn)).map(x=>x.owner_id))];
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
export function dispatchBattleCommand(state,playerId,command,die,context){
 const {requiredActors,checkVictory,settleAutomaticActions,ccewEligible,ccewUnits,startFighterDeclarations,openFighterOrders,next,endTurn,finishFighterCombat,resolveFighterShipDamage,markShip,attackShips,finishEW,beginJump,startMovement,completeTurn,beginFighterOrders,combat,postTurn,resolveTier}=context;
 const s=structuredClone(state);s.journal=[];if(s.unitPhaseStamp!==s.turn+':'+s.phase){s.unitPhaseLocks={};s.unitPhaseStamp=s.turn+':'+s.phase;}
 if(s.combatFlow===undefined&&!s.combatStarted)s.combatFlow='guided';
 if(s.status!=='active')fail('This battle has finished');
 if(!command||typeof command.type!=='string')fail('Choose an available action');
 if(!requiredActors(s).includes(playerId))fail('Wait for your required action');
 if(s.carrierEscape){if(command.type!=='carrier-escape')fail('Resolve carrier escape first');const o=s.carrierEscape;applyCarrierEscape(s,o,playerId,command.selected);s.ships.find(x=>x.id===o.carrierId).escapeResolved=true;s.carrierEscape=null;record(s,'carrier_escape_resolved',{shipId:o.carrierId,selected:command.selected});checkVictory(s);if(!s.carrierEscape)settleAutomaticActions(s,die);return s;}
 if(s.phase==='boarding_approach'){if(command.type==='pod-attach')commitPodAttach(s,playerId,command,die);else if(command.type==='grapple-attach')commitGrapple(s,playerId,command,die);else commitCrash(s,playerId,command,die);if(!crashActors(s).length&&!grappleActors(s).length&&!podActors(s).length)openFighterOrders(s);settleAutomaticActions(s,die);return s;}
 if(s.phase==='marine_attack'){commitMarine(s,playerId,command,die);if(!marineActors(s).length)endTurn(s,die);settleAutomaticActions(s,die);return s;}
 if(s.phase==='ballistic_launch'){
  const units=attackShips(s),ship=ballisticLaunchUnits(s).find(x=>x.id===command.shipId&&x.owner_id===playerId&&!s.unitPhaseLocks?.[x.id]&&unitLaunchOptions(x,units,s.turn).length);
  if(command.type!=='ballistic-launch'||!ship)fail('Choose an eligible ballistic launcher ship');
  const result=ship.kind==='fighter-flight'?commitFighterBallistics(units.find(x=>x.id===ship.id)??ship,units,s.turn,command.orders):commitShipBallistics(ship,units,s.turn,command.orders);if(result.flight)Object.assign(ship,result.flight);else ship.private_state.trial=result.trial;
  s.unitPhaseLocks[ship.id]=true;(s.ballisticOrders??=[]).push({shipId:ship.id,salvos:result.salvos});
  record(s,'ballistic_orders_committed',{shipId:ship.id});
  if(!ballisticLaunchActors(s,attackShips(s)).length){record(s,'ballistic_launches_revealed',{salvos:revealBallisticLaunches(s)});next(s,'ew_commit');}
  settleAutomaticActions(s,die);return s;
 }
 if(s.phase==='adjust'){
  if(command.type!=='self-repair')fail('Commit self-repair orders or decline');
  commitRepairOrders(s,playerId,command);if(!repairActors(s).length)completeTurn(s);
  settleAutomaticActions(s,die);return s;
 }
 if(s.phase==='link_unlink'){
  if(command.type!=='tractor-orders')fail('Commit tractor orders');commitTractorOrders(s,playerId,command);if(!tractorActors(s).length){resolveTractorOrders(s);completeTurn(s);}settleAutomaticActions(s,die);return s;
 }
 if(s.phase==='close_combat_ew'){
  const ship=ccewEligible(s).find(x=>x.id===command.shipId&&x.owner_id===playerId&&!Object.hasOwn(s.closeCombatEW,x.id));
  if(command.type!=='close-combat-ew'||!ship)fail('Choose eligible ship');
  s.closeCombatEW[ship.id]=allocateCloseCombatEW(ship,ccewUnits(s),effectiveCCEWReserve(ship,s.elintDisruptions),command.allocation);
  if(ccewEligible(s).every(x=>Object.hasOwn(s.closeCombatEW,x.id))){record(s,'close_combat_ew_revealed',{allocations:s.closeCombatEW});startFighterDeclarations(s);}
  settleAutomaticActions(s,die);return s;
 }
 if(s.phase==='combat_pivot'){
  if(command.type==='fighter-combat-pivot'){
   const f=activeFighterFlights(s).find(x=>x.id===command.unitId&&x.owner_id===playerId);
   if(!f)fail('Choose your fighter flight');
   Object.assign(f,fighterCombatPivot(f,command.steps));record(s,'fighter_combat_pivot',{flightId:f.id,facing:f.facing,thrustSpent:f.thrustUsed});
  }else if(command.type==='flyer-combat-pivot'){
   const f=activeCombatFlyers(s).find(x=>x.id===command.unitId&&x.owner_id===playerId);if(!f||tractorTargetLink(s,f.id))fail('Choose a Combat Flyer not held by tractor');Object.assign(f,flyerCombatPivotForShuttle(f,command.steps,s.turn),{combatPivoted:true});record(s,'combat_flyer_pivot',{craftId:f.id,facing:f.facing,thrustSpent:f.movement.spent});
  }else if(command.type==='combat-pivot-done'){s.locks[playerId]=true;if([...activeFighterFlights(s),...activeCombatFlyers(s)].every(f=>s.locks[f.owner_id]))openFighterOrders(s);}
  else fail('Choose combat pivot or finish');
  settleAutomaticActions(s,die);return s;
 }
 if(s.phase==='fighter_orders'){
  if(command.type!=='fighter-orders')fail('Commit fighter orders');
  const flights=activeFighterFlights(s).map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]||{}})),geometry=(a,b,o)=>['fighter-flight','shuttle'].includes(b.kind)?fighterTargeting(a,b,{weaponId:o.weaponId??'primary'}):fighterShipPreview(a,b,{turn:s.turn,weaponId:o.weaponId??'primary'});
  s.fighterOrders=commitFighterOrders(flights,s.fighterOrders,playerId,command.orders,geometry,s.turn,[...s.ships.filter(x=>live(x,s.turn)),...activeSmallCraft(s).filter(x=>x.kind==='shuttle')]);
  const flyers=activeCombatFlyers(s).map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]||{}}));s.flyerOrders??={};s.flyerOrders[playerId]=validateCombatFlyerOrders({flyers,targets:[...s.ships.filter(x=>live(x,s.turn)),...activeSmallCraft(s)],playerId,turn:s.turn,orders:command.flyerOrders??[]});
  if(fighterOrdersReady(flights,s.fighterOrders)&&flyers.every(f=>Object.hasOwn(s.flyerOrders,f.owner_id)))next(s,'fire_commit');
  settleAutomaticActions(s,die);return s;
 }
 if(s.phase==='fighter_aspect'){
  const p=s.fighterAspects.find(x=>!x.direction);
  if(command.type!=='fighter-aspect'||p.actorId!==playerId||!p.choices.includes(command.direction))fail('Choose a legal incoming aspect');
  p.direction=command.direction;if(s.fighterAspects.every(x=>x.direction))endTurn(s,die);
  settleAutomaticActions(s,die);return s;
 }
 if(s.phase==='fighter_attack_result'){
  const p=s.fighterResultQueue[0];
  if(command.type!=='fighter-attack-ok'||p.actorId!==playerId||p.attackId!==command.attackId)fail('Acknowledge the current fighter attack');
  record(s,'fighter_attack_acknowledged',{attackId:p.attackId});s.fighterResultQueue.shift();
  if(!s.fighterResultQueue.length){const tier=s.fighterResultTier;s.fighterResultTier=null;if(tier==='exchange'){if(fighterExchangePrompt(s.fighterExchange))next(s,'fighter_damage');else finishFighterCombat(s,die);}else if(resolveFighterShipDamage(s,{}))endTurn(s,die);}
  settleAutomaticActions(s,die);return s;
 }
 if(s.phase==='fighter_ship_damage'){
  const p=s.fighterShipPending;
  if(command.type!=='fighter-ship-damage'||p.actorId!==playerId||!p.choices.includes(command.choice))fail('Choose legal ship damage location');
  s.fighterShipChoices={...s.fighterShipChoices,[p.choiceType==='system'?'systemChoice':'sideChoice']:command.choice};
  if(resolveFighterShipDamage(s,s.fighterShipChoices)){s.fighterShipChoices={};endTurn(s,die);}
  settleAutomaticActions(s,die);return s;
 }
 if(s.phase==='fighter_damage'){
  if(command.type!=='fighter-damage')fail('Select a fighter');
  s.fighterExchange=advanceFighterExchange(s.fighterExchange,playerId,command.slot);
  if(!fighterExchangePrompt(s.fighterExchange))finishFighterCombat(s,die);
  settleAutomaticActions(s,die);return s;
 }
 const available=s.ships.filter(x=>x.owner_id===playerId&&(s.phase==='critical_resolution'||live(x,s.turn)));
 if(command.type==='initiative'&&s.phase==='initiative'){
  const unit=s.operations&&command.unitId? [...available,...activeSmallCraft(s)].find(x=>x.id===command.unitId&&x.owner_id===playerId):available.find(x=>trial(x).initiative?.turn!==s.turn)||activeSmallCraft(s).find(x=>x.owner_id===playerId&&x.initiative?.turn!==s.turn);
  if(!unit)fail('Choose your unit');const shuttle=unit.kind==='shuttle'||unit.kind==='fighter-flight',old=shuttle?unit.initiative:trial(unit).initiative;if(old?.turn===s.turn)fail('This unit has already rolled initiative');
  const result=unitInitiative({roll:die(20),printedBonus:unit.kind==='fighter-flight'?fighterFlightData(unit.flightType).initiativeBonus:shuttle?shuttleInitiativeBonus(unit):enhancementInitiative(hullProfile(trial(unit).libraryId),trial(unit)),speed:unit.speed,launchedOrLanded:!shuttle&&trial(unit).hangarActionTurn===s.turn-1,newlyLaunched:shuttle&&unit.launchedTurn===s.turn-1,otherModifiers:shuttle?0:effectiveCondition(trial(unit),s.turn).initiativeModifier});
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
  const unit=currentMover(s),before={q:unit.q,r:unit.r};Object.assign(unit,unit.kind==='fighter-flight'?moveFighter(unit,command.action):moveShuttle(unit,command.action));noteEntry(s,unit,before);
  if(unit.q!==before.q||unit.r!==before.r)for(const other of [...s.ships,...activeSmallCraft(s)].filter(x=>x.id!==unit.id&&x.q===unit.q&&x.r===unit.r)){s.approaches[unit.id]={...s.approaches[unit.id],[other.id]:{shooter:before,target:{q:other.q,r:other.r}}};s.approaches[other.id]={...s.approaches[other.id],[unit.id]:{shooter:{q:other.q,r:other.r},target:before}};}
  if(command.enterPointId)enterJump(s,unit,command.enterPointId);
  const bounds=MAP_PRESETS[s.mapPreset];if(!boardContains(bounds,unit))unit.status='escaped';
  record(s,unit.kind==='fighter-flight'?'fighter_moved':'shuttle_moved',{shipId:unit.id,q:unit.q,r:unit.r,facing:unit.facing,speed:unit.speed,thrustSpent:unit.movement.spent});
 
  }else if(command.type==='movement-done'){
   if(mover.movement.remaining!==0)fail('Complete the unit’s remaining movement');
   s.unitLocks[mover.id]=true;
  }else if(command.type==='enter-jump'){enterJump(s,mover,command.pointId);s.unitLocks[mover.id]=true;checkVictory(s);}
  else fail('Choose a small craft movement action');
  settleAutomaticActions(s,die);return s;
 }
 const ship=s.operations&&s.phase==='movement'&&!['shuttle','fighter-flight'].includes(currentMover(s)?.kind)?currentMover(s):command.shipId?available.find(x=>x.id===command.shipId):available.find(x=>!s.unitPhaseLocks?.[x.id])||available[0];
 if(command.shipId&&(!ship||ship.owner_id!==playerId))fail('Choose your own active ship');
 if(!ship)fail('No surviving ship');
 let t=trial(ship),e=effectiveCondition(t,s.turn);
 const lock=()=>{markShip(s,ship);};
 if(['power','ew','jump','hangar','vortex','fire'].includes(command.type)&&s.unitPhaseLocks?.[ship.id])fail('This ship has already completed this phase');
 if(!(handlePower(s,playerId,command,die,{ship,t,e,lock},context)||handleEw(s,playerId,command,die,{ship,t,e,lock},context)||handleOperations(s,playerId,command,die,{ship,t,e,lock},context)||handleMovement(s,playerId,command,die,{ship,t,e,lock},context)||handleCombat(s,playerId,command,die,{ship,t,e,lock},context)))fail('This action is not available in the current phase');
 settleAutomaticActions(s,die);
 return s;
}
