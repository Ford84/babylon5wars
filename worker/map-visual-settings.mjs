import {json,fail,readBody} from './http.mjs';
import {mayEditHyperspace} from './hyperspace-visual-settings.mjs';
import {MAP_VISUAL_KINDS,readMapVisualSettings,validateMapVisualSettings} from '../shared/map-visual-settings.mjs';
export function isPublicMapVisualRead(req,path){return req.method==='GET'&&/^\/api\/map-visuals\/[^/]+$/.test(path);}
async function published(db,kind){
 const row=await db.prepare('SELECT settings_json,revision FROM map_visual_settings WHERE kind=?').bind(kind).first();
 if(!row)throw Error('Map settings migration missing');
 let value;try{value=JSON.parse(row.settings_json);}catch{}
 return {settings:readMapVisualSettings(kind,value),revision:row.revision};
}
export async function mapVisualRoute({req,path,db,env,user}){
 const match=/^\/api\/map-visuals\/([^/]+)(\/editor)?$/.exec(path);
 if(!match)return null;
 const [,kind,editor]=match;
 if(kind==='hyperspace'||!MAP_VISUAL_KINDS.includes(kind))return fail('Unknown map environment',404);
 if(!editor)return req.method==='GET'?json(await published(db,kind)):fail('Method not allowed',405);
 if(!user)return fail('Sign in required',401);
 if(req.method==='GET')return json({...await published(db,kind),canEdit:mayEditHyperspace(env,user),userId:user.id});
 if(req.method!=='PUT')return fail('Method not allowed',405);
 if(!mayEditHyperspace(env,user))return fail('Not authorised to publish map settings',403);
 let body,settings;
 try{body=await readBody(req);settings=validateMapVisualSettings(kind,body.settings);if(!Number.isSafeInteger(body.expectedRevision)||body.expectedRevision<0)throw RangeError('Invalid settings revision');}catch(e){return fail(e.message||'Invalid settings');}
 const result=await db.prepare('UPDATE map_visual_settings SET settings_json=?,revision=revision+1 WHERE kind=? AND revision=?').bind(JSON.stringify(settings),kind,body.expectedRevision).run();
 if(result.meta.changes!==1)return fail('Settings changed in another editor. Reload before publishing.',409);
 return json({settings,revision:body.expectedRevision+1,canEdit:true,userId:user.id});
}
