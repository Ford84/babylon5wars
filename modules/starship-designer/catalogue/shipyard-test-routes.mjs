import {json,fail,readBody} from '../../../worker/http.mjs';
import {uuid} from '../../../worker/auth.mjs';
import {storedBoard} from '../../../worker/game-access.mjs';
import {compileTestHull} from './shipyard-test-hull.mjs';
import {withBattleHulls} from '../../../worker/battle-hull-scope.mjs';
import {getBuiltinShip} from '../../../shared/ship-catalog.mjs';
import {defaultFleetPosition,validateFleet,fighterPurchase} from '../../../shared/fleet-setup.mjs';
import {newVorchanTrialState} from '../../../shared/vorchan-trial-library.mjs';
export async function shipyardTestRoute({req,db,path,user}){
 const match=path.match(/^\/api\/shipyard\/([0-9a-f-]{36})\/revisions\/(\d+)\/(approval|solo-test|balance-input)$/);
 if(!match)return null;
 const [,id,r,action]=match,revision=Number(r),owner=user.id;
 const row=await db.prepare('SELECT snapshot_json FROM shipyard_revisions WHERE owner_id=? AND design_id=? AND revision=?').bind(owner,id,revision).first();
 if(!row)return fail('Design revision not found',404);
 const prior=await db.prepare('SELECT hull_json,approved_cp,review_note FROM shipyard_test_approvals WHERE owner_id=? AND design_id=? AND revision=?').bind(owner,id,revision).first();
 if(req.method==='GET'&&action==='balance-input'){
  if(!prior)return fail('Approve this exact revision for experimental testing first',409);
  const hull=JSON.parse(prior.hull_json),reference=getBuiltinShip(hull.experimentalTest.referenceId);
  if(!reference?.selectable||!reference.automaticCombatReady||reference.dataRevision!==hull.experimentalTest.referenceRevision)return fail('Reference revision changed; review a new design revision before comparing',409);
  return json({hull,referenceId:reference.id,referenceRevision:reference.dataRevision});
 }
 if(action==='balance-input')return fail('Unsupported balance input operation',405);
 if(req.method==='GET'&&action==='approval')return json(prior?{approvedForSoloTest:true,combatPoints:prior.approved_cp,reviewNote:prior.review_note,details:JSON.parse(prior.hull_json).experimentalTest}: {approvedForSoloTest:false});
 if(req.method!=='POST')return fail('Unsupported experimental operation',405);
 let b;try{b=await readBody(req);}catch{return fail('Invalid request');}
 if(action==='approval'){
  if(prior)return fail('Revision already approved; save another revision to change approval',409);
  let hull;try{hull=compileTestHull(JSON.parse(row.snapshot_json),{designId:id,revision,combatPoints:b.combatPoints,reviewNote:b.reviewNote,confirmed:b.confirmed});}catch(e){return fail(e.message);}
  const result=await db.prepare('INSERT OR IGNORE INTO shipyard_test_approvals(owner_id,design_id,revision,hull_json,review_note,approved_cp) VALUES(?,?,?,?,?,?)').bind(owner,id,revision,JSON.stringify(hull),hull.experimentalTest.reviewNote,hull.combatPoints).run();
  if(result.meta.changes!==1)return fail('Revision already approved',409);
  return json({approvedForSoloTest:true,combatPoints:hull.combatPoints,reviewNote:hull.experimentalTest.reviewNote,details:hull.experimentalTest},201);
 }
 if(!prior)return fail('Approve this exact revision for experimental testing first',409);
 if(b.confirmed!==true)return fail('Confirm creation of an experimental solo test');
 const hull=JSON.parse(prior.hull_json),opponent=getBuiltinShip(hull.experimentalTest.referenceId);
 if(!opponent?.selectable||!opponent.automaticCombatReady||opponent.fixedFighterComplement)return fail('Reference opponent unavailable',409);
 const gameId=uuid(),passive='passive:'+gameId,mapPreset='standard-rect',board=storedBoard(mapPreset);
 const members=[{user_id:owner,role:'host'},{user_id:passive,role:'passive'}],fleet=members.map((m,i)=>({ownerId:m.user_id,catalogId:i?opponent.id:hull.id,...defaultFleetPosition(i,0,mapPreset,'free'),fighterFlights:i?{}:hull.experimentalTest.fighterFlights??{}}));
 try{withBattleHulls([hull],()=>validateFleet(fleet,members,mapPreset,'free'));}catch(e){return fail(e.message);}
 const statements=[
  db.prepare("INSERT INTO games(id,title,host_id,status,map_preset,map_shape,model_id,mode,shipyard_test) VALUES(?,?,?,'setup',?,?,'attack-cruiser-rc2','solo-test',1)").bind(gameId,('Experimental: '+hull.name).slice(0,100),owner,board.size,board.shape),
  db.prepare('INSERT INTO users(id,display_name,password_hash) VALUES(?,?,?)').bind(passive,'Passive Opponent ('+gameId+')','disabled:passive'),
  ...members.map(m=>db.prepare('INSERT INTO memberships(game_id,user_id,role) VALUES(?,?,?)').bind(gameId,m.user_id,m.role)),
  db.prepare('INSERT INTO shipyard_battle_hulls(game_id,hull_json) VALUES(?,?)').bind(gameId,prior.hull_json),
  ...fleet.map((f,i)=>{const shipId=uuid(),h=i?opponent:hull,t={...newVorchanTrialState(shipId,f.ownerId,f.q,f.r,f.facing),libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:f.fighterFlights,fighterComplement:fighterPurchase(h,f.fighterFlights).flights};return db.prepare('INSERT INTO ships(id,game_id,owner_id,label,q,r,facing,speed,public_state_json,private_state_json) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(shipId,gameId,f.ownerId,h.name,f.q,f.r,f.facing,0,JSON.stringify({libraryId:h.id,trial:true,combatPoints:h.combatPoints+fighterPurchase(h,f.fighterFlights).points,fighterFlights:f.fighterFlights}),JSON.stringify({trial:t}));})
 ];
 await db.batch(statements);return json({gameId,revision,experimental:true},201);
}
