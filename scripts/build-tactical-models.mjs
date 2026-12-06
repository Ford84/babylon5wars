// Generate separate tactical mesh candidates; never overwrite the source.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {simplify,getBounds,weld} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';
import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
import {resolve,relative,dirname} from 'node:path';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=resolve('public/models'),out=resolve('tactical-candidates');
await mkdir(out,{recursive:true});await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const sha=b=>createHash('sha256').update(b).digest('hex');
async function walk(dir){const results=[];for(const entry of await readdir(dir,{withFileTypes:true})){if(['tactical','compressed','gpu-candidates'].includes(entry.name))continue;const p=resolve(dir,entry.name);if(entry.isDirectory())results.push(...await walk(p));else if(p.endsWith('.glb.gz'))results.push(p);}return results.sort();}
function snapshot(doc){
 const root=doc.getRoot(),materials=root.listMaterials(),textures=root.listTextures();
 const meshes=root.listMeshes().map(mesh=>({name:mesh.getName(),primitives:mesh.listPrimitives().map(p=>{
  assert.equal(p.getMode(),4,'Nontriangle primitive requires review');
  const count=p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount();
  assert.ok(count%3===0&&count>0);
  return {triangles:count/3,material:materials.indexOf(p.getMaterial()),semantics:p.listSemantics().sort()};
 })}));
 const textureHashes=textures.map(t=>sha(t.getImage())).sort();
 const materialBindings=materials.map(m=>({name:m.getName(),base:m.getBaseColorFactor(),metal:m.getMetallicFactor(),rough:m.getRoughnessFactor(),emissive:m.getEmissiveFactor(),alpha:m.getAlphaMode(),double:m.getDoubleSided(),maps:['BaseColor','Normal','MetallicRoughness','Occlusion','Emissive'].map(role=>{const t=m['get'+role+'Texture']();return t?sha(t.getImage()):null;})}));
 return {triangles:meshes.reduce((n,m)=>n+m.primitives.reduce((s,p)=>s+p.triangles,0),0),meshes,textureHashes,materialBindings,bounds:root.listScenes().map(s=>getBounds(s))};
}
function validate(before,after){
 assert.deepEqual(after.textureHashes,before.textureHashes,'Image bytes changed');
 assert.deepEqual(after.materialBindings,before.materialBindings,'Material bindings changed');
 const topology=m=>m.map(({name,primitives})=>({name,primitives:primitives.map(({material,semantics})=>({material,semantics}))}));
 assert.deepEqual(topology(after.meshes),topology(before.meshes),'Primitive assignments/UVs changed');
 assert.equal(after.bounds.length,before.bounds.length);
 for(let i=0;i<before.bounds.length;i++){
  const a=before.bounds[i],b=after.bounds[i],extent=Math.max(...a.max.map((v,j)=>v-a.min[j]));
  assert.ok(extent>0&&Number.isFinite(extent),'Invalid source extent');
  for(const k of ['min','max'])for(let j=0;j<3;j++)assert.ok(Number.isFinite(b[k][j])&&Math.abs(a[k][j]-b[k][j])<=extent*.005,'World bounds changed >0.5%');
 }
}
function budget(n,path){if(n>400000)return 90000;if(n>150000)return 50000;if(n>100000)return path.includes('/shuttle/')?30000:40000;if(n>60000)return 25000;if(n>30000)return path.includes('/fighters/')?12000:18000;if(n>15000)return path.includes('/fighters/')?10000:15000;return n;}
const reports=[],seamPass=process.argv.includes('--seam-pass');
const selected=process.argv.find(x=>x.startsWith('--source='))?.slice(9);
if(selected)assert.match(selected,/^\/models\/(?!tactical\/|compressed\/|gpu-candidates\/)[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.glb\.gz$/i);
const seamNames=new Set(['altarian','darkner','haven','kutai','octurion','sulust','vasachi'].map(n=>'centauri-'+n+'-textured.glb.gz'));
const seamSimplify=seamPass?(await import('./simplify-seam-model.mjs')).simplifySeamMesh:null;
for(const path of await walk(root)){
 if(seamPass&&!seamNames.has(path.split('/').at(-1)))continue;
 const rel=relative(root,path).split('\\').join('/'),sourceUrl='/models/'+rel,candidateUrl='/models/tactical/'+rel;
 if(selected&&sourceUrl!==selected)continue;
 const input=await readFile(path),glb=gunzipSync(input);
 let row={sourceUrl,candidateUrl,sourceSha256:sha(input),sourceBytes:input.length,status:'held'};
 try{
  const original=await io.readBinary(glb),before=snapshot(original),target=budget(before.triangles,sourceUrl);
  Object.assign(row,{originalTriangles:before.triangles,targetTriangles:target,textures:before.textureHashes.length});
  if(target>=before.triangles){row.status='retained';row.reason='Already below first-pass budget';}
  else{
   let best=null,attempts=[];
   // First preserve all borders. For seam-heavy meshes, permit a conservative
   // second pass only when locked simplification could not produce a candidate.
   const plans=seamPass?[.005,.01,.02,.03,.04].map(error=>({error,lockBorder:false})):[...([.002,.005,.01].map(error=>({error,lockBorder:true}))),...([.001,.002,.005,.01].map(error=>({error,lockBorder:false})))];
   for(const {error,lockBorder} of plans){
    if(!lockBorder&&best?.lockBorder)break;
    try{
     const doc=await io.readBinary(glb);
     if(seamPass)await seamSimplify(doc,{ratio:target/before.triangles,error});else await doc.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:target/before.triangles,error,lockBorder}));
     const binary=await io.writeBinary(doc);
     const after=snapshot(await io.readBinary(binary));validate(before,after);
     const compressed=gzipSync(binary,{level:9});
     attempts.push({error,lockBorder,triangles:after.triangles,bytes:compressed.length});
     if(after.triangles<before.triangles*.95&&compressed.length<input.length&&(!best||after.triangles<best.after.triangles))best={after,compressed,error,lockBorder};
     if(best&&best.after.triangles<=target*1.1)break;
    }catch(e){attempts.push({error,lockBorder,rejected:String(e.message)});}
   }
   row.attempts=attempts;
   if(best){
    for(const targetPath of [resolve('public/models/tactical',rel),resolve(out,'models',rel)]){await mkdir(dirname(targetPath),{recursive:true});await writeFile(targetPath,best.compressed);}
    Object.assign(row,{status:'candidate',candidateTriangles:best.after.triangles,candidateBytes:best.compressed.length,candidateSha256:sha(best.compressed),errorTolerance:best.error,lockBorder:best.lockBorder,reductionPercent:100*(1-best.after.triangles/before.triangles),boundsVerified:true,texturesByteIdentical:true,materialsVerified:true});
   }else row.reason='No smaller candidate under locked or conservative unlocked border/error constraints';
  }
 }catch(e){row.reason=String(e.message);}
 reports.push(row);console.log(JSON.stringify(row));
 await writeFile(resolve(out,'report.json'),JSON.stringify({commit:process.env.GITHUB_SHA??null,algorithm:seamPass?'glTF Transform 4.1.1 / meshoptimizer 1.1.1 permissive attribute-aware':'glTF Transform 4.1.1 / meshoptimizer 0.22.0',visualReview:'pending',reports},null,2));
}
assert.ok(reports.length>0);if(selected){assert.equal(reports.length,1);assert.ok(['candidate','retained'].includes(reports[0].status),reports[0].reason);}else if(seamPass)assert.equal(reports.length,7);else assert.ok(reports.some(x=>x.status==='candidate'),'No candidate produced');
