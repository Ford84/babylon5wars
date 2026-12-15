import test from 'node:test';
import assert from 'node:assert/strict';
import {HYPERSPACE_VISUAL_DEFAULTS as defaults,validateHyperspaceVisualSettings,readHyperspaceVisualSettings} from '../shared/hyperspace-visual-settings.mjs';
import {hyperspaceVisualRoute,mayEditHyperspace} from '../worker/hyperspace-visual-settings.mjs';
const admin={id:'editor'},user={id:'ordinary'},env={HYPERSPACE_EDITOR_USER_IDS:'editor, second'};
function database(){
 let row={settings_json:JSON.stringify(defaults),revision:0},writes=0;
 return {get writes(){return writes;},prepare(sql){
  if(sql.startsWith('SELECT'))return {first:async()=>({...row})};
  assert.match(sql,/WHERE id=1 AND revision=\?/);
  return {bind:(settings,revision)=>({run:async()=>{if(revision!==row.revision)return {meta:{changes:0}};row={settings_json:settings,revision:row.revision+1};writes++;return {meta:{changes:1}};}})};
 }};
}
const call=(db,path,method='GET',user=null,body,config=env)=>hyperspaceVisualRoute({req:new Request('https://game.example'+path,{method,...(body?{body:JSON.stringify(body)}:{})}),db,path,env:config,user});
test('all settings are bounded finite numbers and defaults preserve current visuals',()=>{
 assert.deepEqual(validateHyperspaceVisualSettings(defaults),defaults);
 for(const bad of [null,[],{}, {...defaults,speed:-1},{...defaults,red:Infinity},{...defaults,intensity:'0.85'},{...defaults,shader:'untrusted'}]){assert.throws(()=>validateHyperspaceVisualSettings(bad));assert.deepEqual(readHyperspaceVisualSettings(bad),defaults);}
});
test('only authenticated configured account IDs may publish; no setting or privilege leaked',async()=>{
 const db=database(),path='/api/hyperspace-visuals/editor',body={settings:{...defaults,intensity:1},expectedRevision:0};
 assert.equal(mayEditHyperspace({},admin),false);assert.equal(mayEditHyperspace(env,user),false);assert.equal(mayEditHyperspace(env,admin),true);
 assert.equal((await call(db,path,'PUT',null,body)).status,401);
 assert.equal((await call(db,path,'PUT',user,body)).status,403);
 assert.equal((await call(db,path,'PUT',admin,body,{})).status,403);
 assert.equal((await call(db,path,'PUT',admin,{...body,settings:{...defaults,speed:99}})).status,400);
 assert.equal(db.writes,0);
 const response=await call(db,'/api/hyperspace-visuals');assert.equal(response.headers.get('cache-control'),'no-store');assert.deepEqual(await response.json(),{settings:defaults,revision:0});
 assert.equal((await call(db,path,'GET',user)).status,200);assert.equal((await (await call(db,path,'GET',user)).json()).canEdit,false);
});
test('publishing persists a revision atomically and all subsequent public reads use it',async()=>{
 const db=database(),path='/api/hyperspace-visuals/editor',body={settings:{...defaults,intensity:1,speed:0},expectedRevision:0};
 assert.equal((await call(db,path,'PUT',admin,body)).status,200);
 assert.equal((await call(db,path,'PUT',admin,body)).status,409);assert.equal(db.writes,1);
 assert.deepEqual(await (await call(db,'/api/hyperspace-visuals')).json(),{settings:body.settings,revision:1});
});
