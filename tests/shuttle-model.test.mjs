import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {SMALL_CRAFT_ASSETS,SHOWCASE_MODELS,tacticalShuttleModel} from '../shared/ship-assets.mjs';
import {shipsForRace} from '../shared/ship-races.mjs';
function readModel(asset){
 const b=gunzipSync(readFileSync(new URL('../public'+asset.url,import.meta.url)));
 assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);
 const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
 assert.equal(j.buffers.length,1);assert.equal(j.buffers[0].uri,undefined);
 assert.ok(j.images.length>0);
 for(const image of j.images){assert.equal(image.uri,undefined);assert.ok(Number.isInteger(image.bufferView));}
 for(const mesh of j.meshes)for(const primitive of mesh.primitives){
  assert.ok(Number.isInteger(primitive.attributes.TEXCOORD_0));assert.equal(primitive.attributes.COLOR_0,undefined);
  assert.ok(j.materials[primitive.material].pbrMetallicRoughness.baseColorTexture);
 }
 return j;
}
test('retextured Larisi preserves its map bounds and embeds colour, surface and light maps',()=>{
 const j=readModel(SMALL_CRAFT_ASSETS.larisi);assert.equal(j.nodes[0].name,'CR-Larisi-RC1');
 const primitive=j.meshes[0].primitives[0],position=j.accessors[primitive.attributes.POSITION];
 assert.deepEqual([position.min[2],position.max[2]],[-4,4]);assert.equal(position.min[1],0);
 assert.equal(j.accessors[primitive.indices].count,343785); // Original unique faces; Blender removed 23 duplicate faces.
 const material=j.materials[primitive.material];assert.ok(material.pbrMetallicRoughness.metallicRoughnessTexture);assert.ok(material.emissiveTexture);
});
test('textured Minbari flyer is available in the Minbari viewer with embedded textures',()=>{
 const asset=SMALL_CRAFT_ASSETS.minbariFlyer;assert.equal(asset.format,'glb-gzip');readModel(asset);
 assert.ok(shipsForRace(SHOWCASE_MODELS,'minbari').some(m=>m.id===asset.id));
 assert.ok(!shipsForRace(SHOWCASE_MODELS,'centauri').some(m=>m.id===asset.id));
});

test('new and legacy Centauri boarding pods use the Scion tactical model',()=>{
 for(const craftType of ['centauri-breaching-pod','centauri-breaching-pod-test']){
  assert.equal(tacticalShuttleModel({craftType}),SMALL_CRAFT_ASSETS.scion);
 }
 assert.equal(tacticalShuttleModel({craftType:'larisi'}),SMALL_CRAFT_ASSETS.larisi);
});

test('Minbari combat flyer uses its own textured model on the tactical map',()=>{assert.equal(tacticalShuttleModel({craftType:'minbari-combat-flyer'}),SMALL_CRAFT_ASSETS.minbariFlyer);assert.equal(SMALL_CRAFT_ASSETS.minbariFlyer.mapSize,2.625);assert.ok(shipsForRace(SHOWCASE_MODELS,'centauri').some(m=>m.id==='scion'));});

test('Minbari pod resolves to its own mesh in saved craft and the Minbari viewer',()=>{
 const pod=SMALL_CRAFT_ASSETS.minbariPod;
 for(const craft of [{craftType:pod.id},{stats:{id:pod.id}},{public_state:{libraryId:pod.id}}]){
  assert.equal(tacticalShuttleModel(craft),pod);
 }
 assert.ok(shipsForRace(SHOWCASE_MODELS,'minbari').includes(pod));
 assert.ok(!shipsForRace(SHOWCASE_MODELS,'centauri').includes(pod));
});

test('both breaching pods use the approved compact tactical and viewer scales',()=>{
 for(const pod of [SMALL_CRAFT_ASSETS.scion,SMALL_CRAFT_ASSETS.minbariPod]){
  assert.equal(pod.mapSize,2.625);
  assert.equal(pod.previewSize,5.25);
  const viewer=SHOWCASE_MODELS.find(m=>m.id===pod.id);
  assert.ok(viewer);
  assert.equal(viewer.previewSize,5.25);
  assert.equal(viewer.mapSize,2.625);
 }
});

test('all race breaching pods map their engines aft and clamps forward',()=>{
 const expected={scion:[0,Math.PI,0],earthPod:[Math.PI/2,0,0],narnPod:[Math.PI/2,0,0],minbariPod:[0,0,0]};
 for(const [key,rotation] of Object.entries(expected)){
  const pod=SMALL_CRAFT_ASSETS[key];
  assert.deepEqual(pod.mapRotation,rotation,key+' tactical orientation');
  assert.deepEqual(pod.previewRotation,rotation,key+' preview orientation');
 }
});
