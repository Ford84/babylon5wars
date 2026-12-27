import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {FIGHTER_MODELS,SHOWCASE_MODELS,fighterModel,tacticalFighterModel,modelYawCorrection} from '../shared/ship-assets.mjs';
const ids=["narn-gorith-v2-2e-sf","raider-delta-v-v2-2e-rpp","raider-double-v-v1-2e-rpp","drazi-star-snake-v2-2e-sf","gaim-koist-v2-2e-sf"];
test('TFS6B: five fighters share tactical and showcase assets and size',()=>{
 for(const id of ids){
  const m=fighterModel(id);
  assert.equal(tacticalFighterModel({flightType:id}),m);
  assert.equal(m.format,'glb-gzip');
  assert.ok(existsSync('public'+m.url));
  assert.equal(SHOWCASE_MODELS.filter(v=>v.id===m.id).length,1,id);
  assert.deepEqual(m.mapRotation,[-Math.PI/2,0,0]);
  assert.deepEqual(m.previewRotation,m.mapRotation);
  assert.equal(modelYawCorrection(m),0);
  assert.equal(m.mapSize,1.75);
  assert.equal(m.previewSize,3.5);
  assert.equal(m.formation.length,6);
  assert.ok(FIGHTER_MODELS[id]);
  const glb=gunzipSync(readFileSync('public'+m.url));
  assert.equal(glb.toString('ascii',0,4),'glTF');
  assert.equal(glb.readUInt32LE(4),2);
  assert.equal(glb.readUInt32LE(8),glb.length);
  const doc=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
  assert.ok(doc.images.length && doc.materials.some(x=>x.pbrMetallicRoughness?.baseColorTexture));
 }
});
test('TFS6B: Double-V preserves two instances of the Delta-V geometry',()=>{
 const binary=id=>{const b=gunzipSync(readFileSync('public'+fighterModel(id).url));return [JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12))),b.subarray(28+b.readUInt32LE(12))];};
 const [delta,db]=binary(ids[1]),[double,bb]=binary(ids[2]);
 assert.equal(createHash('sha256').update(db).digest('hex'),createHash('sha256').update(bb).digest('hex'));
 assert.equal(delta.meshes.length,1);
 assert.equal(double.nodes.filter(n=>n.mesh===0).length,2);
});
