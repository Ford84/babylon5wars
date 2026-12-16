import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {priorModelHashAllowed,verifyRegistryRetirements,verifyRegistryRenames} from '../scripts/model-import-review.mjs';
import {PREPARED_SHIP_MODELS,SHOWCASE_MODELS,withShadowCruiserSize,glbPreviewExtent} from '../shared/ship-assets.mjs';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {validateRequest,packModel,reviewedVariant} from '../scripts/replace-model.mjs';
const source='/models/ships/test.glb.gz',sha='a'.repeat(64),rev='b'.repeat(40);
const req={target:source,url:'https://www.dropbox.com/scl/fi/example/file.glb?rlkey=example&dl=0',sha256:sha,previousSha256:'c'.repeat(64),orientation:'existing'};
test('replacement request validates source path, Dropbox link and exact hashes without ownership declarations',()=>{
 assert.equal(new URL(validateRequest(req).url).searchParams.get('dl'),'1');
 for(const patch of [{target:'/models/../file.glb.gz'},{target:'/models/tactical/ships/test.glb.gz'},{target:'/models/compressed/mesh/test.glb.gz'},{url:'https://www.dropbox.com.evil.test/s/example/file'},{url:'http://www.dropbox.com/s/example/file'},{sha256:'x'},{previousSha256:''},{orientation:'guess'}])assert.throws(()=>validateRequest({...req,...patch}));
});
test('ownership metadata is optional and never blocks new or replacement models',()=>{
 for(const metadata of [{},{attribution:'',licence:'',redistributionConfirmed:false},{attribution:'Optional creator',licence:'Optional licence'},{redistributionConfirmed:null}]){
  assert.equal(validateRequest({...req,...metadata}).target,source);
  assert.equal(validateRequest({registration:{id:'earth-optional-metadata',label:'Optional metadata',faction:'Earth Alliance'},...metadata},{localInput:true}).target,'/models/ships/earth-optional-metadata.glb.gz');
 }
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

test('minimal registration derives target, accepts local source and never invents a playable hull',()=>{const request={registration:{id:'earth-example-model',label:'Example model',faction:'Earth Alliance'}};const r=validateRequest(request,{localInput:true});assert.equal(r.target,'/models/ships/earth-example-model.glb.gz');assert.equal(r.orientation,'native');assert.equal(r.sha256,undefined);assert.throws(()=>validateRequest({...request,registration:{...request.registration,id:'../escape'}},{localInput:true}));const cwd=mkdtempSync(join(tmpdir(),'b5w-model-import-'));try{mkdirSync(join(cwd,'shared'));writeFileSync(join(cwd,'request.json'),JSON.stringify(request));writeFileSync(join(cwd,'source.glb'),glb());const run=spawnSync(process.execPath,[fileURLToPath(new URL('../scripts/replace-model.mjs',import.meta.url)),'install','request.json','source.glb'],{cwd,encoding:'utf8'});assert.equal(run.status,0,run.stderr);const registry=JSON.parse(readFileSync(join(cwd,'shared/model-imports.json'),'utf8'));assert.equal(registry.models.at(-1).id,r.registration.id);assert.equal(registry.models.at(-1).sheetPending,true);assert.equal(registry.imports[r.target].sourceSha256,createHash('sha256').update(readFileSync(join(cwd,'public'+r.target))).digest('hex'));assert.deepEqual(registry.imports[r.target].previousHashes,[]);for(const key of ['attribution','licence','redistributionConfirmed'])assert.ok(!Object.hasOwn(registry.imports[r.target],key));assert.deepEqual(gunzipSync(readFileSync(join(cwd,'public'+r.target))),glb());}finally{rmSync(cwd,{recursive:true,force:true});}});
test('replacement history is model-specific and cannot excuse mismatched current bytes',()=>{const old='c'.repeat(64),current='d'.repeat(64),registry={imports:{[source]:{sourceSha256:current,previousHashes:[old]}}};assert.equal(priorModelHashAllowed(source,old,current,registry),true);assert.equal(priorModelHashAllowed(source,old,sha,registry),false);assert.equal(priorModelHashAllowed(source,sha,current,registry),false);assert.equal(priorModelHashAllowed('/models/other.glb.gz',old,current,registry),false);});

test('Shadow cruiser, scout and fighter assets retain agreed relative display sizes in the viewer and tactical configuration',()=>{
 // Owner-approved effective Shadow extents (17.5/35 for the standard Cruiser).
 const specifications=[['shadow-patrol-cruiser',14,28],['shadow-cruiser',17.5,35],['shadow-double-cruiser',17.5,35],['shadow-battle-cruiser',35,70],['shadow-scout-destroyer',6.5625,13.125],['shadow-fighter',1.75,3.5]];
 for(const [id,mapSize,previewSize] of specifications){
  const asset=PREPARED_SHIP_MODELS.find(m=>m.id===id),viewer=SHOWCASE_MODELS.find(m=>m.id===({'shadow-patrol-cruiser':'shadow-patrol-cruiser-v1-2e-wa','shadow-cruiser':'shadow-cruiser-v2-2e-sf','shadow-double-cruiser':'shadow-dreadnought-v2-2e-sf','shadow-battle-cruiser':'shadow-battle-cruiser-v1-2e-wa','shadow-scout-destroyer':'shadow-destroyer-v2-2e-sf'}[id]??id));
  assert.ok(asset,id);assert.ok(viewer,id);
  for(const model of [asset,viewer,withShadowCruiserSize({id:id+'-future-variant',faction:'Shadows',variantOf:id,url:asset.url,mapSize:99,previewSize:99,mapRotation:[0,1,0]})]){
   assert.equal(model.mapSize,mapSize);assert.equal(model.previewSize,previewSize);
   for(const extent of [0.5,10,100]){
    assert.ok(Math.abs(extent*(model.previewSize/glbPreviewExtent(model,{x:extent,y:extent/2,z:extent/3}))-previewSize)<1e-9);
   }
  }
 }
 // A borrowed cruiser mesh is not approval for a new Shadow family.
 const unknown={id:'shadow-unreviewed-family',faction:'Shadows',url:'/models/ships/shadow-cruiser.glb.gz',rammingFactor:500,mapSize:99,previewSize:99};
 const manual=withShadowCruiserSize(unknown);assert.equal(manual.visualSizeSource,'shadow-manual-review');assert.equal(manual.visualSizeNeedsReview,true);assert.equal(manual.visualSizeCategory,undefined);assert.equal(manual.mapSize,99);assert.equal(manual.previewSize,99);
 const other={url:'/models/ships/unclassified-example.glb.gz',mapSize:18,previewSize:28};
 assert.deepEqual(withShadowCruiserSize(other),{...other,visualSizeSource:'missing-data',visualSizeNeedsReview:true});assert.equal(glbPreviewExtent(other,{x:.5,y:.2,z:.3}),1);
});

test('unused prepared model retirement preserves registration and exact receipt, never silently erases history',()=>{
 const model={id:'test-model',url:source,format:'glb-gzip',sheetPending:true},receipt={sourceSha256:sha,inputSha256:sha,previousHashes:[]},before={models:[model],imports:{[source]:receipt}};
 const retirement={model,receipt,reason:'Unused alternative',archiveRevision:rev},after={models:[],imports:{},retirements:[retirement]};
 assert.deepEqual(verifyRegistryRetirements(before,after),[retirement]);assert.doesNotThrow(()=>verifyRegistryRenames(before,after));
 assert.throws(()=>verifyRegistryRenames(before,{models:[],imports:{}}));
 assert.throws(()=>verifyRegistryRetirements(before,{...after,retirements:[{...retirement,receipt:{...receipt,sourceSha256:'c'.repeat(64)}}]}));
 assert.throws(()=>verifyRegistryRetirements(before,{...after,models:[model]}));
 assert.throws(()=>verifyRegistryRetirements(after,{...after,retirements:[]}));
});
