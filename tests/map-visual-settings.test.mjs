import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {MAP_VISUAL_KINDS,defaultMapVisualSettings,validateMapVisualSettings,readMapVisualSettings,mapVisualKind,mapVisualPath} from '../shared/map-visual-settings.mjs';
import {HYPERSPACE_VISUAL_DEFAULTS} from '../shared/hyperspace-visual-settings.mjs';
import {battlefieldSettings} from '../shared/terrain-editor.mjs';
import {mapVisualRoute,isPublicMapVisualRead} from '../worker/map-visual-settings.mjs';
import {hyperspaceVisualRoute} from '../worker/hyperspace-visual-settings.mjs';
const env={HYPERSPACE_EDITOR_USER_IDS:'editor'},admin={id:'editor'};
function database(){
 const sqlite=new DatabaseSync(':memory:');
 for(const file of ['20261215_hyperspace_visual_settings.sql','20261215_map_visual_settings.sql'])sqlite.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
 return {sqlite,prepare(sql){const stmt=sqlite.prepare(sql);const bind=(...args)=>({first:async()=>stmt.get(...args)??null,run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})});return {...bind(),bind};}};
}
const call=(db,kind,method='GET',user=null,body,editor=false)=>{const path='/api'+mapVisualPath(kind,editor),req=new Request('https://game.example'+path,{method,...(body?{body:JSON.stringify(body)}:{})});return (kind==='hyperspace'?hyperspaceVisualRoute:mapVisualRoute)({req,path,db,env,user});};
test('all six visual schemas are bounded, preserve hyperspace and distinguish both black hole maps',()=>{
 assert.equal(MAP_VISUAL_KINDS.length,6);
 assert.deepEqual(defaultMapVisualSettings('hyperspace'),HYPERSPACE_VISUAL_DEFAULTS);
 for(const kind of MAP_VISUAL_KINDS){
  const defaults=defaultMapVisualSettings(kind);assert.deepEqual(validateMapVisualSettings(kind,defaults),defaults);
  for(const bad of [null,{}, {...defaults,intensity:Infinity},{...defaults,intensity:'1'},{...defaults,unknown:1}]){assert.throws(()=>validateMapVisualSettings(kind,bad));assert.deepEqual(readMapVisualSettings(kind,bad),defaults);}
  assert.equal(mapVisualKind(kind,battlefieldSettings(kind,'standard').terrainHazards),kind);
 }
 for(const kind of ['black-hole','black-hole-close'])assert.equal(mapVisualKind('normal-space',battlefieldSettings(kind,'standard').terrainHazards),kind);
 assert.equal(mapVisualPath('hyperspace',true),'/hyperspace-visuals/editor');
});
test('real SQL migrations preserve defaults and isolate all six published map revisions',async()=>{
 const db=database();try{
  for(const kind of MAP_VISUAL_KINDS){const r=await call(db,kind);assert.equal(r.status,200);assert.deepEqual(await r.json(),{settings:defaultMapVisualSettings(kind),revision:0});}
  const body={settings:{...defaultMapVisualSettings('nebula'),speed:2},expectedRevision:0};
  assert.equal((await call(db,'nebula','PUT',null,body,true)).status,401);
  assert.equal((await call(db,'nebula','PUT',{id:'ordinary'},body,true)).status,403);
  assert.equal((await call(db,'nebula','PUT',admin,{...body,settings:{...body.settings,speed:999}},true)).status,400);
  assert.equal((await call(db,'nebula','PUT',admin,body,true)).status,200);
  assert.equal((await call(db,'nebula','PUT',admin,body,true)).status,409);
  assert.deepEqual(await (await call(db,'nebula')).json(),{settings:body.settings,revision:1});
  for(const kind of MAP_VISUAL_KINDS.filter(k=>k!=='nebula'))assert.deepEqual(await (await call(db,kind)).json(),{settings:defaultMapVisualSettings(kind),revision:0});
  for(const kind of ['black-hole','black-hole-close']){const next={...defaultMapVisualSettings(kind),discGlow:kind==='black-hole'?2:.5};assert.equal((await call(db,kind,'PUT',admin,{settings:next,expectedRevision:0},true)).status,200);assert.deepEqual((await (await call(db,kind)).json()).settings,next);}
  const path='/api/map-visuals/unknown',req=new Request('https://game.example'+path);assert.equal(isPublicMapVisualRead(req,path),true);assert.equal((await mapVisualRoute({req,path,db,env})).status,404);
 }finally{db.sqlite.close();}
});
