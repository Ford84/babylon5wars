import {json,fail,originOk} from './http.mjs';
import {currentUser} from './auth.mjs';
import {publicAccountRoute,accountRoute} from './account-routes.mjs';
import {optionalModuleRoute} from './optional-modules.mjs';
import {moduleFeatures} from '../shared/module-features.mjs';
import {lobbyRoute} from './lobby-routes.mjs';
import {referenceRoute} from './reference-routes.mjs';
import {gameRoute} from './game-routes.mjs';
import {PLAY_PHASES} from '../shared/automated-battle.mjs';
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
export default {async fetch(req,env){try{
 const url=new URL(req.url),db=env.DB,path=url.pathname;
 if(!path.startsWith('/api/'))return env.ASSETS.fetch(req);
 if(req.method!=='GET'&&!originOk(req))return fail('Cross-origin requests are not allowed',403);
 if(path==='/api/health')return json({ok:true,phaseCount:PLAY_PHASES.length});
 const publicAccount=await publicAccountRoute({req,db,path});if(publicAccount)return publicAccount;
 if(path==='/api/features'&&req.method==='GET')return json(moduleFeatures(env));
 if(path==='/api/phases')return json(PLAY_PHASES);
 if(path==='/api/ships/catalog'&&req.method==='GET')return json(listBuiltinShips());
 if(path.startsWith('/api/ships/catalog/')&&req.method==='GET'){const ship=getBuiltinShip(decodeURIComponent(path.slice('/api/ships/catalog/'.length)));return ship?json(ship):fail('Ship not found',404);}
 const user=await currentUser(req,db);if(!user)return fail('Sign in required',401);
 const context={req,env,db,url,path,user};
 const reference=await referenceRoute(context);if(reference)return reference;
 const account=await accountRoute(context);if(account)return account;
 const optional=await optionalModuleRoute(context);if(optional)return optional;
 const lobby=await lobbyRoute(context);if(lobby)return lobby;
 return await gameRoute(context);
 }catch(e){console.error('Worker request failed',e);return fail('Server error',500);}}};
