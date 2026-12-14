import {capturedPilotOwners} from './captured-pilot-battle.mjs';
import {shadowTelepathActors} from './shadow-special-battle.mjs';
import {shadowFighterDischargeActors} from './shadow-fighter-bomb-battle.mjs';
import {enormousEWActors} from './enormous-ew.mjs';
import {gravityNetActors} from './battle-gravity-net.mjs';
import {repairActors} from './battle-self-repair.mjs';
import {podActors} from './breaching-pod-battle.mjs';
import {grappleActors} from './grappling-claw-battle.mjs';
import {crashActors,marineActors} from './boarding-battle.mjs';
import {ballisticLaunchActors} from './ballistic-battle.mjs';
import {tractorActors} from './battle-tractors.mjs';
import {activeCombatFlyers} from './flyer-shuttle.mjs';
import {fighterExchangePrompt} from './fighter-combat.mjs';
import {activeFighterFlights,currentMover} from './vorchan-operations.mjs';
import {liveShip} from './battle-state-access.mjs';
const distinct=values=>[...new Set(values)];
const smallOwners=s=>distinct([...activeFighterFlights(s),...activeCombatFlyers(s)].map(f=>f.owner_id));
export const PHASE_ACTORS=Object.freeze({
 telepathic_attacks:s=>shadowTelepathActors(s),
 collision_resolution:s=>[s.collisionPending?.actorId].filter(Boolean),
 enormous_ew:s=>enormousEWActors(s),
 weapon_movement:s=>gravityNetActors(s),
 boarding_approach:s=>distinct([...crashActors(s),...grappleActors(s),...podActors(s)]),
 marine_attack:s=>marineActors(s),
 link_unlink:s=>tractorActors(s),
 adjust:s=>repairActors(s),
 shadow_fighter_discharge:s=>shadowFighterDischargeActors(s),
 ballistic_launch:(s,{attackShips})=>ballisticLaunchActors(s,attackShips(s)),
 close_combat_ew:(s,{ccewEligible})=>distinct(ccewEligible(s).filter(x=>!Object.hasOwn(s.closeCombatEW,x.id)).map(x=>x.owner_id)),
 combat_pivot:s=>distinct([...smallOwners(s),...(s.osatPivotOwners??[])]).filter(id=>!s.locks[id]),
 fighter_orders:s=>distinct([...smallOwners(s),...capturedPilotOwners(s)]).filter(id=>!Object.hasOwn(s.fighterOrders||{},id)),
 fighter_attack_result:s=>[s.fighterResultQueue?.[0]?.actorId].filter(Boolean),
 fighter_ship_damage:s=>[s.fighterShipPending.actorId],
 fighter_aspect:s=>[s.fighterAspects.find(x=>!x.direction)?.actorId].filter(Boolean),
 fighter_damage:s=>[fighterExchangePrompt(s.fighterExchange)?.actorId].filter(Boolean),
 critical_resolution:s=>s.criticalResolution?[s.criticalResolution.actorId]:null,
 ew_disruption:s=>[s.elintDisruptions.find(x=>x.removed===null)?.actorId].filter(Boolean),
 movement:s=>{if(s.operations){const unit=currentMover(s);return unit?[unit.owner_id]:[];}return (s.moveOrder||[]).filter(id=>!s.locks[id]&&liveShip(s.ships.find(x=>x.owner_id===id),s.turn)).slice(0,1);},
 fire_resolution:s=>s.resolution?[s.resolution.actorId]:s.combatStarted?distinct((s.pending||[]).map(x=>x.actorId??[...s.ships,...(s.fighterFlights||[]),...(s.shuttles||[])].find(y=>y.id===x.targetId)?.owner_id).filter(Boolean)):null
});
