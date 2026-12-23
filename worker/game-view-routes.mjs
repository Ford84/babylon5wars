import {darkMatterEventForViewer} from '../shared/dark-matter-battle.mjs';
import {json,fail} from './http.mjs';
import {completedOrders} from './game-access.mjs';
import {VORCHAN_LIBRARY_RECORD} from '../shared/vorchan-trial-library.mjs';
import {requiredPlayers,safeShip} from '../shared/coordinator.mjs';
export async function stagingSnapshot({req,db,gameId,game,members,user,phase,route}){
 if(!route&&req.method==='GET'){
  const shipRows=(await db.prepare('SELECT * FROM ships WHERE game_id=?').bind(gameId).all()).results;const templateRows=(await db.prepare('SELECT id,definition_json FROM scs_templates WHERE id IN (SELECT template_id FROM ships WHERE game_id=? AND template_id IS NOT NULL)').bind(gameId).all()).results;const templateById=new Map(templateRows.map(t=>[t.id,JSON.parse(t.definition_json)]));const ships=shipRows.map(s=>{const visible=safeShip(s,user.id);if(game.status==='setup'&&(s.owner_id===user.id||game.host_id===user.id)){const loadout=JSON.parse(s.private_state_json||'{}').trial?.missileLoadout;if(loadout)visible.public_state.missileLoadout=loadout;}if(s.owner_id===user.id||game.host_id===user.id){if(JSON.parse(s.public_state_json||'{}').libraryId===VORCHAN_LIBRARY_RECORD.id)visible.library_stats={engineEfficiency:VORCHAN_LIBRARY_RECORD.engineEfficiency.power,accelerationCost:VORCHAN_LIBRARY_RECORD.accelerationCost,initiativeBonus:VORCHAN_LIBRARY_RECORD.initiativeBonus,source:VORCHAN_LIBRARY_RECORD.source};const definition=templateById.get(s.template_id);if(definition){visible.library_stats={engineEfficiency:definition.stats.engineEfficiency,accelerationCost:definition.stats.accelerationCost??null,initiativeBonus:definition.stats.initiativeBonus};}}return visible;});const orders=await completedOrders(db,game),completed=orders.map(o=>o.player_id),required=requiredPlayers(phase,members,completed);
  return json({game,phase,members,ships,readiness:members.map(m=>({id:m.user_id,name:m.display_name,submitted:completed.includes(m.user_id),required:required.includes(m.user_id)})),needsAction:required.includes(user.id),myOrder:orders.find(o=>o.player_id===user.id)?JSON.parse(orders.find(o=>o.player_id===user.id).payload_json):null});
 }
 return null;
}
export async function gameViewRoute({req,env,db,url,gameId,game,members,user,route}){
 if(route==='ship-image'&&req.method==='PUT'){
  if(!env.SHIP_IMAGES)return fail('Image storage unavailable',503);
  const shipId=url.searchParams.get('shipId');
  if(!shipId||!/^[a-f0-9-]{36}$/i.test(shipId))return fail('Invalid ship ID');
  const ship=await db.prepare('SELECT id,owner_id FROM ships WHERE id=? AND game_id=?').bind(shipId,gameId).first();
  if(!ship)return fail('Ship not found',404);
  if(ship.owner_id!==user.id&&game.host_id!==user.id)return fail('Not permitted to change this image',403);
  const mime=req.headers.get('content-type')||'';
  if(!['image/png','image/jpeg','image/webp'].includes(mime))return fail('PNG, JPEG or WebP required',415);
  const size=Number(req.headers.get('content-length'));
  if(!Number.isFinite(size)||size<1||size>2_000_000)return fail('Image must be 1 byte–2 MB',413);
  const body=await req.arrayBuffer();if(body.byteLength!==size)return fail('Image size mismatch',400);
  const b=new Uint8Array(body);
  const png=b.length>=8&&[137,80,78,71,13,10,26,10].every((x,i)=>b[i]===x);
  const jpg=b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255;
  const webp=b.length>=12&&String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP';
  if(!(mime==='image/png'&&png||mime==='image/jpeg'&&jpg||mime==='image/webp'&&webp))return fail('Image content does not match declared type',415);
  await env.SHIP_IMAGES.put(gameId+'/'+shipId,body,{httpMetadata:{contentType:mime}});
  return json({ok:true,shipId});
 }
 if(route==='ship-image'&&req.method==='GET'){
  if(!env.SHIP_IMAGES)return fail('Image storage unavailable',503);
  const shipId=url.searchParams.get('shipId');
  if(!shipId||!/^[a-f0-9-]{36}$/i.test(shipId))return fail('Invalid ship ID');
  const ship=await db.prepare('SELECT id FROM ships WHERE id=? AND game_id=?').bind(shipId,gameId).first();if(!ship)return fail('Ship not found',404);
  const object=await env.SHIP_IMAGES.get(gameId+'/'+shipId);if(!object)return fail('Image not found',404);
  return new Response(object.body,{headers:{'content-type':object.httpMetadata?.contentType||'application/octet-stream','cache-control':'private, no-store','x-content-type-options':'nosniff'}});
 }
 if(route==='events'&&req.method==='GET'){const before=url.searchParams.get('before');if(before!==null&&(!before||before.length>200))return fail('Invalid event cursor');const fields='SELECT id,turn,phase_id,actor_id,event_type,public_json,created_at FROM events WHERE game_id=?';const query=before===null?db.prepare(fields+' ORDER BY rowid DESC LIMIT 100').bind(gameId):db.prepare(fields+' AND rowid < (SELECT rowid FROM events WHERE game_id=? AND id=?) ORDER BY rowid DESC LIMIT 100').bind(gameId,gameId,before);const rows=await query.all();return json(rows.results.flatMap(e=>{const visible=darkMatterEventForViewer(JSON.parse(e.public_json),user.id);return visible?[{...e,public:visible,public_json:undefined}]:[];}));}
 if(route==='export'&&req.method==='GET'){if(gameId.startsWith('campaign-battle-'))return fail('Campaign battles contain private persistent ship conditions; raw export is unavailable',403);if(user.id!==game.host_id)return fail('Host only',403);const ships=(await db.prepare('SELECT * FROM ships WHERE game_id=?').bind(gameId).all()).results;const orders=(await db.prepare('SELECT * FROM orders WHERE game_id=?').bind(gameId).all()).results;const events=(await db.prepare('SELECT * FROM events WHERE game_id=?').bind(gameId).all()).results;const snapshot=game.status==='finished'?await db.prepare('SELECT revision,state_json FROM battle_states WHERE game_id=?').bind(gameId).first():null;const battle=snapshot&&snapshot.revision===game.revision?JSON.parse(snapshot.state_json):null;return json({...(battle?.status==='finished'&&Array.isArray(battle.fighterFlights)&&Array.isArray(battle.shuttles)?{craftInventory:{fighterFlights:battle.fighterFlights,shuttles:battle.shuttles}}:{}),format:'b5w-stage1-v1',exportedAt:new Date().toISOString(),game,members,ships,orders,events});}
 return null;
}
