import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {validateRequest,packModel,reviewedVariant} from '../scripts/replace-model.mjs';
const source='/models/ships/test.glb.gz',sha='a'.repeat(64),rev='b'.repeat(40);
const req={target:source,url:'https://www.dropbox.com/scl/fi/example/file.glb?rlkey=example&dl=0',sha256:sha,previousSha256:'c'.repeat(64),orientation:'existing',attribution:'Example creator',licence:'CC BY 4.0',redistributionConfirmed:true};
test('replacement request validates source path, Dropbox link, rights and exact hashes',()=>{
 assert.equal(new URL(validateRequest(req).url).searchParams.get('dl'),'1');
 for(const patch of [{target:'/models/../file.glb.gz'},{target:'/models/tactical/ships/test.glb.gz'},{target:'/models/compressed/mesh/test.glb.gz'},{url:'https://www.dropbox.com.evil.test/s/example/file'},{url:'http://www.dropbox.com/s/example/file'},{sha256:'x'},{previousSha256:''},{orientation:'guess'},{redistributionConfirmed:false}])assert.throws(()=>validateRequest({...req,...patch}));
});
function glb(uri){
 const g={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'}],buffers:[{byteLength:36,...(uri?{uri}:{})}],bufferViews:[{buffer:0,byteLength:36}]};
 const json=Buffer.from(JSON.stringify(g).padEnd(Math.ceil(JSON.stringify(g).length/4)*4,' '));
 const raw=Buffer.alloc(20+json.length+8+36);
 raw.write('glTF');raw.writeUInt32LE(2,4);raw.writeUInt32LE(raw.length,8);raw.writeUInt32LE(json.length,12);raw.writeUInt32LE(0x4e4f534a,16);json.copy(raw,20);raw.writeUInt32LE(36,20+json.length);raw.writeUInt32LE(0x004e4942,24+json.length);return raw;
}
test('packing is lossless and rejects external dependencies or invalid GLB',()=>{
 const raw=glb(),packed=packModel(raw);assert.deepEqual(gunzipSync(packed),raw);assert.deepEqual(packModel(packed),packed);
 assert.throws(()=>packModel(glb('https://example.com/mesh.bin')));assert.throws(()=>packModel(Buffer.from('not a model')));
});
test('only exact browser-reviewed candidate can replace tactical fingerprint',()=>{
 const candidate=Buffer.from('candidate'),h=createHash('sha256').update(candidate).digest('hex');
 const row={sourceUrl:source,sourceSha256:sha,candidateUrl:'/models/tactical/ships/test.glb.gz',candidateSha256:h,status:'candidate',browserPassed:true,boundsVerified:true,texturesByteIdentical:true,materialsVerified:true,originalTriangles:100,candidateTriangles:50,views:Array.from({length:3},()=>({silhouetteIoU:.99,meanRgbDifference:.01,foregroundPixels:100}))};
 assert.equal(reviewedVariant(row,source,sha,candidate,123,rev).candidateSha256,h);
 assert.equal(reviewedVariant({...row,status:'retained'},source,sha,null,123,rev),null);
 for(const patch of [{browserPassed:false},{sourceSha256:'x'},{candidateSha256:'x'},{views:[]},{materialsVerified:false},{candidateTriangles:101}])assert.throws(()=>reviewedVariant({...row,...patch},source,sha,candidate,123,rev));
});
