import {json,fail,readBody} from './http.mjs';
import {getBuiltinShip,BUILTIN_SHIP_CATALOG} from '../shared/ship-catalog.mjs';
import {cssStagedRow,cssOwnerProgramming,cssStagingShips,programCSSStagedShip} from '../shared/chameleon-programming.mjs';
// Called only after game membership has been checked. No client-controlled
// release flag, host override, or alternative way to create a CSS fleet.
export async function cssStagingRoute({req,db,gameId,game,members,user,route,phase}){
 if(game.status!=='setup')return route==='css-programming'?fail('Disguise programming is locked',409):null;
 const rows=(await db.prepare('SELECT * FROM ships WHERE game_id=?').bind(gameId).all()).results;
 if(!rows.some(r=>cssStagedRow(r,getBuiltinShip)))return route==='css-programming'?fail('No eligible programming order',404):null;
 if(!members.some(m=>m.user_id===user.id))return fail('Not a game member',403);
 const programming=()=>cssOwnerProgramming(rows,user.id,getBuiltinShip,BUILTIN_SHIP_CATALOG);
 // Do not serve old fleet-save events (which can contain true roster/points)
 // or the legacy raw export/image routes for a restricted CSS staging room.
 if(req.method==='GET'&&route==='events')return json([]);
 if(req.method==='GET'&&(!route||route==='css-programming')){
  const own=programming();
  if(route)return json({programming:own,revision:game.revision});
  return json({game,phase,members,ships:cssStagingShips(rows,user.id),cssProgramming:own,readiness:[],needsAction:false});
 }
 if(req.method==='POST'&&route==='css-programming'){
  let b,privateState;
  try{
   b=await readBody(req);
   const row=rows.find(x=>x.id===b?.shipId&&x.owner_id===user.id);
   privateState=programCSSStagedShip({game,row,actorId:user.id,command:b,lookup:getBuiltinShip,catalogue:BUILTIN_SHIP_CATALOG});
  }catch(e){return fail(e instanceof RangeError?e.message:'Invalid programming request');}
  const revision=game.revision+1;
  try{
   const results=await db.batch([
    db.prepare('INSERT INTO fleet_setup_guards(game_id,expected_revision) VALUES(?,?)').bind(gameId,game.revision),
    db.prepare("UPDATE games SET revision=revision+1 WHERE id=? AND revision=? AND status='setup'").bind(gameId,game.revision),
    db.prepare("UPDATE ships SET private_state_json=? WHERE id=? AND game_id=? AND owner_id=? AND EXISTS(SELECT 1 FROM games WHERE id=? AND revision=? AND status='setup')").bind(JSON.stringify(privateState),b.shipId,gameId,user.id,gameId,revision),
    db.prepare('DELETE FROM fleet_setup_guards WHERE game_id=?').bind(gameId)
   ]);
   if(results[1].meta.changes!==1||results[2].meta.changes!==1)return fail('Battle changed; reload',409);
  }catch(e){if(/revision conflict|unique/i.test(String(e)))return fail('Battle changed; reload',409);throw e;}
  // No shared event or public mirror contains the selected identity.
  return json({saved:true,revision});
 }
 return fail('This restricted staging room is not available for live combat or legacy fleet editing',409);
}
