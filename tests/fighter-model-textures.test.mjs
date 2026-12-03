import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {SMALL_CRAFT_ASSETS,FIGHTER_MODELS} from '../shared/ship-assets.mjs';
for(const [key,id,dimensions] of [
 ['sentri','centauri-sentri-v3-2e-sf',[14.040251731872559,3.9076757431030273,9.90323257446289]],
 ['rutarian','centauri-rutarian-v2-2e-sf',[13.956474304199219,4.678560733795166,15]]
])test(`${key} fighter embeds colour and surface maps while retaining game scale and axes`,()=>{
 const asset=SMALL_CRAFT_ASSETS[key];assert.equal(FIGHTER_MODELS[id].url,asset.url);
 const bytes=gunzipSync(readFileSync(new URL('../public'+asset.url,import.meta.url)));
 assert.equal(bytes.toString('ascii',0,4),'glTF');assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);
 const j=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 assert.equal(j.buffers.length,1);assert.equal(j.buffers[0].uri,undefined);
 assert.ok(j.images.length>=2);for(const image of j.images){assert.equal(image.uri,undefined);assert.ok(Number.isInteger(image.bufferView));}
 for(const mesh of j.meshes)for(const primitive of mesh.primitives){
  const position=j.accessors[primitive.attributes.POSITION];
  dimensions.forEach((size,i)=>assert.ok(Math.abs(position.max[i]-position.min[i]-size)<1e-5));
  assert.ok(Number.isInteger(primitive.attributes.TEXCOORD_0));assert.equal(primitive.attributes.COLOR_0,undefined);
  const pbr=j.materials[primitive.material].pbrMetallicRoughness;
  assert.ok(pbr.baseColorTexture);assert.ok(pbr.metallicRoughnessTexture);
 }
});
