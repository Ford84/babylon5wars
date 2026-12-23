import {shipDisplayName} from '../shared/ship-races.mjs';
import {validateDimensionalFleetChoice} from './dimensional-game.mjs';
import {CSS_PRIVATE_START_ENABLED} from './chameleon-release-policy.mjs';
import {json,fail,readBody} from './http.mjs';
import {uuid} from './auth.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {configuredCarrierHull} from '../shared/hangar-bays.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {validatePrivateFleet,privateFleetPurchases} from '../shared/private-fleet.mjs';
export async function savePrivateFleet({req,db,game,gameId,members,user}){
 if(game.private_fleets!==1||game.status!=='setup'||members.length!==2||!members.some(m=>m.user_id===user.id))return fail('Private fleet setup is unavailable',409);
 let b,fleet;
 try{
  b=await readBody(req);
  if(b.expectedRevision!==game.revision)return fail('Battle changed; reload',409);
  if(Object.keys(b).some(k=>!['entries','expectedRevision','dimensionalMode','reserveIndices'].includes(k)))return fail('Invalid fleet order');
  fleet=validatePrivateFleet(b.entries,members,user.id,game.map_preset,game.deployment_mode||'free',{allowCSS:CSS_PRIVATE_START_ENABLED,battleYear:game.battle_year??null});
  validateDimensionalFleetChoice(game,fleet,b.dimensionalMode,b.reserveIndices??[]);
 }catch(e){return fail(e instanceof RangeError?e.message:'Invalid fleet order');}
 const revision=game.revision+1,ids=fleet.map(()=>uuid());
 try{
  const result=await db.batch([
   db.prepare('INSERT INTO fleet_setup_guards(game_id,expected_revision) VALUES(?,?)').bind(gameId,game.revision),
   db.prepare("UPDATE games SET revision=revision+1 WHERE id=? AND revision=? AND status='setup' AND private_fleets=1").bind(gameId,game.revision),
   db.prepare("DELETE FROM ships WHERE game_id=? AND owner_id=? AND EXISTS(SELECT 1 FROM games WHERE id=? AND revision=? AND status='setup' AND private_fleets=1)").bind(gameId,user.id,gameId,revision),
   ...fleet.map((x,i)=>{
    const hull=getBuiltinShip(x.catalogId),t={...newVorchanTrialState(ids[i],user.id,x.q,x.r,x.facing),libraryId:hull.id,shipDataRevision:hull.dataRevision,...privateFleetPurchases(x),fighterComplement:fighterPurchase(configuredCarrierHull(hull,x.hangarConversions),x.fighterFlights,x.fighterAmmo??{},{historicalFighterYear:x.historicalFighterYear}).flights};
    if(b.dimensionalMode){t.dimensionalAgreement=b.dimensionalMode;t.dimensionalReserve=(b.reserveIndices??[]).includes(i);}
    return db.prepare("INSERT INTO ships(id,game_id,owner_id,label,q,r,facing,speed,public_state_json,private_state_json) SELECT ?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM games WHERE id=? AND revision=? AND status='setup' AND private_fleets=1)").bind(ids[i],gameId,user.id,x.vesselName||shipDisplayName(hull.name)+' '+(i+1),x.q,x.r,x.facing,x.speed,'{}',JSON.stringify({trial:t}),gameId,revision);
   }),
   db.prepare('DELETE FROM fleet_setup_guards WHERE game_id=?').bind(gameId)
  ]);
  if(result[1].meta.changes!==1||result.slice(3,-1).some(x=>x.meta.changes!==1))return fail('Battle changed; reload',409);
 }catch(e){if(/revision conflict|unique/i.test(String(e)))return fail('Battle changed; reload',409);throw e;}
 // No roster, points, purchases, or even opposing fleet count is published.
 return json({saved:true,revision},201);
}
