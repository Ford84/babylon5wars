import {capturedPilotOwners,validateCapturedPilotOrders} from './captured-pilot-battle.mjs';
import {assertNpcHostileTargets} from './battle-ai-scenario.mjs';
import {commitShadowTelepath,shadowTelepathActors} from './shadow-special-battle.mjs';
import {commitShadowFighterDischarge,shadowFighterDischargeActors} from './shadow-fighter-bomb-battle.mjs';
import {terrainBlockingHexes} from './terrain-physical.mjs';
import {commitEnormousEW,enormousEWActors} from './enormous-ew.mjs';
import {enormousBlockingHexes} from './weapon-targeting.mjs';
import {applySatellitePivot,satellitePivotOptions} from './orbital-satellite.mjs';
import {hullProfile} from './hull-registry.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {MAP_PRESETS} from './battle-setup.mjs';
import {commitGravityNet} from './battle-gravity-net.mjs';
import {commitFighterBallistics} from './fighter-ballistic.mjs';
import {podActors,commitPodAttach} from './breaching-pod-battle.mjs';
import {commitGrapple,grappleActors} from './grappling-claw-battle.mjs';
import {commitCrash,commitMarine,crashActors,marineActors} from './boarding-battle.mjs';
import {ballisticLaunchActors,commitShipBallistics,revealBallisticLaunches,unitLaunchOptions,ballisticLaunchUnits} from './ballistic-battle.mjs';
import {tractorActors,commitTractorOrders,resolveTractorOrders,tractorTargetLink} from './battle-tractors.mjs';
import {activeCombatFlyers,flyerCombatPivotForShuttle} from './flyer-shuttle.mjs';
import {validateCombatFlyerOrders} from './flyer-fire.mjs';
import {allocateCloseCombatEW,allocateShipAegis} from './close-combat-ew.mjs';
import {fighterShipPreview} from './fighter-ship-combat.mjs';
import {fighterTargeting} from './fighter-targeting.mjs';
import {commitFighterOrders,fighterOrdersReady} from './fighter-orders.mjs';
import {validateSmallCraftMineOrders} from './battle-small-craft-mine-fire.mjs';
import {advanceFighterExchange,fighterExchangePrompt} from './fighter-combat.mjs';
import {effectiveCCEWReserve} from './elint.mjs';
import {activeSmallCraft,activeFighterFlights,fighterCombatPivot} from './vorchan-operations.mjs';
import {commitRepairOrders,repairActors} from './battle-self-repair.mjs';
import {hasDarkMatterZones,darkMatterTargetable} from './dark-matter-battle.mjs';
import {failBattle as fail,liveShip as live,recordBattleEvent as record} from './battle-state-access.mjs';
export const PHASE_COMMANDS=Object.freeze({
 telepathic_attacks:(s,playerId,command,die,context)=>{
  if(command.type!=='shadow-telepath')fail('Choose telepathic attack, relocation or pass');
  commitShadowTelepath(s,playerId,command,die);
  if(!shadowTelepathActors(s).length)context.beginJump(s,die);
  context.settleAutomaticActions(s,die);return s;
 },
 enormous_ew:(s,playerId,command,die,context)=>{if(command.type!=='enormous-ew')fail('Choose whether to redirect blocked offensive EW');commitEnormousEW(s,playerId,command.redirects??[]);if(!enormousEWActors(s).length)context.openFighterOrders(s);context.settleAutomaticActions(s,die);return s;},
 weapon_movement:(s,playerId,command,die,context)=>{if(commitGravityNet(s,playerId,command,die))context.beginFighterOrders(s);context.settleAutomaticActions(s,die);return s;},
 boarding_approach:(s,playerId,command,die,context)=>{
  const {settleAutomaticActions,openFighterOrders}=context;if(command.type==='pod-attach')commitPodAttach(s,playerId,command,die);else if(command.type==='grapple-attach')commitGrapple(s,playerId,command,die);else commitCrash(s,playerId,command,die);if(!crashActors(s).length&&!grappleActors(s).length&&!podActors(s).length)openFighterOrders(s);settleAutomaticActions(s,die);return s;
 },
 marine_attack:(s,playerId,command,die,context)=>{
  const {settleAutomaticActions,endTurn}=context;commitMarine(s,playerId,command,die);if(!marineActors(s).length)endTurn(s,die);settleAutomaticActions(s,die);return s;
 },
 ballistic_launch:(s,playerId,command,die,context)=>{
  const {settleAutomaticActions,next,attackShips}=context;
  const units=attackShips(s),ship=ballisticLaunchUnits(s).find(x=>x.id===command.shipId&&x.owner_id===playerId&&!s.unitPhaseLocks?.[x.id]&&unitLaunchOptions(x,units,s.turn,{map:MAP_PRESETS[s.mapPreset]??MAP_PRESETS.standard,terrain:s.scenario?.terrainType,blockingHexes:terrainBlockingHexes(s.scenario)}).length);
  if(command.type!=='ballistic-launch'||!ship)fail('Choose an eligible ballistic launcher ship');
  if(hasDarkMatterZones(s))for(const launcher of command.orders??[])for(const salvo of launcher.salvos??[]){const target=units.find(x=>x.id===salvo.targetId);if(target&&!darkMatterTargetable(s,playerId,target,s.turn))fail('Ballistic target is hidden or stale in dark matter; obtain a current ping contact first');}
  if(s.scenario?.npcScenario&&Array.isArray(command.orders))assertNpcHostileTargets(s.scenario.npcScenario,playerId,command.orders.flatMap(o=>Array.isArray(o?.salvos)?o.salvos.flatMap(a=>typeof a?.targetId==='string'?[a.targetId]:[]):[]),units);
  const result=ship.kind==='fighter-flight'?commitFighterBallistics(units.find(x=>x.id===ship.id)??ship,units,s.turn,command.orders,{terrain:s.scenario?.terrainType,blockingHexes:terrainBlockingHexes(s.scenario)}):commitShipBallistics(ship,units,s.turn,command.orders,{map:MAP_PRESETS[s.mapPreset]??MAP_PRESETS.standard,terrain:s.scenario?.terrainType,blockingHexes:terrainBlockingHexes(s.scenario)});if(result.flight)Object.assign(ship,result.flight);else ship.private_state.trial=result.trial;
  s.unitPhaseLocks[ship.id]=true;(s.ballisticOrders??=[]).push({shipId:ship.id,salvos:result.salvos});
  record(s,'ballistic_orders_committed',{shipId:ship.id});
  if(!ballisticLaunchActors(s,attackShips(s)).length){record(s,'ballistic_launches_revealed',{salvos:revealBallisticLaunches(s)});if(hasDarkMatterZones(s)){s.ballisticLaunchTurn=s.turn;context.beginJump(s,die);}else next(s,'ew_commit');}
  settleAutomaticActions(s,die);return s;

 },
 shadow_fighter_discharge:(s,playerId,command,die,context)=>{
  if(command.type!=='shadow-fighter-discharge')fail('Choose Shadow fighter discharge');
  commitShadowFighterDischarge(s,playerId,command.orders);
  if(!shadowFighterDischargeActors(s).length)context.completeTurn(s,die);
  context.settleAutomaticActions(s,die);return s;
 },
 adjust:(s,playerId,command,die,context)=>{
  const {settleAutomaticActions,completeTurn}=context;
  if(command.type!=='self-repair')fail('Commit self-repair orders or decline');
  commitRepairOrders(s,playerId,command);if(!repairActors(s).length)completeTurn(s);
  settleAutomaticActions(s,die);return s;

 },
 link_unlink:(s,playerId,command,die,context)=>{
  const {settleAutomaticActions,completeTurn}=context;
  if(command.type!=='tractor-orders')fail('Commit tractor orders');commitTractorOrders(s,playerId,command);if(!tractorActors(s).length){resolveTractorOrders(s);completeTurn(s);}settleAutomaticActions(s,die);return s;

 },
 close_combat_ew:(s,playerId,command,die,context)=>{
  const {settleAutomaticActions,ccewEligible,ccewUnits,startFighterDeclarations,combat}=context;
  const ship=ccewEligible(s).find(x=>x.id===command.shipId&&x.owner_id===playerId&&!Object.hasOwn(s.closeCombatEW,x.id));
  if(command.type!=='close-combat-ew'||!ship)fail('Choose eligible ship');
  const ordinary=allocateCloseCombatEW(ship,ccewUnits(s),effectiveCCEWReserve(ship,s.elintDisruptions,s.ships,s.ewSnapshot??s.ships),command.allocation);
  const aegis=allocateShipAegis(ship,ccewUnits(s),s.turn,command.aegis??{},ordinary.targets);
  if(s.scenario?.npcScenario)assertNpcHostileTargets(s.scenario.npcScenario,playerId,[...Object.keys(ordinary.targets).filter(id=>ordinary.targets[id]>0),...Object.values(aegis.assignments)],ccewUnits(s));
  s.closeCombatEW[ship.id]={...ordinary,...(Object.keys(aegis.assignments).length?{aegis}:{})};
  if(ccewEligible(s).every(x=>Object.hasOwn(s.closeCombatEW,x.id))){record(s,'close_combat_ew_revealed',{allocations:s.closeCombatEW});startFighterDeclarations(s);}
  settleAutomaticActions(s,die);return s;

 },
 combat_pivot:(s,playerId,command,die,context)=>{
  const {settleAutomaticActions,openFighterOrders,combat}=context;
  if(command.type==='satellite-combat-pivot'){
   const o=satellitePivotOptions(s,hullProfile,effectiveCondition).find(x=>x.shipId===command.unitId&&x.ownerId===playerId);
   if(!o||!o.facings.includes(command.facing))fail('Choose an allowed satellite facing');
   const ship=s.ships.find(x=>x.id===o.shipId),result=applySatellitePivot(hullProfile(ship.private_state.trial.libraryId),ship,s.turn,command.facing);record(s,'satellite_combat_pivot',result);
  }else if(command.type==='fighter-combat-pivot'){
   const f=activeFighterFlights(s).find(x=>x.id===command.unitId&&x.owner_id===playerId);
   if(!f||tractorTargetLink(s,f.id))fail('Choose your fighter flight not held by tractor');
   Object.assign(f,fighterCombatPivot(f,command.steps));record(s,'fighter_combat_pivot',{flightId:f.id,facing:f.facing,thrustSpent:f.thrustUsed});
  }else if(command.type==='flyer-combat-pivot'){
   const f=activeCombatFlyers(s).find(x=>x.id===command.unitId&&x.owner_id===playerId);if(!f||tractorTargetLink(s,f.id))fail('Choose a Combat Flyer not held by tractor');Object.assign(f,flyerCombatPivotForShuttle(f,command.steps,s.turn),{combatPivoted:true});record(s,'combat_flyer_pivot',{craftId:f.id,facing:f.facing,thrustSpent:f.movement.spent});
  }else if(command.type==='combat-pivot-done'){s.locks[playerId]=true;if([...activeFighterFlights(s),...activeCombatFlyers(s)].every(f=>s.locks[f.owner_id])&&(s.osatPivotOwners??[]).every(id=>s.locks[id]))openFighterOrders(s);}
  else fail('Choose combat pivot or finish');
  settleAutomaticActions(s,die);return s;

 },
 fighter_orders:(s,playerId,command,die,context)=>{
  const {settleAutomaticActions,next}=context;
  if(command.type!=='fighter-orders')fail('Commit fighter orders');
  const flights=activeFighterFlights(s).map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]||{}})),geometry=(a,b,o)=>['fighter-flight','shuttle'].includes(b.kind)?fighterTargeting(a,b,{weaponId:o.weaponId??'primary',blockingHexes:[...terrainBlockingHexes(s.scenario),...enormousBlockingHexes(s.ships)]}):fighterShipPreview(a,b,{turn:s.turn,weaponId:o.weaponId??'primary',blockingHexes:[...terrainBlockingHexes(s.scenario),...enormousBlockingHexes(s.ships)]});
  const captured=validateCapturedPilotOrders(s,playerId,command.capturedPilotOrders??[]);
  const mineOrders=validateSmallCraftMineOrders(s,playerId,command.smallCraftMineOrders??[],command.orders??[],command.flyerOrders??[]);
  s.fighterOrders=commitFighterOrders(flights,s.fighterOrders,playerId,command.orders,geometry,s.turn,[...s.ships.filter(x=>live(x,s.turn)),...activeSmallCraft(s).filter(x=>x.kind==='shuttle')]);
  (s.capturedPilotOrders??={})[playerId]=captured;
  (s.smallCraftMineOrders??={})[playerId]=mineOrders;
  const flyers=activeCombatFlyers(s).map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]||{}}));s.flyerOrders??={};s.flyerOrders[playerId]=validateCombatFlyerOrders({flyers,targets:[...s.ships.filter(x=>live(x,s.turn)),...activeSmallCraft(s)],playerId,turn:s.turn,blockingHexes:terrainBlockingHexes(s.scenario),orders:command.flyerOrders??[]});
  if(s.scenario?.npcScenario){
   const targets=[...(s.fighterOrders[playerId]??[]),...(s.flyerOrders[playerId]??[])].filter(o=>o.role!=='defensive'&&typeof o.targetId==='string').map(o=>o.targetId);
   assertNpcHostileTargets(s.scenario.npcScenario,playerId,targets,[...s.ships,...activeSmallCraft(s)]);
  }
  if(fighterOrdersReady(flights,s.fighterOrders)&&flyers.every(f=>Object.hasOwn(s.flyerOrders,f.owner_id))&&capturedPilotOwners(s).every(id=>Object.hasOwn(s.capturedPilotOrders,id)))next(s,'fire_commit');
  settleAutomaticActions(s,die);return s;

 },
 fighter_aspect:(s,playerId,command,die,context)=>{
  const {settleAutomaticActions,endTurn}=context;
  const p=s.fighterAspects.find(x=>!x.direction);
  if(command.type!=='fighter-aspect'||p.actorId!==playerId||!p.choices.includes(command.direction))fail('Choose a legal incoming aspect');
  p.direction=command.direction;if(s.fighterAspects.every(x=>x.direction))endTurn(s,die);
  settleAutomaticActions(s,die);return s;

 },
 fighter_attack_result:(s,playerId,command,die,context)=>{
  const {settleAutomaticActions,next,endTurn,finishFighterCombat,resolveFighterShipDamage}=context;
  const p=s.fighterResultQueue[0];
  if(command.type!=='fighter-attack-ok'||p.actorId!==playerId||p.attackId!==command.attackId)fail('Acknowledge the current fighter attack');
  record(s,'fighter_attack_acknowledged',{attackId:p.attackId});s.fighterResultQueue.shift();
  if(!s.fighterResultQueue.length){const tier=s.fighterResultTier;s.fighterResultTier=null;if(tier==='exchange'){if(fighterExchangePrompt(s.fighterExchange))next(s,'fighter_damage');else finishFighterCombat(s,die);}else if(resolveFighterShipDamage(s,{}))endTurn(s,die);}
  settleAutomaticActions(s,die);return s;

 },
 fighter_ship_damage:(s,playerId,command,die,context)=>{
  const {settleAutomaticActions,endTurn,resolveFighterShipDamage}=context;
  const p=s.fighterShipPending;
  if(command.type!=='fighter-ship-damage'||p.actorId!==playerId||!p.choices.includes(command.choice))fail('Choose legal ship damage location');
  if(p.choiceType==='diffuser'){
   const journals={...s.fighterShipChoices?.diffuserJournals};journals[p.diffuserGun]=[...(journals[p.diffuserGun]??[]),command.choice];s.fighterShipChoices={...s.fighterShipChoices,diffuserJournals:journals};
  }else s.fighterShipChoices={...s.fighterShipChoices,[p.choiceType==='system'?'systemChoice':p.choiceType==='regenerative'?'regenerativeFacing':'sideChoice']:command.choice};
  if(resolveFighterShipDamage(s,s.fighterShipChoices)){s.fighterShipChoices={};endTurn(s,die);}
  settleAutomaticActions(s,die);return s;

 },
 fighter_damage:(s,playerId,command,die,context)=>{
  const {settleAutomaticActions,finishFighterCombat}=context;
  if(command.type!=='fighter-damage')fail('Select a fighter');
  s.fighterExchange=advanceFighterExchange(s.fighterExchange,playerId,command.slot,command.tendrilChoice);
  if(!fighterExchangePrompt(s.fighterExchange))finishFighterCombat(s,die);
  settleAutomaticActions(s,die);return s;

 }
});
