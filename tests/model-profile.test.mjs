import test from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {profileModel} from '../scripts/profile-models.mjs';
test('GLB profile counts stored and decoded bytes, indexed triangles and embedded image data',()=>{
 const json=Buffer.from(JSON.stringify({asset:{version:'2.0'},meshes:[{primitives:[{indices:0},{attributes:{POSITION:1},mode:5}]}],accessors:[{count:9},{count:5}],materials:[{}],textures:[{}],images:[{bufferView:0}],bufferViews:[{byteLength:64}]}));
 const padded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]),glb=Buffer.alloc(20+padded.length);
 glb.write('glTF');glb.writeUInt32LE(2,4);glb.writeUInt32LE(glb.length,8);glb.writeUInt32LE(padded.length,12);glb.writeUInt32LE(0x4e4f534a,16);padded.copy(glb,20);
 const gz=gzipSync(glb),p=profileModel(gz,'glb-gzip');
 assert.deepEqual(p,{storedBytes:gz.length,decodedBytes:glb.length,triangles:6,primitives:2,meshes:1,materials:1,textures:1,embeddedImageBytes:64});
});
