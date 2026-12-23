import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TIRRITH_MODEL,BACKGROUND_PLANET_MODELS,PLANET_MODELS,PLANETOID_MODELS,EDGE_BODY_MODELS,planetModelChoices} from '../shared/terrain-models.mjs';
test('Tirrith is a stationary scenario-only background model',()=>{
 assert.equal(BACKGROUND_PLANET_MODELS[TIRRITH_MODEL.id],TIRRITH_MODEL);
 assert.equal(TIRRITH_MODEL.stationary,true);
 assert.equal(TIRRITH_MODEL.backgroundOnly,true);
 for(const catalogue of [PLANET_MODELS,PLANETOID_MODELS,EDGE_BODY_MODELS])assert.ok(!Object.hasOwn(catalogue,TIRRITH_MODEL.id));
});
test('Tirrith graphics tiers resolve valid static GLBs with descending fallback',()=>{
 for(const [quality,expected] of [['standard',[1]],['high',[2,1]],['4k',[4,2,1]],['ultra',[4,2,1]]]){
  const choices=planetModelChoices(TIRRITH_MODEL,quality);
  assert.deepEqual(choices.map(c=>c.resolution),expected);
  for(const c of choices){
   assert.equal(c.format,'glb');
   assert.equal(c.stationary,true);
   const data=readFileSync(new URL('../public'+c.url,import.meta.url));
   assert.equal(data.toString('ascii',0,4),'glTF');
   assert.equal(data.readUInt32LE(4),2);
   assert.equal(data.readUInt32LE(8),data.length);
   assert.ok(data.length<25*1024*1024);
   const json=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString('utf8'));
   assert.ok(json.meshes.length>0);
   assert.ok(!json.animations?.length);
  }
 }
});
