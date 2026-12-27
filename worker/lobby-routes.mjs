import {validateBattleYear} from '../shared/battle-year.mjs';
import {isOpponentBehaviour,OPPONENT_BEHAVIOURS,aiParticipantId,aiParticipantName,MAX_BATTLE_PARTICIPANTS,MAX_HUMAN_PARTICIPANTS} from '../shared/opponent-behaviour.mjs';
import {json,fail,readBody} from './http.mjs';
import {uuid,bytes,hex,sha} from './auth.mjs';
import {gameBoard,storedBoard} from './game-access.mjs';
import {isMapPreset} from '../shared/battle-setup.mjs';
import {isVorchanModelId} from '../shared/vorchan-models.mjs';
import {validateScenarioHazards,hyperspaceBattlefieldSettings} from '../shared/hyperspace-scenario-setup.mjs';
import {blackHoleField,storedMapArtwork,isBlackHoleMap} from '../shared/black-hole-battlefield.mjs';
import {battlefieldType,battlefieldSettings,isGeneratedTerrain} from '../shared/terrain-editor.mjs';
import {MAP_PRESETS,boardContains} from '../shared/battle-setup.mjs';
// Called only with an authenticated user.
export async function lobbyRoute({req,db,path,user}){
 if(path==='/api/games'&&req.method==='GET'){const rows=await db.prepare('SELECT g.* FROM games g JOIN memberships m ON m.game_id=g.id WHERE m.user_id=? ORDER BY g.created_at DESC').bind(user.id).all();return json(rows.results.map(gameBoard));}
 if(path==='/api/games'&&req.method==='POST'){
  const b=await readBody(req),id=uuid(),title=String(b.title||'New battle').trim().slice(0,100),mapPreset=b.mapPreset??'standard',modelId=b.modelId??'attack-cruiser-rc2',mode=b.mode??'multiplayer';
  if(!isMapPreset(mapPreset)||!isVorchanModelId(modelId)||!['multiplayer','solo-test'].includes(mode))return fail('Invalid battlefield setup choice');
  const opponent=b.opponentBehaviour??'passive';
  if(!isOpponentBehaviour(opponent)||opponent==='basic'&&mode!=='solo-test')return fail('Invalid opponent behaviour');
  if(b.privateFleets!==undefined&&(typeof b.privateFleets!=='boolean'||b.privateFleets&&mode!=='multiplayer'))return fail('Private fleets require multiplayer');
  let battleYear=null;try{if(b.battleYear!==undefined)battleYear=validateBattleYear(b.battleYear);}catch(e){return fail(e.message);}
  const board=storedBoard(mapPreset);
  const create=b.privateFleets===true?db.prepare("INSERT INTO games(id,title,host_id,status,map_preset,map_shape,custom_map_preset,model_id,mode,private_fleets,battle_year) VALUES(?,?,?,'setup',?,?,?,?,?,1,?)").bind(id,title,user.id,board.size,board.shape,board.customPreset??null,modelId,mode,battleYear):db.prepare("INSERT INTO games(id,title,host_id,status,map_preset,map_shape,custom_map_preset,model_id,mode,opponent_behaviour,battle_year) VALUES(?,?,?,'setup',?,?,?,?,?,?,?)").bind(id,title,user.id,board.size,board.shape,board.customPreset??null,modelId,mode,opponent,battleYear);
  const statements=[create,db.prepare('INSERT INTO memberships(game_id,user_id,role) VALUES(?,?,?)').bind(id,user.id,'host')];
  if(mode==='solo-test'){
   const passiveId='passive:'+id;
   // No password can authenticate this internal per-battle identity.
   statements.push(db.prepare('INSERT INTO users(id,display_name,password_hash) VALUES(?,?,?)').bind(passiveId,'Passive Opponent ('+id+')','disabled:passive'));
   statements.push(db.prepare('INSERT INTO memberships(game_id,user_id,role) VALUES(?,?,?)').bind(id,passiveId,'passive'));
  }
  await db.batch(statements);return json({id,mode,opponentBehaviour:opponent,battleYear},201);
 }
 if(path==='/api/invitations/redeem'&&req.method==='POST'){const b=await readBody(req);if(typeof b.token!=='string'||b.token.length>200)return fail('Invalid invitation');const key=await sha(b.token);const invite=await db.prepare("SELECT * FROM invitations WHERE token_hash=? AND used_by IS NULL AND expires_at>datetime('now')").bind(key).first();if(!invite)return fail('Invitation expired or already used',404);const invitedGame=await db.prepare('SELECT status,mode FROM games WHERE id=?').bind(invite.game_id).first();if(invitedGame?.mode==='solo-test')return fail('Solo tests do not accept other players',409);if(invitedGame?.status!=='setup')return fail('This battle has already started',409);const result=await db.batch([db.prepare("UPDATE invitations SET used_by=? WHERE token_hash=? AND used_by IS NULL AND EXISTS(SELECT 1 FROM games WHERE id=? AND status='setup' AND mode='multiplayer') AND (((SELECT COUNT(*) FROM memberships WHERE game_id=?)<4 AND (SELECT COUNT(*) FROM memberships WHERE game_id=? AND role<>'passive')<2) OR EXISTS(SELECT 1 FROM memberships WHERE game_id=? AND user_id=?))").bind(user.id,key,invite.game_id,invite.game_id,invite.game_id,invite.game_id,user.id),db.prepare("UPDATE games SET revision=revision+1 WHERE id=? AND EXISTS(SELECT 1 FROM invitations WHERE token_hash=? AND used_by=?) AND NOT EXISTS(SELECT 1 FROM memberships WHERE game_id=? AND user_id=?) AND private_fleets=0 AND EXISTS(SELECT 1 FROM memberships WHERE game_id=? AND role='passive')").bind(invite.game_id,key,user.id,invite.game_id,user.id,invite.game_id),db.prepare('INSERT OR IGNORE INTO memberships(game_id,user_id) SELECT ?,? WHERE EXISTS(SELECT 1 FROM invitations WHERE token_hash=? AND used_by=?)').bind(invite.game_id,user.id,key,user.id)]);if(result[0].meta.changes!==1)return fail('Invitation already used or battle has no available player slot',409);return json({gameId:invite.game_id});}
 return null;
}
// Host-only deletion preserves its original pre-membership lookup and transaction.
export async function deleteGameRoute({req,db,gameId,route,user}){
 if(!route&&req.method==='DELETE'){
  if(gameId.startsWith('campaign-battle-'))return fail('Campaign battles cannot be deleted independently',409);
  const existing=await db.prepare('SELECT host_id FROM games WHERE id=?').bind(gameId).first();
  if(!existing)return fail('Battle not found',404);
  if(existing.host_id!==user.id)return fail('Only the battle host can delete this battle',403);
  await db.batch([
   db.prepare('DELETE FROM combat_rolls WHERE game_id=?').bind(gameId),
   db.prepare('DELETE FROM combat_choices WHERE game_id=?').bind(gameId),
   db.prepare('DELETE FROM combat_terrain WHERE game_id=?').bind(gameId),
   db.prepare('DELETE FROM events WHERE game_id=?').bind(gameId),
   db.prepare('DELETE FROM orders WHERE game_id=?').bind(gameId),
   db.prepare('DELETE FROM ships WHERE game_id=?').bind(gameId),
   db.prepare('DELETE FROM invitations WHERE game_id=?').bind(gameId),
   db.prepare('DELETE FROM memberships WHERE game_id=?').bind(gameId),
   db.prepare('DELETE FROM games WHERE id=? AND host_id=?').bind(gameId,user.id),
   db.prepare("DELETE FROM users WHERE (id=? OR substr(id,1,length(?)+1)=?||':') AND password_hash='disabled:passive'").bind('passive:'+gameId,'passive:'+gameId,'passive:'+gameId),
  ]);
  return json({deleted:true});
 }
 return null;
}
// Game-scoped lobby operations are reached only after membership and automated dispatch.
export async function gameLobbyRoute({req,db,gameId,game,members,route,user}){
 if(route==='ai-player'&&req.method==='POST'){
  if(game.host_id!==user.id)return fail('Host only',403);
  if(game.status!=='setup'||game.mode!=='multiplayer'||game.private_fleets===1||game.shipyard_test)return fail('AI players currently require a public battle in setup',409);
  const b=await readBody(req),behaviour=b.opponentBehaviour??'basic';
  if(!isOpponentBehaviour(behaviour))return fail('Invalid opponent behaviour');
  if(b.expectedRevision!==game.revision)return fail('Battle changed; refresh and try again',409);
  if(members.length>=MAX_BATTLE_PARTICIPANTS)return fail('No available participant slot',409);
  if(b.name!==undefined&&(typeof b.name!=='string'||b.name.trim().length<1||b.name.trim().length>60))return fail('AI name must be 1–60 characters');
  const bot=aiParticipantId(gameId,behaviour,uuid()),name=b.name?.trim()||OPPONENT_BEHAVIOURS[behaviour];
  // Keep the existing non-authenticatable per-battle identity and persistence
  // contract. Conditional writes serialize admission against invitation redemption.
  const eligible="EXISTS(SELECT 1 FROM games WHERE id=? AND revision=? AND status='setup' AND mode='multiplayer' AND private_fleets=0) AND (SELECT COUNT(*) FROM memberships WHERE game_id=?)<4";
  let result;try{result=await db.batch([
   db.prepare('INSERT INTO users(id,display_name,password_hash) SELECT ?,?,? WHERE '+eligible).bind(bot,aiParticipantName(name,bot),'disabled:passive',gameId,game.revision,gameId),
   db.prepare("INSERT INTO memberships(game_id,user_id,role) SELECT ?,?,'passive' WHERE "+eligible+' AND EXISTS(SELECT 1 FROM users WHERE id=?)').bind(gameId,bot,gameId,game.revision,gameId,bot),
   db.prepare("UPDATE games SET opponent_behaviour=CASE WHEN (SELECT COUNT(*) FROM memberships WHERE game_id=games.id AND role='passive')=1 THEN ? ELSE opponent_behaviour END,revision=revision+1 WHERE id=? AND revision=? AND status='setup' AND EXISTS(SELECT 1 FROM memberships WHERE game_id=? AND user_id=? AND role='passive')").bind(behaviour,gameId,game.revision,gameId,bot),
  ]);}catch(e){if(/unique|constraint|revision conflict/i.test(String(e)))return fail('Battle changed; refresh and try again',409);throw e;}
  if(result.some(x=>x.meta.changes!==1))return fail('Battle changed; refresh and try again',409);
  return json({added:true,userId:bot,opponentBehaviour:behaviour},201);
 }

 if(route==='setup'&&req.method==='POST'){
  if(game.host_id!==user.id)return fail('Only the battle host can change these settings',403);
  if(game.status!=='setup')return fail('Battle setup is locked after the battle starts',409);
  const b=await readBody(req),mapPreset=b.mapPreset??game.map_preset,modelId=b.modelId??game.model_id;
  if(b.expectedRevision!==game.revision)return fail('Battle changed; refresh and try again',409);
  if(!isMapPreset(mapPreset)||!isVorchanModelId(modelId))return fail('Invalid battlefield setup choice');
  const explicitType=Object.hasOwn(b,'battlefieldType'),resizeStorm=!explicitType&&mapPreset!==game.map_preset&&game.terrain_hazards?.some(h=>isGeneratedTerrain(h)||h.type==='planet');
  if(explicitType||resizeStorm){
   const type=explicitType?b.battlefieldType:battlefieldType(game),blackHoleStrength=b.blackHoleStrength??blackHoleField(game.terrain_hazards)?.strength??1;
   let settings;try{
    const hazards=explicitType&&Object.hasOwn(b,'terrainHazards')?b.terrainHazards:(game.terrain_hazards??[]).filter(h=>!isGeneratedTerrain(h));
    const context={mapPreset,mode:game.mode,privateFleets:game.private_fleets===1,owners:members.map(m=>m.user_id)};
    if(type==='hyperspace'){
     settings=hyperspaceBattlefieldSettings(hazards,context);
    }else{
     settings=battlefieldSettings(type,mapPreset,hazards,{blackHoleStrength});
     validateScenarioHazards(settings.terrainHazards,{...context,environment:isBlackHoleMap(type)?type:settings.mapEnvironment,terrainType:settings.terrainType});
    }
   }catch(e){return fail(e.message);}
   const board=storedBoard(mapPreset);
   const updated=await db.prepare("UPDATE games SET map_preset=?,map_shape=?,custom_map_preset=?,model_id=?,map_environment=?,map_artwork=?,terrain_type=?,terrain_hazards_json=?,revision=revision+1 WHERE id=? AND revision=? AND status='setup'").bind(board.size,board.shape,board.customPreset??null,modelId,settings.mapEnvironment,storedMapArtwork(explicitType?type:(game.map_artwork??game.map_environment??settings.mapEnvironment)),settings.terrainType,JSON.stringify(settings.terrainHazards),gameId,game.revision).run();
   if(updated.meta.changes!==1)return fail('Battle changed; refresh and try again',409);
   return json({updated:true,mapPreset,modelId,...settings});
  }
  const terrainType=b.terrainType??game.terrain_type??'clear-space';if(!['clear-space','hyperspace','nebula'].includes(terrainType))return fail('Invalid terrain type');
  let hazards;try{hazards=validateScenarioHazards(b.terrainHazards??game.terrain_hazards??[],{mapPreset,environment:game.map_environment??'normal-space',terrainType,mode:game.mode,privateFleets:game.private_fleets===1}).hazards;}catch(e){return fail(e.message);}
  const board=storedBoard(mapPreset);
  const updated=await db.prepare("UPDATE games SET map_preset=?,map_shape=?,custom_map_preset=?,model_id=?,terrain_type=?,terrain_hazards_json=?,revision=revision+1 WHERE id=? AND revision=? AND status='setup'").bind(board.size,board.shape,board.customPreset??null,modelId,terrainType,JSON.stringify(hazards),gameId,game.revision).run();
  if(updated.meta.changes!==1)return fail('Battle changed; refresh and try again',409);
  return json({updated:true,mapPreset,modelId,terrainType,terrainHazards:hazards});
 }
 if(route==='invite'&&req.method==='POST'){if(game.mode==='solo-test')return fail('Solo tests do not need invitations',409);if(game.status!=='setup')return fail('Invitations are closed after battle start',409);if(user.id!==game.host_id)return fail('Host only',403);if(members.length>=MAX_BATTLE_PARTICIPANTS||members.filter(m=>m.role!=='passive').length>=MAX_HUMAN_PARTICIPANTS)return fail('No available human player slot',409);const token=hex(bytes(24));await db.prepare("INSERT INTO invitations(token_hash,game_id,created_by,expires_at) VALUES(?,?,?,datetime('now','+7 days'))").bind(await sha(token),gameId,user.id).run();return json({token,expiresInDays:7});}
 return null;
}
