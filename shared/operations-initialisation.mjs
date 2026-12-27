import {restoreChurioCraft} from './churio-battle-damage.mjs';
import {applyMinesweeperComplement} from './minefield-scenario.mjs';
import {hasFighterBombCarrier} from './shadow-fighter-bombs.mjs';
import {initialiseShadowBombCarrier} from './shadow-fighter-bomb-battle.mjs';
import {fighterComplementBoxes} from './fighter-catalog.mjs';
import {initialiseBattleCargo,reconcileBattleCargo} from './battle-cargo.mjs';
import {carrierYachts} from './armed-yacht.mjs';
import {hasIndependentBays,configuredCarrierHull} from './hangar-bays.mjs';
import {initialiseCarrierBayAssignments} from './carrier-bay-operations.mjs';
import {upgradeEliteShuttles} from './elite-shuttle.mjs';
import {boardingPurchase,createBreachingPods} from './breaching-pod-rules.mjs';
import {carrierLifeboats} from './civilian-systems.mjs';
import {carrierFlyers,shuttleBoxes} from './flyer-shuttle.mjs';
import {fighterFlightData} from './centauri-combat-data.mjs';
import {hullProfile,hullSystems} from './vorchar.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {SHUTTLE} from './small-craft-state.mjs';
const shuttleSourceDefence=([fore,side])=>({forward:fore,aft:fore,port:side,starboard:side});
export function enableOperations(s){
 s.operations=true;if(s.scenario)s.scenario={...s.scenario,scope:'Ship weapons, EW, movement, damage, criticals, jump points, armed/unarmed shuttles and registered assault-shuttle crash-landing sabotage. Breaching pods use registered racial equipment profiles; legacy saved pods retain their stats. General ramming is not enabled.'};s.jumpPoints??=[];s.lastHexEntry??={};
 s.shuttles??=s.ships.flatMap(ship=>hasFighterBombCarrier(hullProfile(ship.public_state?.libraryId))?[]:Array.from({length:hullProfile(ship.public_state?.libraryId)?.shuttles??2},(_,i)=>i+1).map(n=>({id:ship.id+'-shuttle-'+n,kind:'shuttle',owner_id:ship.owner_id,carrierId:ship.id,label:ship.label+' · Shuttle '+n,slot:n,stats:{...SHUTTLE,thrust:hullProfile(ship.public_state?.libraryId)?.hangar?.shuttleThrust??4,armour:hullProfile(ship.public_state?.libraryId)?.hangar?.shuttleArmour??0,boxes:hullProfile(ship.public_state?.libraryId)?.hangar?.shuttleDamageBoxes??10,...(hullProfile(ship.public_state?.libraryId)?.hangar?.shuttleDefence?{defence:shuttleSourceDefence(hullProfile(ship.public_state?.libraryId).hangar.shuttleDefence)}:{})},status:'aboard',damage:0,q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.facing,speed:0})));
 if(!s.minesweeperComplementInitialised){let applied=false;for(const ship of s.ships){for(const craft of applyMinesweeperComplement(hullProfile(ship.public_state.libraryId),ship,s.shuttles)){s.shuttles[s.shuttles.findIndex(x=>x.id===craft.id)]=craft;applied=true;}}if(applied)s.minesweeperComplementInitialised=true;}
 if(!s.podComplementInitialised){for(const ship of s.ships){const t=ship.private_state.trial,hull=configuredCarrierHull(hullProfile(ship.public_state.libraryId),t.hangarConversions),f=fighterComplementBoxes(t.fighterComplement),p=boardingPurchase(hull,t.boarding??{},f,t.combatFlyers??0);if(p.count){const removed=s.shuttles.filter(x=>x.carrierId===ship.id&&x.craftType!=='minesweeping-shuttle').sort((a,b)=>a.slot-b.slot).slice(0,p.shuttles).map(x=>x.id);if(removed.length!==p.shuttles)throw new RangeError('Ordinary shuttle replacement exceeds available complement');s.shuttles=s.shuttles.filter(x=>!removed.includes(x.id));s.shuttles.push(...createBreachingPods(ship,p));}}s.podComplementInitialised=true;}
 if(!s.eliteShuttleComplementInitialised){for(const ship of s.ships){const upgraded=upgradeEliteShuttles(ship,hullProfile(ship.public_state.libraryId),s.shuttles);for(const craft of upgraded)s.shuttles[s.shuttles.findIndex(x=>x.id===craft.id)]=craft;}s.eliteShuttleComplementInitialised=true;}
 // Fixed civilian complements use the same lifecycle, without creating ordinary shuttle substitutes.
 if(!s.lifeboatComplementInitialised){for(const ship of s.ships)for(const craft of carrierLifeboats(ship,hullProfile(ship.public_state?.libraryId)))if(!s.shuttles.some(x=>x.id===craft.id))s.shuttles.push(craft);s.lifeboatComplementInitialised=true;}
 // Fixed armed yachts retain their own IDs and printed complement on reload.
 if(!s.yachtComplementInitialised){for(const ship of s.ships)for(const craft of carrierYachts(ship,hullProfile(ship.public_state?.libraryId)))if(!s.shuttles.some(x=>x.id===craft.id))s.shuttles.push(craft);if(s.ships.some(ship=>hullProfile(ship.public_state?.libraryId)?.yachtComplement))s.yachtComplementInitialised=true;}
 // Purchased armed shuttles are individual craft in the same lifecycle.
 if(!s.flyerComplementInitialised){
  for(const ship of s.ships){const hull=configuredCarrierHull(hullProfile(ship.public_state?.libraryId),ship.private_state.trial.hangarConversions);for(const f of carrierFlyers(ship,hull,ship.private_state.trial.combatFlyers??0))if(!s.shuttles.some(x=>x.id===f.id))s.shuttles.push(f);}
  s.flyerComplementInitialised=true;
 }
 initialiseBattleCargo(s);
 for(const ship of s.ships)initialiseShadowBombCarrier(s,ship);
 s.fighterFlights??=s.ships.flatMap(ship=>hasFighterBombCarrier(hullProfile(ship.public_state?.libraryId))?[]:(ship.private_state.trial.fighterComplement||[]).map((flight,i)=>({...structuredClone(flight),id:ship.id+'-flight-'+(i+1),kind:'fighter-flight',owner_id:ship.owner_id,carrierId:ship.id,label:fighterFlightData(flight.flightType).name+' '+(i+1),status:'aboard',q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.facing,speed:0})));
 for(const ship of s.ships){const t=ship.private_state.trial;if(t.churioPendingCraft){restoreChurioCraft(s,ship,t.churioPendingCraft);delete t.churioPendingCraft;}}
 for(const x of s.ships){const t=x.private_state.trial,hull=configuredCarrierHull(hullProfile(t.libraryId),t.hangarConversions);initialiseCarrierBayAssignments(s,x,hull);t.jump??={readyTurn:1,powered:!t.powerAllocation?.reactorShutdown&&!t.powerAllocation?.deactivated?.includes('jump_aft_centre')};if(effectiveCondition(t,s.turn).shipDestroyed||!hasIndependentBays(hull)&&(t.condition.damage.tracks.hangar?.marked??0)>=(hullSystems(t.libraryId).find(x=>x.id==='hangar')?.boxes??0))for(const c of s.shuttles.filter(c=>c.carrierId===x.id&&c.status==='aboard')){c.status='destroyed';c.damage=shuttleBoxes(c);}}
 if(s.phase==='movement'&&!s.unitMoveOrder){s.unitMoveOrder=(s.moveOrder||s.ships.map(x=>x.owner_id)).map(id=>s.ships.find(x=>x.owner_id===id)?.id).filter(Boolean);s.unitLocks=Object.fromEntries(s.ships.filter(x=>s.locks[x.owner_id]).map(x=>[x.id,true]));}
 reconcileBattleCargo(s);
 return s;
}
