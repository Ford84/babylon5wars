import {hasBattleChameleon} from '../shared/battle-chameleon.mjs';
// Persist the authoritative snapshot and its compatibility mirrors in one D1 batch.
// Do not bypass the revision triggers or filter events.
export function fleetEntryFromStoredShip(row){
 const pub=JSON.parse(row.public_state_json),trial=JSON.parse(row.private_state_json).trial;
 return {ownerId:row.owner_id,catalogId:trial.libraryId??pub.libraryId,...(trial.vesselName?{vesselName:trial.vesselName}:{}),fighterFlights:trial.fighterFlights??{},fighterAmmo:trial.fighterAmmo??{},combatFlyers:trial.combatFlyers??0,boarding:trial.boarding??{},fleetService:trial.fleetService??'standard',...(trial.asturiasScenarioYear!==undefined?{asturiasScenarioYear:trial.asturiasScenarioYear}:{}),...(trial.historicalFighterYear!==undefined?{historicalFighterYear:trial.historicalFighterYear}:{}),...(trial.blastLoadout?{blastLoadout:trial.blastLoadout}:{}),...(trial.missileLoadout?{missileLoadout:trial.missileLoadout}:{}),...(trial.hangarConversions?{hangarConversions:trial.hangarConversions}:{}),...(trial.baseRotation?{baseRotation:trial.baseRotation}:{}),...(trial.satelliteControl?{satelliteControl:trial.satelliteControl}:{}),q:row.q,r:row.r,facing:row.facing,speed:row.speed};
}
export function shipMirrorStatement(db,gameId,ship){
 const values=[ship.owner_id,ship.q,ship.r,ship.facing,ship.speed,JSON.stringify(ship.public_state),JSON.stringify(ship.private_state)];
 // Compare persisted values, rather than assuming the old snapshot and mirror agree.
 // IS NOT is null-safe. Unchanged rows are not rewritten.
 return db.prepare('UPDATE ships SET owner_id=?,q=?,r=?,facing=?,speed=?,public_state_json=?,private_state_json=? WHERE id=? AND game_id=? AND (owner_id IS NOT ? OR q IS NOT ? OR r IS NOT ? OR facing IS NOT ? OR speed IS NOT ? OR public_state_json IS NOT ? OR private_state_json IS NOT ?)').bind(...values,ship.id,gameId,...values);
}
export function battlePersistenceStatements(db,{gameId,state:s,revision,stored,events,actorId}){
 // The normal persistence path mirrors real hulls and raw events. Do not
 // persist a CSS research battle until the complete private store is ready.
 if(hasBattleChameleon(s))throw new RangeError('CSS persistence requires complete private multiplayer storage');
 const snapshot=JSON.stringify(s);
 const statements=[stored?db.prepare('UPDATE battle_states SET revision=?,state_json=? WHERE game_id=?').bind(revision,snapshot,gameId):db.prepare('INSERT INTO battle_states(game_id,revision,state_json) VALUES(?,?,?)').bind(gameId,revision,snapshot)];
 statements.push(db.prepare('UPDATE games SET revision=?,phase_id=?,turn=?,status=? WHERE id=?').bind(revision,s.phase,s.turn,s.status,gameId));
 for(const ship of s.ships)statements.push(shipMirrorStatement(db,gameId,ship));
 for(const e of events)statements.push(db.prepare('INSERT INTO events(id,game_id,turn,phase_id,actor_id,event_type,public_json) VALUES(?,?,?,?,?,?,?)').bind(crypto.randomUUID(),gameId,e.turn,e.phase,actorId,e.type,JSON.stringify(e)));
 return statements;
}
