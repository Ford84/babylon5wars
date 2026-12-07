import {fighterFlightData} from './fighter-catalog.mjs';
import {fighterAmmunitionView} from './fighter-ammunition-visibility.mjs';
import {energyMineBattleView} from './energy-mine-battle.mjs';
import {pulsarBattleView} from './pulsar-mine-battle.mjs';
import {gravityNetView} from './battle-gravity-net.mjs';
import {movementRendezvousOptions} from './partial-fighter-launch.mjs';
import {hangarGrappleOptions} from './hangar-grapple.mjs';
import {repairOptionsForOwner} from './battle-self-repair.mjs';
import {podView} from './breaching-pod-battle.mjs';
import {grappleView} from './grappling-claw-battle.mjs';
import {boardingView} from './boarding-battle.mjs';
import {ballisticDefenceView} from './ballistic-ship-tier.mjs';
import {ballisticBattleView} from './ballistic-battle.mjs';
import {activeSmallCraft} from './vorchan-operations.mjs';
import {diceRequestView} from './battle-dice.mjs';
import {tractorOptions,tractorActors} from './battle-tractors.mjs';
import {activeCombatFlyers} from './flyer-shuttle.mjs';
import {defenceState,publicInactiveInterceptorWeb} from './advanced-defences.mjs';
import {PLAY_PHASES} from './battle-phase-data.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {movementHeading} from './movement-rules.mjs';
import {shuttleView,currentMover,entryOptions,jumpAvailability,hangarOptions,activeFighterFlights} from './vorchan-operations.mjs';
import {effectiveCCEWReserve} from './elint.mjs';
import {closeCombatTargets} from './close-combat-ew.mjs';
import {fighterOrdersView} from './fighter-orders.mjs';
import {fighterExchangePrompt} from './fighter-combat.mjs';
import {criticalView} from './guided-criticals.mjs';
import {guidedCombatView} from './guided-combat.mjs';
const trial=x=>x.private_state.trial;
export function buildBattleView(s,playerId,{requiredActors,ccewEligible,ccewUnits}){
 const required=requiredActors(s),enemyEWRevealed=['ew_disruption','jump_formation','movement','weapon_movement','close_combat_ew','combat_pivot','fighter_orders','fire_commit','fire_resolution','fighter_aspect','fighter_attack_result','fighter_damage','fighter_ship_damage','critical_resolution','vortex_closure','hangar','link_unlink','adjust'].includes(s.phase)||s.status==='finished';
 const ships=s.ships.map(ship=>{
  const t=trial(ship),c=effectiveCondition(t,s.turn),own=ship.owner_id===playerId;
  return {...ship,private_state:own?ship.private_state:undefined,public_state:{...ship.public_state,...(!own?{fighterAmmo:undefined}:{}),inactiveInterceptorWeb:publicInactiveInterceptorWeb(ship,s.turn),travelFacing:ship.speed===0?null:movementHeading({facing:ship.facing,motionFacing:t.movement?.state?.motionFacing,speed:ship.speed}),rolled:!!t.movement?.state?.rolled,condition:{...c,weapons:undefined},...(t.advancedSystems?{advancedDefence:defenceState(ship,s.turn)}:{}),damage:s.resolution?.states?.[ship.id]||t.condition.damage,ew:enemyEWRevealed?t.ewAllocation:undefined,deactivated:t.powerAllocation?.turn===s.turn?t.powerAllocation.deactivated:[],shipDataRevision:t.shipDataRevision,jumpCheck:t.jump?.lastCheck},sameHexPrevious:s.approaches[ship.id]||{}};
 });
 const shuttles=(s.shuttles||[]).map(x=>{const d=s.resolution?.states?.[x.id],view=shuttleView(d?{...x,damage:d.shuttleDamage||0,status:d.shipDestroyed?'destroyed':x.status}:x);if(x.owner_id!==playerId){delete view.cargoUnits;delete view.cargoLost;delete view.cargoDamageAccounted;delete view.cargoTransferTurn;}return {...view,sameHexPrevious:s.approaches?.[x.id]||{}};});
 const mover=currentMover(s);
 return {energyMinePending:energyMineBattleView(s),pulsarPending:pulsarBattleView(s),gravityNet:gravityNetView(s,playerId),selfRepairOptions:s.phase==='adjust'?repairOptionsForOwner(s,playerId):[],pods:podView(s,playerId,mover),grappling:grappleView(s,playerId,mover),boarding:boardingView(s,playerId),...ballisticBattleView(s,playerId,[...s.ships,...activeSmallCraft(s)].map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]??{}}))),ballisticDefence:s.phase==='fire_resolution'&&!s.ballisticTier&&s.ballisticResolvedTurn!==s.turn?ballisticDefenceView(s,[...s.ships,...activeSmallCraft(s)].map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]??{}})),playerId):[],ballisticPending:s.ballisticPending?{...s.ballisticPending}:null,diceRequest:diceRequestView(s),mapEnvironment:s.mapEnvironment??'normal-space',hyperspaceCurrent:s.hyperspaceCurrent?.turn===s.turn?s.hyperspaceCurrent:null,ships,tractorLinks:s.tractorLinks??[],...(s.phase==='link_unlink'?{tractorOptions:tractorOptions(s,playerId),tractorConsentOptions:[...s.ships,...(s.shuttles??[]).filter(x=>x.status==='deployed')].filter(x=>x.owner_id===playerId).map(x=>({id:x.id,label:x.label}))}:{}),combatFlyerOrders:s.phase==='fighter_orders'?(s.flyerOrders?.[playerId]??[]):[],revealedCombatFlyerOrders:s.phase==='fire_resolution'?Object.values(s.flyerOrders??{}).flat():[],revealedFighterOrders:s.phase==='fire_resolution'?Object.values(s.fighterOrders||{}).flat():[],closeCombatOptions:s.phase==='close_combat_ew'?ccewEligible(s).filter(x=>x.owner_id===playerId&&!Object.hasOwn(s.closeCombatEW,x.id)).map(x=>({shipId:x.id,label:x.label,reserved:effectiveCCEWReserve(x,s.elintDisruptions),targets:closeCombatTargets(x,ccewUnits(s)).map(f=>({id:f.id,label:f.label}))})):[],fighterAspect:s.phase==='fighter_aspect'?s.fighterAspects.find(x=>!x.direction):null,fighterOrders:s.phase==='fighter_orders'?fighterOrdersView(activeFighterFlights(s),s.fighterOrders,playerId):null,fighterAttackResult:s.phase==='fighter_attack_result'?s.fighterResultQueue[0]:null,fighterShipPending:s.phase==='fighter_ship_damage'?s.fighterShipPending:null,fighterDamage:s.phase==='fighter_damage'?fighterExchangePrompt(s.fighterExchange):null,carrierEscape:s.carrierEscape||null,elintContext:enemyEWRevealed?{initial:s.ewSnapshot||[],disruptions:s.elintDisruptions||[]}:null,elintDisruption:s.phase==='ew_disruption'?s.elintDisruptions.find(x=>x.removed===null):null,unitPhaseLocks:s.unitPhaseLocks||{},operations:!!s.operations,shuttles,fighterFlights:(s.fighterFlights||[]).map(f=>{const d=s.resolution?.states?.[f.id]||f;return fighterAmmunitionView({...d,sameHexPrevious:s.approaches?.[f.id]||{}},fighterFlightData(f.flightType).ammunitionWeapon,[...s.ships,...activeSmallCraft(s)],playerId,{launchPending:s.phase==='ballistic_launch'});}).filter(x=>x.status==='deployed'||x.owner_id===playerId),jumpPoints:(s.jumpPoints||[]).filter(p=>p.status!=='closed'),movingUnitId:mover?.id,fighterRendezvous:mover?.owner_id===playerId?movementRendezvousOptions(s,mover):[],recoveryObjects:(s.recoveryObjects??[]).map(({fighter,...d})=>d),hangarGrapples:mover?.owner_id===playerId?hangarGrappleOptions(s,mover):[],entryPoints:mover?entryOptions(s,mover):[],jumpStatus:Object.fromEntries(s.ships.map(x=>[x.id,jumpAvailability(s,x)])),hangars:s.operations?Object.fromEntries(s.ships.filter(x=>x.owner_id===playerId).map(x=>[x.id,hangarOptions(s,x)])):{},criticalResolution:criticalView(s),resolution:guidedCombatView(s),phase:PLAY_PHASES.find(p=>p.id===s.phase),phases:PLAY_PHASES,scenario:s.scenario,needsAction:required.includes(playerId),required,locked:!!s.locks[playerId],declarations:s.phase==='fire_commit'?s.declarations.filter(d=>d.playerId===playerId):['fire_resolution'].includes(s.phase)?s.declarations:[],defences:s.phase==='fire_resolution'?s.defences.filter(d=>s.combatStarted||d.playerId===playerId):[],pending:s.pending||[],dice:s.combatStarted?s.dice:[],attacks:s.attacks||[],winner:s.winner};
}
