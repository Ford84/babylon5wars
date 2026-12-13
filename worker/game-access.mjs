import {blackHoleField,BLACK_HOLE_MAP} from '../shared/black-hole-battlefield.mjs';
import {opponentBehaviour} from '../shared/opponent-behaviour.mjs';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';
export async function member(db,g,u){return db.prepare('SELECT role FROM memberships WHERE game_id=? AND user_id=?').bind(g,u).first();}
export async function memberships(db,g){return (await db.prepare("SELECT m.user_id,m.role,m.faction,m.initiative_rank,CASE WHEN m.role='passive' AND g.opponent_behaviour='basic' THEN 'Basic Combat AI' WHEN m.role='passive' THEN 'Passive Opponent' ELSE u.display_name END AS display_name FROM memberships m JOIN users u ON u.id=m.user_id JOIN games g ON g.id=m.game_id WHERE m.game_id=? ORDER BY CASE WHEN m.role='host' THEN 0 ELSE 1 END,m.initiative_rank,m.user_id").bind(g).all()).results;}
export async function completedOrders(db,g){return (await db.prepare('SELECT player_id,payload_json,submitted_at FROM orders WHERE game_id=? AND turn=? AND phase_id=? ORDER BY submitted_at,player_id').bind(g.id,g.turn,g.phase_id).all()).results;}
// The database retains the original size IDs. Expose the combined logical
// preset to the API and simulator, preserving existing battle snapshots.
export function storedBoard(preset){
 const rectangular=MAP_PRESETS[preset].shape==='rectangular';
 return {size:rectangular?preset.slice(0,-5):preset,shape:rectangular?'rectangular':'axial'};
}
export function gameBoard(row){
 if(!row)return row;
 let terrain_hazards=[];try{terrain_hazards=JSON.parse(row.terrain_hazards_json||'[]');}catch{/* Older or malformed snapshots fail closed. */}
 return {...row,map_environment:row.map_environment==='hyperspace'?'hyperspace':(blackHoleField(terrain_hazards)?BLACK_HOLE_MAP:(row.map_artwork||row.map_environment||'normal-space')),opponent_behaviour:opponentBehaviour(row.opponent_behaviour),terrain_type:row.terrain_type||'clear-space',terrain_hazards,map_preset:row.map_shape==='rectangular'?row.map_preset+'-rect':row.map_preset};
}
