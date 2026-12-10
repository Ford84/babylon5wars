import {json,fail} from './http.mjs';
import {buildCSSPrivatePreview,cssPublicEvents} from '../shared/chameleon-privacy.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';
import {cssResearchInteractive,executeCSSResearchCommand} from '../shared/chameleon-interactive-research.mjs';
import {cssResearchPersistenceStatements} from './chameleon-persistence.mjs';
import {privateMultiplayerView} from '../shared/private-multiplayer-view.mjs';
// Authenticated, read-only inspection of a restricted CSS research snapshot.
// Live commands and all raw legacy reads remain disabled.
export async function cssBattleInspection({req,db,game,members,user,route,state}){
 if(!members.some(m=>m.user_id===user.id))return fail('Not a game member',403);
 if(req.method!=='GET'){
  if(req.method!=='POST'||route!=='battle-command'||!cssResearchInteractive(state))return fail('Restricted CSS battle is read-only',409);
  // The research marker is only in server-owned state. The route has no way
  // to enable it, change the scenario, submit dice or overwrite a snapshot.
  let b,next;try{
   const raw=await req.text();if(raw.length>30000)return fail('Command too large',400);
   b=JSON.parse(raw);if(b.expectedRevision!==game.revision)return fail('Battle changed; refresh before trying again',409);
   if(Object.keys(b).some(k=>!['expectedRevision','command'].includes(k)))return fail('Invalid command',400);
   next=executeCSSResearchCommand(state,user.id,b.command);
  }catch{return fail('Action unavailable in the restricted battle',400);}
  const revision=game.revision+1;
  try{await db.batch(cssResearchPersistenceStatements(db,{gameId:game.id,state:next,revision,stored:{revision:game.revision},events:next.journal,actorId:user.id}));}
  catch(e){if(/revision conflict|constraint|unique/i.test(String(e)))return fail('Battle changed; refresh before trying again',409);throw e;}
  // Never return the raw command journal or checkpoint.
  return json({ok:true,revision,phase:next.phase,turn:next.turn,status:next.status});
 }
 if(!route||route==='export'){
  const interactive=cssResearchInteractive(state);
  const view=interactive?privateMultiplayerView(state,user.id):buildCSSPrivatePreview(state,user.id,{lookup:hullProfile,condition:effectiveCondition,requiredActors:()=>[]});
  // Export uses exactly the same viewer projection as the screen, not the
  // authoritative save or the host's raw roster.
  return json({...view,game:{id:game.id,title:game.title,status:state.status,turn:state.turn,phase_id:state.phase,revision:game.revision,map_preset:state.mapPreset,map_environment:state.mapEnvironment,mode:game.mode},members:members.map(m=>({user_id:m.user_id,display_name:m.display_name,role:m.role})),...(!interactive?{cssPreview:true,automated:false}:{automated:true})});
 }
 if(route==='events'){
  const before=new URL(req.url).searchParams.get('before');
  if(before!==null&&(!before||before.length>200))return fail('Invalid event cursor');
  const sql='SELECT id,turn,phase_id,actor_id,event_type,public_json,created_at FROM events WHERE game_id=?';
  const q=before===null?db.prepare(sql+' ORDER BY rowid DESC LIMIT 100').bind(game.id):db.prepare(sql+' AND rowid < (SELECT rowid FROM events WHERE game_id=? AND id=?) ORDER BY rowid DESC LIMIT 100').bind(game.id,game.id,before);
  const rows=(await q.all()).results;
  // Re-project stored events, including historical raw events, fail closed on
  // any event outside the small reviewed vocabulary. No raw JSON is returned.
  return json(rows.flatMap(e=>cssPublicEvents([JSON.parse(e.public_json)]).map(p=>({id:e.id,turn:e.turn,phase_id:e.phase_id,actor_id:p.playerId??null,event_type:p.type,created_at:e.created_at,public:p}))));
 }
 // Custom images can disclose a true identity independently of the SCS. Use
 // only the static asset catalogue selected by the projected libraryId.
 return fail('Unavailable in restricted CSS inspection',409);
}
