import {blackHoleField,blackHoleMapForField} from '../shared/black-hole-battlefield.mjs';
import {opponentBehaviour,aiParticipantPolicy,visibleAiName,OPPONENT_BEHAVIOURS} from '../shared/opponent-behaviour.mjs';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';
export async function member(db,g,u){return db.prepare('SELECT role FROM memberships WHERE game_id=? AND user_id=?').bind(g,u).first();}
export async function memberships(db,g){
 const rows=(await db.prepare("SELECT m.user_id,m.role,m.faction,m.initiative_rank,u.display_name,g.opponent_behaviour AS legacy_policy FROM memberships m JOIN users u ON u.id=m.user_id JOIN games g ON g.id=m.game_id WHERE m.game_id=? ORDER BY CASE WHEN m.role='host' THEN 0 WHEN m.role='passive' THEN 2 ELSE 1 END,m.initiative_rank,m.user_id").bind(g).all()).results;
 return rows.map(({legacy_policy,...m})=>{if(m.role!=='passive')return m;const behaviour=aiParticipantPolicy(m.user_id,g,legacy_policy);return {...m,opponentBehaviour:behaviour,display_name:m.user_id==='passive:'+g?OPPONENT_BEHAVIOURS[behaviour]:visibleAiName(m.display_name,m.user_id,behaviour)};});
}
export async function completedOrders(db,g){return (await db.prepare('SELECT player_id,payload_json,submitted_at FROM orders WHERE game_id=? AND turn=? AND phase_id=? ORDER BY submitted_at,player_id').bind(g.id,g.turn,g.phase_id).all()).results;}
// The database retains the original size IDs. Expose the combined logical
// preset to the API and simulator, preserving existing battle snapshots.
export function storedBoard(preset){
 if(preset==='tirrith_system')return {size:'inner',shape:'rectangular',customPreset:preset};
 const rectangular=MAP_PRESETS[preset].shape==='rectangular';
 return {size:rectangular?preset.slice(0,-5):preset,shape:rectangular?'rectangular':'axial'};
}
export function gameBoard(row){
 if(!row)return row;
 let terrain_hazards=[];try{terrain_hazards=JSON.parse(row.terrain_hazards_json||'[]');}catch{/* Older or malformed snapshots fail closed. */}
 return {...row,map_environment:row.map_environment==='hyperspace'?'hyperspace':(blackHoleField(terrain_hazards)?blackHoleMapForField(blackHoleField(terrain_hazards)):(row.map_artwork||row.map_environment||'normal-space')),opponent_behaviour:opponentBehaviour(row.opponent_behaviour),terrain_type:row.terrain_type||'clear-space',terrain_hazards,map_preset:row.custom_map_preset==='tirrith_system'?row.custom_map_preset:(row.map_shape==='rectangular'?row.map_preset+'-rect':row.map_preset)};
}
