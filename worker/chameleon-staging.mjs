import {CSS_PRIVATE_START_ENABLED} from './chameleon-release-policy.mjs';
import {json,fail,readBody} from './http.mjs';
import {savePrivateFleet} from './private-fleet.mjs';
import {privateFleetOwnerView} from '../shared/private-fleet.mjs';
import {getBuiltinShip,BUILTIN_SHIP_CATALOG} from '../shared/ship-catalog.mjs';
import {cssStagedRow,cssOwnerProgramming,cssStagingShips,programCSSStagedShip} from '../shared/chameleon-programming.mjs';
// Called only after game membership has been checked. No client-controlled
// release flag, host override, or alternative way to create a CSS fleet.
export async function cssStagingRoute({req,db,gameId,game,members,user,route,phase}){
 if(!members.some(m=>m.user_id===user.id))return fail('Not a game member',403);
 if(game.private_fleets!==1||game.status!=='setup')return ['css-programming','private-fleet'].includes(route)?fail('Private fleet orders are unavailable',409):null;
 if(req.method==='POST'&&route==='private-fleet')return savePrivateFleet({req,db,gameId,game,members,user});
 const rows=(await db.prepare('SELECT * FROM ships WHERE game_id=?').bind(gameId).all()).results;
 const hasCSS=rows.some(r=>cssStagedRow(r,getBuiltinShip));
 const programming=()=>cssOwnerProgramming(rows,user.id,getBuiltinShip,BUILTIN_SHIP_CATALOG);
 if(req.method==='GET'&&route==='events')return json([]);
 if(req.method==='GET'&&(!route||route==='css-programming')){
  const own=programming();
  if(route)return json({programming:own,revision:game.revision});
  // Hide even opposing ship count and deployment until the battle starts.
  const ships=cssStagingShips(rows.filter(r=>r.owner_id===user.id),user.id).map(u=>({...u,public_state:privateFleetOwnerView(u.private_state.trial)}));
  return json({game,phase,members,ships,cssProgramming:own,privateFleetSetup:true,readiness:members.map(m=>({id:m.user_id,submitted:rows.some(r=>r.owner_id===m.user_id),required:true})),needsAction:false});
 }
 // Invitations and battlefield settings remain usable before the first save.
 if(route==='invite'&&req.method==='POST'&&members.length<2)return null;
 if(route==='setup'&&req.method==='POST'&&!rows.length)return null;
 // Normal reviewed hulls may start after both rosters are submitted. CSS stays
 // gated until the full interactive battle and specialist mechanics are ready.
 if(route==='start'&&req.method==='POST'){
  if(hasCSS&&!CSS_PRIVATE_START_ENABLED)return fail('One or more battle capabilities are not released',409);
  if(members.length!==2||members.some(m=>!rows.some(r=>r.owner_id===m.user_id)))return fail('Both players must save their fleets',409);
  return null;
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
