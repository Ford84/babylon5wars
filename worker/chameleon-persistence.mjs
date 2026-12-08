// Explicit server-side research writer. The normal Worker start and command
// routes still reject CSS battles. A saved snapshot is inspectable read-only.
import {hasBattleChameleon} from '../shared/battle-chameleon.mjs';
import {buildCSSPrivatePreview,cssPublicEvents} from '../shared/chameleon-privacy.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';
export function cssResearchPersistenceStatements(db,{gameId,state,revision,stored,events,actorId}){
 if(!hasBattleChameleon(state))throw new RangeError('Expected CSS research state');
 if(!Number.isSafeInteger(revision)||revision<1||stored&&revision!==stored.revision+1)throw new RangeError('Invalid research revision');
 const s=structuredClone(state);s.journal=[];
 // The authoritative battle_states row retains all private information.
 // Compatibility mirrors have only observer-safe geometry and apparent hull
 // data. Never copy the true label, trial, private journal or mount IDs there.
 const view=buildCSSPrivatePreview(s,null,{lookup:hullProfile,condition:effectiveCondition,requiredActors:()=>[]});
 const snapshot=JSON.stringify(s);
 const statements=[stored?db.prepare('UPDATE battle_states SET revision=?,state_json=? WHERE game_id=?').bind(revision,snapshot,gameId):db.prepare('INSERT INTO battle_states(game_id,revision,state_json) VALUES(?,?,?)').bind(gameId,revision,snapshot)];
 statements.push(db.prepare('UPDATE games SET revision=?,phase_id=?,turn=?,status=?,private_fleets=1 WHERE id=?').bind(revision,s.phase,s.turn,s.status,gameId));
 for(const u of view.ships){
  const values=[u.owner_id,u.label,u.q,u.r,u.facing,u.speed,JSON.stringify(u.public_state),'{}'];
  statements.push(db.prepare('UPDATE ships SET owner_id=?,label=?,q=?,r=?,facing=?,speed=?,public_state_json=?,private_state_json=? WHERE id=? AND game_id=? AND (owner_id IS NOT ? OR label IS NOT ? OR q IS NOT ? OR r IS NOT ? OR facing IS NOT ? OR speed IS NOT ? OR public_state_json IS NOT ? OR private_state_json IS NOT ?)').bind(...values,u.id,gameId,...values));
 }
 for(const e of cssPublicEvents(events??[]))statements.push(db.prepare('INSERT INTO events(id,game_id,turn,phase_id,actor_id,event_type,public_json) VALUES(?,?,?,?,?,?,?)').bind(crypto.randomUUID(),gameId,e.turn,e.phase,actorId,e.type,JSON.stringify(e)));
 return statements;
}
