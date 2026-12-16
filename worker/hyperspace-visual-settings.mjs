import {json,fail,readBody} from './http.mjs';
import {readHyperspaceVisualSettings,validateHyperspaceVisualSettings} from '../shared/hyperspace-visual-settings.mjs';
export function mayEditHyperspace(env,user){
 return !!user?.id&&String(env.HYPERSPACE_EDITOR_USER_IDS??'').split(',').map(s=>s.trim()).filter(Boolean).includes(user.id);
}
async function published(db){
 const row=await db.prepare('SELECT settings_json,revision FROM hyperspace_visual_settings WHERE id=1').first();
 if(!row)throw Error('Hyperspace settings migration missing');
 let value;try{value=JSON.parse(row.settings_json);}catch{}
 return {settings:readHyperspaceVisualSettings(value),revision:row.revision};
}
export async function hyperspaceVisualRoute({req,path,db,env,user}){
 if(path==='/api/hyperspace-visuals'&&req.method==='GET')return json(await published(db));
 if(path!=='/api/hyperspace-visuals/editor')return null;
 if(!user)return fail('Sign in required',401);
 if(req.method==='GET')return json({...await published(db),canEdit:mayEditHyperspace(env,user),userId:user.id});
 if(req.method!=='PUT')return fail('Method not allowed',405);
 if(!mayEditHyperspace(env,user))return fail('Not authorised to publish hyperspace settings',403);
 let body,settings;
 try{body=await readBody(req);settings=validateHyperspaceVisualSettings(body.settings);if(!Number.isSafeInteger(body.expectedRevision)||body.expectedRevision<0)throw RangeError('Invalid settings revision');}catch(e){return fail(e.message||'Invalid settings');}
 const result=await db.prepare('UPDATE hyperspace_visual_settings SET settings_json=?,revision=revision+1 WHERE id=1 AND revision=?').bind(JSON.stringify(settings),body.expectedRevision).run();
 if(result.meta.changes!==1)return fail('Settings changed in another editor. Reload before publishing.',409);
 return json({settings,revision:body.expectedRevision+1,canEdit:true,userId:user.id});
}
