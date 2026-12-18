import {syncGrandBattleClockForGame} from './grand-campaign-persistence.mjs';
import {grandCampaignEnabled} from '../shared/grand-campaign-state.mjs';
async function refreshGrandClock(env,db,gameId,userId){
 if(!grandCampaignEnabled(env))return;
 try{await syncGrandBattleClockForGame(db,gameId,userId);}
 catch{console.warn('Grand campaign clock reconciliation deferred');}
}
import {withBattleHulls} from './battle-hull-scope.mjs';
import {json,fail} from './http.mjs';
import {member,memberships,gameBoard} from './game-access.mjs';
import {deleteGameRoute,gameLobbyRoute} from './lobby-routes.mjs';
import {automatedGame} from './automated-game.mjs';
import {phaseById} from '../shared/phases.mjs';
import {stagingRoute} from './staging-routes.mjs';
import {cssStagingRoute} from './chameleon-staging.mjs';
import {stagingSnapshot,gameViewRoute} from './game-view-routes.mjs';
export async function gameRoute({req,env,db,url,path,user}){
 const match=path.match(/^\/api\/games\/([^/]+)(?:\/([a-z-]+))?$/);if(!match)return fail('Not found',404);
 const [,gameId,route]=match;
 const deletion=await deleteGameRoute({req,db,gameId,route,user});if(deletion)return deletion;
 if(!await member(db,gameId,user.id))return fail('Not a game member',403);
 const game=gameBoard(await db.prepare('SELECT * FROM games WHERE id=?').bind(gameId).first());if(!game)return fail('Not found',404);
 // Membership and authentication are checked above; never cache a private view across users.
 // Only active/finished battles have revision-locked command state; setup membership may change independently.
 if(req.method==='GET')await refreshGrandClock(env,db,gameId,user.id);
 if(req.method==='GET'&&!route&&['active','finished'].includes(game.status)&&url.searchParams.get('knownRevision')===String(game.revision))return json({unchanged:true,revision:game.revision});
 if(game.shipyard_test){
  if(game.mode!=='solo-test'||game.host_id!==user.id)return fail('Experimental battle is private',403);
  const pin=await db.prepare('SELECT hull_json FROM shipyard_battle_hulls WHERE game_id=?').bind(gameId).first();
  if(!pin)return fail('Experimental hull snapshot missing',409);
  const hull=JSON.parse(pin.hull_json);
  if(req.method!=='GET'&&['fleet-setup','trial-vorchan','setup','invite'].includes(route))return fail('Experimental duel fleet is pinned',409);
  return withBattleHulls([hull],async()=>{
   const response=await dispatch({req,env,db,url,gameId,game,user,route});
   if(req.method==='GET'&&!route&&response.ok){const value=await response.json();return json({...value,customHulls:[hull]});}
   return response;
  });
 }
 const response=await dispatch({req,env,db,url,gameId,game,user,route});
 if(req.method==='POST'&&response.ok)await refreshGrandClock(env,db,gameId,user.id);
 return response;
}
async function dispatch({req,env,db,url,gameId,game,user,route}){
 const members=await memberships(db,gameId),phase=phaseById(game.phase_id);
 const context={req,env,db,url,gameId,game,members,user,phase,route};
 if(game.private_fleets===1||route==='css-programming'||route==='private-fleet'){const css=await cssStagingRoute(context);if(css)return css;}
 const automatic=await automatedGame({req,db,game,members,user,route});if(automatic)return automatic;
 // Preserve the existing automated dispatcher precedence for retired routes and active games.
 const lobby=await gameLobbyRoute(context);if(lobby)return lobby;
 const snapshot=await stagingSnapshot(context);if(snapshot)return snapshot;
 const staging=await stagingRoute(context);if(staging)return staging;
 const view=await gameViewRoute(context);if(view)return view;
 return fail('Not found',404);
}

