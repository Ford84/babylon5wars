// Separate candidates only: never replace reviewed tactical or full-quality models.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {getBounds} from '@gltf-transform/functions';
import {MeshoptDecoder} from 'meshoptimizer';
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {gunzipSync,gzipSync} from 'node:zlib';
import {resolve,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {TACTICAL_VARIANTS} from '../shared/tactical-variant-manifest.mjs';
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const hash=b=>createHash('sha256').update(b).digest('hex');
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const cli=resolve('node_modules/.bin/gltf-transform');
const shard=Number(process.argv[2]??0),shards=Number(process.argv[3]??1);
assert.ok(Number.isInteger(shard)&&shard>=0&&shard<shards);
const out=resolve('gpu-candidates'),temp=await mkdtemp(resolve(tmpdir(),'b5w-gpu-'));
await mkdir(out,{recursive:true});
const reports=[],combined=process.argv.includes('--combined');
const artifactRoot=process.env.GPU_REVIEW_ROOT;
function snapshot(doc){
 const root=doc.getRoot(),materials=root.listMaterials(),textures=root.listTextures();
 const primitives=root.listMeshes().flatMap(mesh=>mesh.listPrimitives().map(p=>{
  assert.equal(p.getMode(),4);const a=p.getIndices()??p.getAttribute('POSITION');
  const attrs=Object.fromEntries(p.listSemantics().sort().map(s=>[s,hash(bytes(p.getAttribute(s).getArray()))]));
  return {triangles:a.getCount()/3,material:materials.indexOf(p.getMaterial()),semantics:Object.keys(attrs),attrs,indices:p.getIndices()?hash(bytes(p.getIndices().getArray())):null};
 }));
 const bindings=materials.map(m=>({base:m.getBaseColorFactor(),metal:m.getMetallicFactor(),rough:m.getRoughnessFactor(),emissive:m.getEmissiveFactor(),alpha:m.getAlphaMode(),double:m.getDoubleSided(),maps:['BaseColor','Normal','MetallicRoughness','Occlusion','Emissive'].map(role=>textures.indexOf(m['get'+role+'Texture']()))}));
 return {triangles:primitives.reduce((s,p)=>s+p.triangles,0),primitives,bindings,textures:textures.map(t=>({mime:t.getMimeType(),sha:hash(t.getImage()),size:t.getSize()})),bounds:root.listScenes().map(s=>getBounds(s))};
}
function validate(a,b,mode){
 assert.equal(a.triangles,b.triangles,'Triangles changed');
 assert.deepEqual(a.bindings,b.bindings,'Material bindings changed');
 assert.deepEqual(a.primitives.map(({triangles,material,semantics})=>({triangles,material,semantics})),b.primitives.map(({triangles,material,semantics})=>({triangles,material,semantics})));
 assert.equal(a.bounds.length,b.bounds.length);
 for(let i=0;i<a.bounds.length;i++){const x=a.bounds[i],y=b.bounds[i],extent=Math.max(...x.max.map((v,j)=>v-x.min[j]));for(const k of ['min','max'])for(let j=0;j<3;j++)assert.ok(Math.abs(x[k][j]-y[k][j])<=extent*.005,'World extent changed');}
 if(mode==='texture'||mode==='combined'){
  if(mode==='texture')assert.deepEqual(a.primitives,b.primitives,'Texture-only conversion changed geometry data');
  assert.equal(a.textures.length,b.textures.length);
  assert.ok(b.textures.length&&b.textures.every(t=>t.mime==='image/ktx2'),'Not all textures KTX2');
 }else assert.deepEqual(a.textures,b.textures,'Mesh-only conversion changed textures');
}
async function save(input,source,kind,candidate){
 const old=await readFile(input),binary=await readFile(candidate);
 const b=await io.readBinary(binary),a=await io.readBinary(old),before=snapshot(a),after=snapshot(b);
 validate(before,after,kind);
 if(kind==='mesh'||kind==='combined')assert.ok(b.getRoot().listExtensionsUsed().some(e=>e.extensionName==='EXT_meshopt_compression'),'Mesh extension absent');
 const compressed=gzipSync(binary,{level:9}),sourceGzip=await readFile(resolve('public',source.slice(1)));
 if(kind==='mesh')assert.ok(compressed.length<sourceGzip.length,'Mesh compression did not reduce stored size');
 const relative=source.slice('/models/tactical/'.length),url='/models/gpu-candidates/'+kind+'/'+relative;
 for(const path of [resolve('public',url.slice(1)),resolve(out,'models',kind,relative)]){await mkdir(dirname(path),{recursive:true});await writeFile(path,compressed);}
 return {status:'candidate',kind,sourceUrl:source,candidateUrl:url,sourceSha256:hash(sourceGzip),candidateSha256:hash(compressed),sourceBytes:sourceGzip.length,candidateBytes:compressed.length,triangles:before.triangles,sourceTextures:before.textures.map(({mime,size})=>({mime,size})),candidateTextures:after.textures.map(({mime,size})=>({mime,size}))};
}
function run(args){execFileSync(cli,args,{stdio:'pipe',timeout:180000,maxBuffer:8*1024*1024});}
try{
 const entries=Object.values(TACTICAL_VARIANTS).sort((a,b)=>a.url.localeCompare(b.url));
 assert.equal(entries.length,23);
 for(const [i,v] of entries.entries()){
  if(i%shards!==shard)continue;
  const source=v.url,input=resolve(temp,'input.glb'),intermediate=resolve(temp,'data.glb'),candidate=resolve(temp,'candidate.glb');
  const raw=await readFile(resolve('public',source.slice(1)));assert.equal(hash(raw),v.candidateSha256);
  await writeFile(input,gunzipSync(raw));
  for(const kind of combined?['combined']:['texture','mesh']){
   if(combined&&source.includes('kendari-ventrus')){reports.push({sourceUrl:source,kind,status:'not-needed',reason:'No image textures; verified mesh-only variant is appropriate'});await writeFile(resolve(out,'report.json'),JSON.stringify({commit:process.env.GITHUB_SHA??null,shard,shards,reports},null,2));continue;}
   let row={sourceUrl:source,kind,status:'held'};
   try{
    if(kind==='texture'){
     run(['uastc',input,intermediate,'--level','2','--slots','{normalTexture,occlusionTexture,metallicRoughnessTexture}','--zstd','18']);
     run(['etc1s',intermediate,candidate,'--quality','255']);
    }else if(kind==='combined'){
     const texture=resolve(temp,'texture.glb');
     if(source.includes('primus-painted')){
      const png=resolve(temp,'png.glb');
      run(['png',input,png]);
      run(['uastc',png,intermediate,'--level','2','--slots','{normalTexture,occlusionTexture,metallicRoughnessTexture}','--zstd','18']);
      run(['etc1s',intermediate,texture,'--quality','255']);
      validate(snapshot(await io.readBinary(await readFile(input))),snapshot(await io.readBinary(await readFile(texture))),'texture');
     }else{
      assert.ok(artifactRoot);
      const report=JSON.parse(await readFile(resolve(artifactRoot,'gpu-comparisons-'+shard,'report.json'),'utf8'));
      const row=report.reports.find(x=>x.kind==='texture'&&x.sourceUrl===source);
      assert.ok(row?.browserPassed&&row.gpuCompressed&&row.sourceSha256===hash(raw),'Missing reviewed texture candidate');
      const candidateGzip=await readFile(resolve(artifactRoot,'gpu-candidates-'+shard,'models','texture',source.slice('/models/tactical/'.length)));
      assert.equal(hash(candidateGzip),row.candidateSha256);
      await writeFile(texture,gunzipSync(candidateGzip));
     }
     run(['meshopt',texture,candidate,'--level','medium']);
     assert.deepEqual(snapshot(await io.readBinary(await readFile(texture))).textures,snapshot(await io.readBinary(await readFile(candidate))).textures,'Mesh encoding changed KTX textures');
    }else run(['meshopt',input,candidate,'--level','medium']);
    row=await save(input,source,kind,candidate);
   }catch(e){row.reason=String(e.stderr??e.message).slice(-1800);}
   reports.push(row);console.log(JSON.stringify(row));await writeFile(resolve(out,'report.json'),JSON.stringify({commit:process.env.GITHUB_SHA??null,shard,shards,reports},null,2));
  }
 }
}finally{await rm(temp,{recursive:true,force:true});}
assert.ok(reports.length>0);
