import {initialiseBattleShip} from './battle-initialisation.mjs';
import {enableOperations} from './operations-initialisation.mjs';
import {hullProfile} from './hull-registry.mjs';
import {DELTA_V_SOURCE} from './fighter-catalog.mjs';
import {TIRRITH_CARRIER_ID} from './tirrith-patrols.mjs';

// Stage the real carrier and its physical rail occupants together before
// mutating the live battle. The Tirrith scenario permits standard Delta-V only.
export function deployTirrithCarrier(battle,patrol,ownerId,die){
 const hull=hullProfile(TIRRITH_CARRIER_ID);
 if(!hull?.selectable||!hull.automaticCombatReady)throw new RangeError('Tirrith requires the registered Raider Strike Carrier');
 const id=patrol.id+'-ship';
 if(battle.ships.some(u=>u.id===id))throw new RangeError('Duplicate Tirrith carrier');
 const row={id,owner_id:ownerId,label:'Raider Strike Carrier',q:patrol.q,r:patrol.r,
  facing:patrol.facing,speed:patrol.mode==='patrol'?battle.tirrithPatrols.speed:0,
  private_state:{trial:{id,ownerId,libraryId:hull.id,shipDataRevision:hull.dataRevision,
   q:patrol.q,r:patrol.r,facing:patrol.facing,speed:patrol.mode==='patrol'?battle.tirrithPatrols.speed:0,
   tirrithDeltaVOnly:true,fighterFlights:{[DELTA_V_SOURCE.id]:4}}}};
 const journal=[];
 const ship=initialiseBattleShip(row,{operations:true,mapEnvironment:battle.mapEnvironment,
  terrainType:battle.scenario.terrainType,scenario:battle.scenario,initialDie:die,journal});
 const staged={ships:[ship],turn:battle.turn,phase:'power',scenario:{}};
 enableOperations(staged);
 const rails=staged.fighterFlights.filter(f=>f.carrierId===id);
 const counts=new Map();
 for(const f of rails){
  if(f.flightType!==DELTA_V_SOURCE.id||!f.hangarBayId)throw new RangeError('Invalid Tirrith carrier complement');
  counts.set(f.hangarBayId,(counts.get(f.hangarBayId)??0)+f.fighters.length);
 }
 const expected=hull.hangar.bays.filter(b=>b.fighterInstallation?.startsWith('external-'));
 if(expected.length!==5||expected.some(b=>counts.get(b.systemId)!==b.fighters))throw new RangeError('Tirrith carrier rails are not fully occupied');
 battle.ships.push(ship);
 battle.fighterFlights.push(...rails);
 battle.shuttles.push(...staged.shuttles);
 battle.journal.push(...journal);
 return ship;
}
