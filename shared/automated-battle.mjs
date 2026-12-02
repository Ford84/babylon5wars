import {runPassiveActions} from './battle-passive.mjs';
import {advanceAutomaticPhases} from './battle-automatic-phases.mjs';
import {finishEWPhase} from './battle-ew-phase.mjs';
import {coordinateCombat,resolveShipTier} from './battle-combat-phase.mjs';
import {initialiseMovementPhase} from './battle-movement-phase.mjs';
import {initiativeOrder} from './battle-initiative.mjs';
import {initialiseBattle} from './battle-initialisation.mjs';
import {closeCombatTargets,allocateCloseCombatEW} from './close-combat-ew.mjs';
import {fighterTargeting} from './fighter-targeting.mjs';
import {commitFighterOrders,fighterOrdersReady,fighterOrdersView} from './fighter-orders.mjs';
import {prepareFighterExchange,advanceFighterExchange,fighterExchangePrompt,finishFighterExchange} from './fighter-combat.mjs';
import {carrierEscapeOptions,applyCarrierEscape} from './carrier-escape.mjs';
import {fighterFlightData} from './centauri-combat-data.mjs';
import {fighterPurchase} from './fleet-setup.mjs';
import {guardianPowerMode} from './guardian-array.mjs';
import {effectiveCCEWReserve,elintBudget,validateElint,fixedEWForUnits,ewPositionSnapshot,disruptionQueue,selectDisruption} from './elint.mjs';
import {hullProfile,hullSystems} from './vorchar.mjs';
import {enableOperations,activeShuttles,activeSmallCraft,activeFighterFlights,newFighterMovement,moveFighter,fighterCombatPivot,currentMover,shuttleCombatUnit,shuttleView,jumpAvailability,hangarOptions,applyHangar,jumpCheck,openJumpPoint,checkPointRange,noteEntry,entryOptions,enterJump,closePoint,vortexClosure,newShuttleMovement,moveShuttle} from './vorchan-operations.mjs';
import {movementHeading} from './movement-rules.mjs';
import {beginCriticals,advanceCriticals,criticalView} from './guided-criticals.mjs';
import {commitMovement} from './movement-commit.mjs';
import {beginGuidedCombat,advanceGuidedCombat,guidedCombatView} from './guided-combat.mjs';
import {movementOptions} from './movement-options.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from './vorchan-trial-library.mjs';
import {MAP_PRESETS} from './battle-setup.mjs';
import {rollVorchanDamage} from './vorchan-damage.mjs';
import {initialWeaponHistory,resolveVorchanShipFire,attackId} from './weapon-resolution.mjs';
import {validateFireDeclaration,validateDefensiveAssignment} from './fire-orders.mjs';
import {adjudicateVorchanShipTier} from './vorchan-tier-adjudicator.mjs';
import {weaponReadiness} from './weapon-readiness.mjs';
import {facingDirections,checkMountArc as __arc} from './weapon-targeting.mjs';
import {unitInitiative} from './initiative-sequence.mjs';
import {newStagedMovement} from './staged-movement.mjs';
import {orientationAtMovementStart,normaliseHaltedPivot} from './orientation-stage.mjs';
import {extraEWCost} from './preturn.mjs';
import {newCondition,effectiveCondition,projectTrial,systemPowerForHull,rollDie,finishShipTurn,finishCriticalUpkeep} from './ship-condition.mjs';
import {PLAY_PHASES,RULES_REVISION,SCENARIO_RULES} from './battle-phase-data.mjs';
import {buildBattleView} from './battle-view.mjs';
export {PLAY_PHASES,RULES_REVISION,SCENARIO_RULES};
const fail=m=>{throw new RangeError(m)};
const int=(n,min=0)=>Number.isInteger(n)&&n>=min;
const trial=x=>x.private_state.trial;
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const members=s=>[...new Set(s.ships.filter(x=>live(x,s.turn)).map(x=>x.owner_id))];
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
export function createBattle(rows,players,mapPreset='standard',{passivePlayerId=null,combatFlow='guided',operations=false}={}){
 return completePassiveActions(initialiseBattle(rows,players,mapPreset,{passivePlayerId,combatFlow,operations}));
}
export function requiredActors(s){
 if(s.status!=='active')return [];
 if(s.carrierEscape)return [s.carrierEscape.actorId];
 if(s.phase==='close_combat_ew')return [...new Set(ccewEligible(s).filter(x=>!Object.hasOwn(s.closeCombatEW,x.id)).map(x=>x.owner_id))];
 if(s.phase==='combat_pivot')return [...new Set(activeFighterFlights(s).map(f=>f.owner_id))].filter(id=>!s.locks[id]);
 if(s.phase==='fighter_orders')return [...new Set(activeFighterFlights(s).map(f=>f.owner_id))].filter(id=>!Object.hasOwn(s.fighterOrders||{},id));
 if(s.phase==='fighter_aspect')return [s.fighterAspects.find(x=>!x.direction)?.actorId].filter(Boolean);
 if(s.phase==='fighter_damage')return [fighterExchangePrompt(s.fighterExchange)?.actorId].filter(Boolean);
 if(s.phase==='critical_resolution'&&s.criticalResolution)return [s.criticalResolution.actorId];
 if(s.phase==='ew_disruption')return [s.elintDisruptions.find(x=>x.removed===null)?.actorId].filter(Boolean);
 const players=members(s);
 if(s.operations&&s.phase==='movement'){const unit=currentMover(s);return unit?[unit.owner_id]:[];}
 if(s.phase==='movement')return (s.moveOrder||[]).filter(id=>!s.locks[id]&&live(s.ships.find(x=>x.owner_id===id),s.turn)).slice(0,1);
 if(s.phase==='fire_resolution'&&s.resolution)return [s.resolution.actorId];
 if(s.phase==='fire_resolution'&&s.combatStarted)return [...new Set((s.pending||[]).map(x=>s.ships.find(y=>y.id===x.targetId)?.owner_id).filter(Boolean))];
 return players.filter(id=>!s.locks[id]);
}
function markShip(s,ship){s.unitPhaseLocks??={};s.unitPhaseLocks[ship.id]=true;if(s.ships.filter(x=>x.owner_id===ship.owner_id&&live(x,s.turn)).every(x=>s.unitPhaseLocks[x.id]))s.locks[ship.owner_id]=true;}
function next(s,phase){s.phase=phase;s.locks={};s.unitPhaseLocks={};s.unitPhaseStamp=s.turn+':'+phase;record(s,'phase_advanced',{to:phase});}
function checkVictory(s){
 if(s.operations){
  if(s.carrierEscape)return false;
  for(const ship of s.ships){
   if(!effectiveCondition(trial(ship),s.turn).shipDestroyed||ship.escapeResolved)continue;
   const o=carrierEscapeOptions(s,ship,rollDie(20));
   if(!o.craft.length){ship.escapeResolved=true;continue;}
   record(s,'carrier_escape_roll',{shipId:ship.id,roll:o.roll,count:o.count});
   if(o.count>0&&o.count<o.craft.length){s.carrierEscape=o;return false;}
   applyCarrierEscape(s,o,o.actorId,o.count?o.craft.map(x=>x.id):[]);ship.escapeResolved=true;
  }
 }
 const alive=s.ships.filter(x=>live(x,s.turn));
 if(new Set(alive.map(x=>x.owner_id)).size<2){s.status='finished';s.winner=alive[0]?.owner_id||null;record(s,'battle_finished',{winner:s.winner});return true;}return false;
}
function startMovement(s){return initialiseMovementPhase(s,{next,checkVictory});}
function attackShips(s){return s.ships.map(x=>{const t=projectTrial(trial(x),s.turn);const targets=s.closeCombatEW?.[x.id]?.targets||{};t.ewAllocation={...t.ewAllocation,closeCombatTargets:targets};return {...x,private_state:{trial:t},sameHexPrevious:s.approaches[x.id]||{}};}).concat(s.operations?activeShuttles(s).map(x=>shuttleCombatUnit(x)):[]);}
function endTurn(s,die){
 if(s.operations&&s.fighterOrders&&s.fighterResolvedTurn!==s.turn){
  const flights=activeFighterFlights(s),geometry=(a,b)=>{const g=fighterTargeting(a,b,{defenderDirection:s.fighterAspects?.find(x=>x.attackerId===a.id&&x.targetId===b.id)?.direction});return {...g,allowed:g.ready};};
  const orders=Object.values(s.fighterOrders).flat().filter(o=>flights.some(f=>f.id===o.attackerId)&&flights.some(f=>f.id===o.targetId));
  if(!s.fighterAspects){s.fighterAspects=orders.flatMap(o=>{const a=flights.find(f=>f.id===o.attackerId),b=flights.find(f=>f.id===o.targetId),g=fighterTargeting(a,b);return g.incoming.choices?[{...o,actorId:b.owner_id,choices:g.incoming.choices,direction:null}]:[];});}
  if(s.fighterAspects.some(x=>!x.direction)){next(s,'fighter_aspect');return;}
  s.fighterResolvedTurn=s.turn;
  if(orders.length){s.fighterExchange=prepareFighterExchange(flights,orders,geometry,die);record(s,'fighter_attacks_revealed',{attacks:s.fighterExchange.attacks});if(fighterExchangePrompt(s.fighterExchange)){next(s,'fighter_damage');return;}finishFighterCombat(s,die);return;}
 }
 if(s.combatFlow!=='automatic'&&beginCriticals(s))return;
 for(const ship of s.ships){const resolved=finishShipTurn(trial(ship),s.turn,die);ship.private_state.trial=resolved.trial;record(s,'critical_checks',{shipId:ship.id,results:resolved.results});}
 postTurn(s);
}
function finishEW(s,die){return finishEWPhase(s,die,{attackShips,next,beginJump});}
function beginJump(s){if(!s.operations){startMovement(s);return;}next(s,'jump_formation');}
function postTurn(s){
 if(s.operations){s.combatStarted=false;for(const ship of s.ships){const o=hangarOptions(s,ship);if(o.capacity===0)for(const x of s.shuttles.filter(x=>x.carrierId===ship.id&&x.status==='aboard')){x.status='destroyed';x.damage=10;record(s,'shuttle_lost_in_hangar',{shipId:ship.id,shuttleId:x.id});}}}
 if(!s.operations){completeTurn(s);return;}
 for(const p of s.jumpPoints){
  if(p.status==='forming'){p.status='open';record(s,'jump_point_activated',{pointId:p.id,shipId:p.shipId,activeTurn:p.activeTurn});}
  else if(p.status==='open'){const ship=s.ships.find(x=>x.id===p.shipId),e=effectiveCondition(trial(ship),s.turn);if(p.forcedClose||ship.withdrawn||e.shipDestroyed||e.powerOff||e.destroyedSystems.includes('jump_aft_centre')||s.turn>=p.activeTurn+3)closePoint(s,p);}
 }
 next(s,'vortex_closure');
}
function completeTurn(s){
 if(checkVictory(s))return;
 s.turn++;s.attacks=[];s.declarations=[];s.defences=[];s.dice=[];s.choices={};s.pending=[];s.combatStarted=false;s.resolution=null;s.damageRolled=false;s.fireSnapshot=null;
 next(s,'power');
}
function combat(s,die){return coordinateCombat(s,die,{attackShips,members,endTurn});}
function resolveTier(s,die){return resolveShipTier(s,die,{attackShips,members,endTurn});}
function beginFighterOrders(s){
 if(activeFighterFlights(s).length){next(s,'combat_pivot');return;}
 openFighterOrders(s);
}
function ccewUnits(s){return [...activeFighterFlights(s),...activeShuttles(s).map(x=>({...x,id:x.carrierId+'-shuttle-flight',label:'Shuttle Group · '+(s.ships.find(y=>y.id===x.carrierId)?.label||x.carrierId)}))];}
function ccewEligible(s){return s.ships.filter(x=>live(x,s.turn)&&effectiveCCEWReserve(x,s.elintDisruptions)>0&&closeCombatTargets(x,ccewUnits(s)).length);}
function openFighterOrders(s){
 s.closeCombatEW={};
 if(ccewEligible(s).length){s.closeCombatEW={};next(s,'close_combat_ew');return;}
 startFighterDeclarations(s);
}
function startFighterDeclarations(s){
 const flights=activeFighterFlights(s);s.fighterOrders={};s.fighterExchange=null;s.fighterAspects=null;
 if(new Set(flights.map(f=>f.owner_id)).size<2){next(s,'fire_commit');return;}
 s.fighterOrders={};s.fighterExchange=null;next(s,'fighter_orders');
}
function finishFighterCombat(s,die){
 const result=finishFighterExchange(s.fighterExchange,die);
 for(const f of result.flights){const existing=s.fighterFlights.find(x=>x.id===f.id);Object.assign(existing,f);}
 record(s,'fighter_exchange_resolved',{checks:result.checks,damage:result.damageLog});s.fighterExchange=null;endTurn(s,die);
}
function settleAutomaticActions(s,die){return advanceAutomaticPhases(s,die,{members,next,markShip,checkVictory,startMovement,completeTurn,attackShips,finishEW,requiredActors,beginFighterOrders,combat});}
function executeCommand(state,playerId,command,die=rollDie){
 const s=structuredClone(state);s.journal=[];if(s.unitPhaseStamp!==s.turn+':'+s.phase){s.unitPhaseLocks={};s.unitPhaseStamp=s.turn+':'+s.phase;}
 if(s.combatFlow===undefined&&!s.combatStarted)s.combatFlow='guided';
 if(s.status!=='active')fail('This battle has finished');
 if(!command||typeof command.type!=='string')fail('Choose an available action');
 if(!requiredActors(s).includes(playerId))fail('Wait for your required action');
 if(s.carrierEscape){if(command.type!=='carrier-escape')fail('Resolve carrier escape first');const o=s.carrierEscape;applyCarrierEscape(s,o,playerId,command.selected);s.ships.find(x=>x.id===o.carrierId).escapeResolved=true;s.carrierEscape=null;record(s,'carrier_escape_resolved',{shipId:o.carrierId,selected:command.selected});checkVictory(s);if(!s.carrierEscape)settleAutomaticActions(s,die);return s;}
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
  }else if(command.type==='combat-pivot-done'){s.locks[playerId]=true;if(activeFighterFlights(s).every(f=>s.locks[f.owner_id]))openFighterOrders(s);}
  else fail('Choose combat pivot or finish');
  settleAutomaticActions(s,die);return s;
 }
 if(s.phase==='fighter_orders'){
  if(command.type!=='fighter-orders')fail('Commit fighter orders');
  const flights=activeFighterFlights(s),geometry=(a,b)=>fighterTargeting(a,b);
  s.fighterOrders=commitFighterOrders(flights,s.fighterOrders,playerId,command.orders,geometry);
  if(fighterOrdersReady(flights,s.fighterOrders))next(s,'fire_commit');
  settleAutomaticActions(s,die);return s;
 }
 if(s.phase==='fighter_aspect'){
  const p=s.fighterAspects.find(x=>!x.direction);
  if(command.type!=='fighter-aspect'||p.actorId!==playerId||!p.choices.includes(command.direction))fail('Choose a legal incoming aspect');
  p.direction=command.direction;if(s.fighterAspects.every(x=>x.direction))endTurn(s,die);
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
  const result=unitInitiative({roll:die(20),printedBonus:unit.kind==='fighter-flight'?fighterFlightData(unit.flightType).initiativeBonus:shuttle?9:hullProfile(trial(unit).libraryId).initiativeBonus,speed:unit.speed,launchedOrLanded:!shuttle&&trial(unit).hangarActionTurn===s.turn-1,newlyLaunched:shuttle&&unit.launchedTurn===s.turn-1,otherModifiers:shuttle?0:effectiveCondition(trial(unit),s.turn).initiativeModifier});
  if(shuttle)unit.initiative={...result,turn:s.turn};else trial(unit).initiative={...result,turn:s.turn};record(s,'initiative_rolled',{shipId:unit.id,...result});
  if(!s.operations||[...available,...activeSmallCraft(s).filter(x=>x.owner_id===playerId)].every(x=>(['shuttle','fighter-flight'].includes(x.kind)?x.initiative:trial(x).initiative)?.turn===s.turn))s.locks[playerId]=true;
  if(members(s).every(p=>s.locks[p])){initiativeOrder(s,die);next(s,'ew_commit');}
   settleAutomaticActions(s,die);return s;
 }
 if(s.operations&&s.phase==='movement'&&['shuttle','fighter-flight'].includes(currentMover(s)?.kind)){
  const mover=currentMover(s);
  if(mover.owner_id!==playerId)fail('Wait for your unit');
  if(command.type==='move'){
  const unit=currentMover(s),before={q:unit.q,r:unit.r};Object.assign(unit,unit.kind==='fighter-flight'?moveFighter(unit,command.action):moveShuttle(unit,command.action));noteEntry(s,unit,before);
  if(command.enterPointId)enterJump(s,unit,command.enterPointId);
  const bounds=MAP_PRESETS[s.mapPreset];if(unit.q<0||unit.r<0||unit.q>=bounds.columns||unit.r>=bounds.rows)unit.status='escaped';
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
 if(command.type==='power'&&s.phase==='power'){
  const hull=hullProfile(t.libraryId),systemPower=systemPowerForHull(hull.id);
  let {purchasedThrust=0,extraEW=0,deactivated=[],shutdown=false}=command;
  if(hull.weaponMounts.some(m=>m.weaponId==='guardian-array')&&!e.destroyedSystems.includes('guardian')){t.guardianMode=guardianPowerMode(t,s.turn,command.guardianMode);if(t.guardianMode.mode==='switching')deactivated=[...new Set([...deactivated,'guardian'])];}
  if(s.operations&&t.jump?.maintaining){deactivated=[...new Set([...deactivated,...hull.weaponMounts.map(x=>x.id).filter(id=>!e.destroyedSystems.includes(id)),...[]])];if(purchasedThrust||extraEW)fail('Maintaining a jump point uses all spare power');}
  if(s.operations&&deactivated.includes('jump_aft_centre')&&t.condition.damage.tracks.jump_aft_centre.marked<=hull.scs.systems.find(system=>system.id==='jump_aft_centre').boxes/2)fail('The jump engine may only be deactivated when more than 50% damaged');
  if(!int(purchasedThrust)||!int(extraEW)||!Array.isArray(deactivated)||new Set(deactivated).size!==deactivated.length||deactivated.some(id=>!Object.hasOwn(systemPower,id)||e.destroyedSystems.includes(id))||typeof shutdown!=='boolean')fail('Invalid power allocation');
  if(purchasedThrust&&(e.commandDisabled||e.engineShort||e.destroyedSystems.includes('engine')))fail('This engine cannot purchase thrust');
  if(extraEW&&(deactivated.includes('sensors')||e.sensorStrength===0))fail('Inactive sensors cannot purchase EW');
  let reactorShutdown=shutdown||hull.extraPower+deactivated.reduce((n,id)=>n+systemPower[id],0)-e.reactorLoss<0;
  const available=reactorShutdown||s.operations&&t.jump?.maintaining?0:hull.extraPower+deactivated.reduce((n,id)=>n+systemPower[id],0)-e.reactorLoss;
  const spent=purchasedThrust*2+extraEWCost(hull.sensorStrength,extraEW);
  if(reactorShutdown&&(purchasedThrust||extraEW)||spent>available)fail('Power purchases exceed available reactor power');
  if(!reactorShutdown&&t.condition.effects.containmentBreach){const roll=die(100),chance=t.condition.damage.tracks.reactor.marked;record(s,'containment_check',{shipId:ship.id,roll,chance});if(roll<=chance){t.condition.damage.tracks.reactor.marked=12;record(s,'reactor_explosion',{shipId:ship.id});}}
  const inactive=reactorShutdown?Object.keys(systemPower).filter(id=>!e.destroyedSystems.includes(id)):deactivated;
  if(s.operations){const powered=!reactorShutdown&&!inactive.includes('jump_aft_centre');if(powered&&t.jump.powered===false)t.jump.readyTurn=s.turn+160;t.jump.powered=powered;if(!powered)t.jump.maintaining=false;}
  const previous=t.powerAllocation?.deactivated||[];
  for(const m of hull.weaponMounts)if(inactive.includes(m.id)||previous.includes(m.id))for(const h of Object.values(t.weaponReadiness[m.id])){h.lastActivatedTurn=s.turn;h.lastFiredTurn=s.turn-1;}
  t.powerAllocation={turn:s.turn,purchasedThrust,extraEW,deactivated:inactive,reactorShutdown,unusedPower:available-spent,availablePower:available,thrustPower:purchasedThrust*2,ewPower:extraEWCost(hull.sensorStrength,extraEW)};
  t=projectTrial(t,s.turn);ship.private_state.trial=t;record(s,'power_committed',{shipId:ship.id,allocation:t.powerAllocation});lock();
  if(!checkVictory(s)&&members(s).every(p=>s.locks[p]))next(s,'initiative');
 }else if(command.type==='ew'&&s.phase==='ew_commit'){
  const defensive=command.defensive??0,offensive=command.offensive??{},available=e.sensorStrength+(e.sensorStrength>0?t.powerAllocation.extraEW:0);
  if(!int(defensive)||!offensive||Array.isArray(offensive)||typeof offensive!=='object'||Object.entries(offensive).some(([id,v])=>!int(v)||![...s.ships.filter(x=>live(x,s.turn)),...activeShuttles(s).map(x=>({...x,id:x.carrierId+'-shuttle-flight'}))].some(x=>x.id===id&&x.id!==ship.id&&(x.owner_id!==playerId||hullProfile(t.libraryId).elint))))fail('Invalid EW allocation');
  const elint=validateElint({ship,units:attackShips(s),offensive,elint:command.elint||{},fixed:!!e.ewLock});
  const attack=Object.values(offensive).reduce((a,b)=>a+b,0),reserved=command.closeCombatReserve??0,spent=defensive+attack+elintBudget(elint)+reserved;
  if(!int(reserved)||e.ewLock&&reserved)fail('Invalid CCEW reserve');
  if(spent>available||e.offensiveLimited&&attack>Math.floor(available/2))fail('EW exceeds the current sensor or command limit');
  if(e.ewLock){
   const previous=fixedEWForUnits(e.ewLock,attackShips(s)),targets=new Set([...s.ships.filter(x=>live(x,s.turn)),...activeShuttles(s).map(x=>({...x,id:x.carrierId+'-shuttle-flight'}))].map(x=>x.id));
   const lost=Object.entries(previous.offensive).filter(([id])=>!targets.has(id)).reduce((n,[,v])=>n+v,0);
   const original=previous.defensive+Object.values(previous.offensive).reduce((a,b)=>a+b,0)+elintBudget(previous.elint);
   const pe=previous.elint||{};if(elint.blanket>(pe.blanket||0)||['defensive','disruption'].some(k=>Object.entries(elint[k]).some(([id,n])=>n>(pe[k]?.[id]||0))))fail('Command damage fixes ELINT allocations too');
   if(defensive>previous.defensive+lost||Object.entries(offensive).some(([id,v])=>v>(previous.offensive[id]||0))||spent!==Math.min(available,original))fail('Command damage fixes last turn’s EW; reduce allocations only if current output requires it');
  }
  t.ewAllocation={turn:s.turn,defensive,offensive,elint,available,closeCombatReserve:reserved,unallocated:available-spent};record(s,'ew_committed',{shipId:ship.id});lock();
  if(members(s).every(p=>s.locks[p])){finishEW(s,die);}
 }else if(command.type==='elint-disrupt'&&s.phase==='ew_disruption'){
  const pending=s.elintDisruptions.find(x=>x.removed===null);
  if(!pending||pending.actorId!==playerId||pending.scoutId!==command.scoutId||pending.targetId!==command.targetId)fail('This ELINT prompt has changed');
  pending.removed=selectDisruption(pending,command.removed);record(s,'elint_disruption_selected',{...pending});
  if(s.elintDisruptions.every(x=>x.removed!==null))beginJump(s);
 }else if(command.type==='jump'&&s.phase==='jump_formation'&&s.operations){
  if(typeof command.open!=='boolean')fail('Choose whether to open a jump point');
  if(command.open)openJumpPoint(s,ship,command,die);
  lock();if(!checkVictory(s)&&members(s).every(p=>s.locks[p]))startMovement(s);
 }else if(command.type==='vortex'&&s.phase==='vortex_closure'&&s.operations){
  vortexClosure(s,ship,command.maintain);lock();if(members(s).every(p=>s.locks[p]))next(s,'hangar');
 }else if(command.type==='hangar'&&s.phase==='hangar'&&s.operations){
  applyHangar(s,ship,command);lock();if(members(s).every(p=>s.locks[p]))completeTurn(s);
 }else if(command.type==='enter-jump'&&s.phase==='movement'&&s.operations){
  const unit=currentMover(s);enterJump(s,unit,command.pointId);s.unitLocks[unit.id]=true;checkVictory(s);
 }else if(command.type==='move'&&s.phase==='movement'){
  const action=command.action,advanceAfter=command.advanceAfter??0;
  if(!int(advanceAfter)||advanceAfter>10000||advanceAfter&&['advance','slide','extended-cancel'].includes(action?.type))fail('Invalid automatic movement segment');
  if(!action||e.commandDisabled&&action.type!=='advance')fail('Command damage permits only inertial movement');
  if(e.powerOff&&action.type!=='advance')fail('Reactor shutdown permits only inertial movement');
  const before=s.ships.map(x=>({id:x.id,q:x.q,r:x.r}));
  let result;
  const apply=(a)=>{const from={q:ship.q,r:ship.r};result=commitMovement({ship,privateState:{trial:projectTrial(trial(ship),s.turn)},turn:s.turn,action:a,mapPreset:s.mapPreset});Object.assign(ship,result.nextShip);ship.private_state=result.nextPrivateState;if(s.operations){noteEntry(s,ship,from);checkPointRange(s,ship);if(command.enterPointId&&entryOptions(s,ship).some(p=>p.id===command.enterPointId))enterJump(s,ship,command.enterPointId);}};
  if(!s.operations){result=commitMovement({ship,privateState:{trial:projectTrial(t,s.turn)},turn:s.turn,action,advanceAfter,mapPreset:s.mapPreset});Object.assign(ship,result.nextShip);ship.private_state=result.nextPrivateState;}
  else{const count=action.type==='advance'?action.hexes:0;if(count){for(let i=0;i<count&&!ship.withdrawn;i++)apply({type:'advance',hexes:1});}else apply(action);for(let i=0;i<advanceAfter&&!ship.withdrawn;i++)apply({type:'advance',hexes:1});if(command.enterPointId&&!ship.escaped)fail('Selected jump point was not crossed through its entry side');}

  if(before.find(x=>x.id===ship.id).q!==ship.q||before.find(x=>x.id===ship.id).r!==ship.r)for(const other of s.ships.filter(x=>x.id!==ship.id&&x.q===ship.q&&x.r===ship.r)){
   const a=before.find(x=>x.id===ship.id),b=before.find(x=>x.id===other.id);
   if(a.q!==b.q||a.r!==b.r){s.approaches[ship.id]={...s.approaches[ship.id],[other.id]:{shooter:a,target:b}};s.approaches[other.id]={...s.approaches[other.id],[ship.id]:{shooter:b,target:a}};}
  }
  const bounds=MAP_PRESETS[s.mapPreset];
  if(ship.q<0||ship.q>=bounds.columns||ship.r<0||ship.r>=bounds.rows){ship.withdrawn=true;record(s,'ship_withdrew',{shipId:ship.id});checkVictory(s);}
  if(s.operations&&ship.escaped)checkVictory(s);
  record(s,'ship_moved',{shipId:ship.id,action:action.type,advanceAfter,q:ship.q,r:ship.r,facing:ship.facing,speed:ship.speed,thrustSpent:result.engineThrustSpent});
 }else if(command.type==='movement-done'&&s.phase==='movement'){
  const mover=s.operations?currentMover(s):ship;
  if((['shuttle','fighter-flight'].includes(mover.kind)?mover.movement.remaining:trial(mover).movement.state.remaining)!==0)fail('Complete the unit’s remaining movement');
  if(s.operations){s.unitLocks[mover.id]=true;if(!currentMover(s))beginFighterOrders(s);}else{lock();if(members(s).every(p=>s.locks[p]))next(s,'fire_commit');}
 }else if(command.type==='fighter-combat-pivot'&&s.phase==='fire_commit'&&s.operations){
  const x=activeFighterFlights(s).find(x=>x.id===command.unitId&&x.owner_id===playerId);if(!x||s.locks[playerId])fail('Fighter combat pivot unavailable');Object.assign(x,fighterCombatPivot(x,command.steps));record(s,'fighter_combat_pivot',{flightId:x.id,facing:x.facing,thrustSpent:x.thrustUsed});
 }else if(command.type==='shuttle-combat-pivot'&&s.phase==='fire_commit'&&s.operations){
  const x=activeShuttles(s).find(x=>x.id===command.unitId&&x.owner_id===playerId);if(!x||![-1,1].includes(command.direction)||x.movement.spent+3>(x.stats?.thrust??4))fail('Insufficient Shuttle Thrust For Combat Pivot');x.facing=(x.facing+command.direction+6)%6;x.movement.spent+=3;record(s,'shuttle_combat_pivot',{shipId:x.id,facing:x.facing,thrustSpent:x.movement.spent});
 }else if(command.type==='fire'&&s.phase==='fire_commit'){
  const ships=attackShips(s),fire=validateFireDeclaration({ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions,playerId,ships,fire:command.fire,turn:s.turn});
  if(fire.shots.some(x=>x.shipId!==ship.id))fail('Commit this ship’s weapons separately');
  for(const shot of fire.shots){const r=weaponReadiness({mountId:shot.mountId,gun:shot.gun,turn:s.turn,trial:projectTrial(t,s.turn),chargeTurns:shot.mountId==='plasma_forward'?shot.chargeTurns:null});if(!r.ready)fail(r.reasons.join('; '));}
  s.declarations.push({playerId,fire});lock();record(s,'fire_committed',{playerId});
  if(members(s).every(p=>s.locks[p])){next(s,'fire_resolution');record(s,'fire_revealed',{declarations:s.declarations});}
 }else if(command.type==='defence'&&s.phase==='fire_resolution'&&!s.combatStarted){
  const ships=attackShips(s),defence=validateDefensiveAssignment({playerId,ships,declarations:s.declarations,assignments:command.assignments||[],directions:command.directions||{}}),directions=command.directions||{};
  const expected=new Map();
  for(const shot of s.declarations.flatMap(d=>d.fire.shots.filter(x=>x.role==='offensive'&&ships.some(y=>y.id===x.targetId&&y.owner_id===playerId)))){const shooter=ships.find(x=>x.id===shot.shipId),target=ships.find(x=>x.id===shot.targetId),f=facingDirections(shooter,target,{sameHexPrevious:shooter.sameHexPrevious[target.id]});if(f.requiresChoice)expected.set(shooter.id+':'+target.id,f.choices);}
  if(Object.keys(directions).some(id=>!expected.has(id))||[...expected].some(([id,choices])=>!choices?.includes(directions[id])))fail('Select each legal incoming boundary aspect before rolling');
  s.defences.push({playerId,defence,directions});s.locks[playerId]=true;record(s,'defence_committed',{playerId});combat(s,die);
 }else if(['critical-roll','critical-ok'].includes(command.type)&&s.phase==='critical_resolution'&&s.criticalResolution){
  if(advanceCriticals(s,playerId,command,die)){for(const x of s.ships){x.private_state.trial=finishCriticalUpkeep(trial(x),s.turn);record(s,'critical_checks',{shipId:x.id,results:(s.criticalResults||[]).filter(r=>r.shipId===x.id)});}s.criticalResults=[];postTurn(s);}
 }else if(['combat-roll','combat-ok','combat-choice'].includes(command.type)&&s.phase==='fire_resolution'&&s.resolution){
  if(advanceGuidedCombat(s,playerId,command,die))resolveTier(s,die);
 }else if(command.type==='damage-choice'&&s.phase==='fire_resolution'&&s.combatStarted){
  const pending=s.pending[0];if(!pending||s.ships.find(x=>x.id===pending.targetId).owner_id!==playerId||command.attackId!==pending.attackId||!pending.choices.includes(command.value))fail('Select a currently eligible defender choice');
  const key={system:'systemChoice',hitChart:'sideChoice',incoming:'incoming'}[pending.type];if(!key)fail('Unsupported damage decision');
  s.choices[pending.attackId]={...s.choices[pending.attackId],[key]:command.value};record(s,'defender_choice',{attackId:pending.attackId,choice:key,value:command.value});combat(s,die);
 }else fail('This action is not available in the current phase');
 settleAutomaticActions(s,die);
 return s;
}
// The passive opponent uses the same validated commands and rules as a player.
// Only the server sets passivePlayerId, when creating an explicit solo test.
export function completePassiveActions(state,die=rollDie){return runPassiveActions(state,die,{requiredActors,ccewEligible,attackShips,executeCommand});}
export function executeBattle(state,playerId,command,die=rollDie){
 if(playerId===state.passivePlayerId)fail('The passive opponent is controlled by the server');
 return completePassiveActions(executeCommand(state,playerId,command,die),die);
}
export function battleView(s,playerId){return buildBattleView(s,playerId,{requiredActors,ccewEligible,ccewUnits});}
