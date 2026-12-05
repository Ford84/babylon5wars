import {json,fail} from './http.mjs';
import {member,memberships,gameBoard} from './game-access.mjs';
import {deleteGameRoute,gameLobbyRoute} from './lobby-routes.mjs';
import {automatedGame} from './automated-game.mjs';
import {phaseById} from '../shared/phases.mjs';
import {stagingRoute} from './staging-routes.mjs';
import {stagingSnapshot,gameViewRoute} from './game-view-routes.mjs';
export async function gameRoute({req,env,db,url,path,user}){
 const match=path.match(/^\/api\/games\/([^/]+)(?:\/([a-z-]+))?$/);if(!match)return fail('Not found',404);
 const [,gameId,route]=match;
 const deletion=await deleteGameRoute({req,db,gameId,route,user});if(deletion)return deletion;
 if(!await member(db,gameId,user.id))return fail('Not a game member',403);
 const game=gameBoard(await db.prepare('SELECT * FROM games WHERE id=?').bind(gameId).first());if(!game)return fail('Not found',404);
 // Membership and authentication are checked above; never cache a private view across users.
 // Only active/finished battles have revision-locked command state; setup membership may change independently.
 if(req.method==='GET'&&!route&&['active','finished'].includes(game.status)&&url.searchParams.get('knownRevision')===String(game.revision))return json({unchanged:true,revision:game.revision});
 const members=await memberships(db,gameId),phase=phaseById(game.phase_id);
 const automatic=await automatedGame({req,db,game,members,user,route});if(automatic)return automatic;
 const context={req,env,db,url,gameId,game,members,user,phase,route};
 // Preserve the existing automated dispatcher precedence for retired routes and active games.
 const lobby=await gameLobbyRoute(context);if(lobby)return lobby;
 const snapshot=await stagingSnapshot(context);if(snapshot)return snapshot;
 const staging=await stagingRoute(context);if(staging)return staging;
 const view=await gameViewRoute(context);if(view)return view;
 return fail('Not found',404);
}
