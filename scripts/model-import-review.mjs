import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import data from '../shared/model-imports.json' with {type:'json'};
import {shipRaceId} from '../shared/ship-races.mjs';
import {SHOWCASE_MODELS,PREPARED_SHIP_MODELS,SMALL_CRAFT_ASSETS,FIGHTER_MODELS,hullModel} from '../shared/ship-assets.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {TACTICAL_VARIANTS} from '../shared/tactical-variant-manifest.mjs';
import {GPU_VARIANTS} from '../shared/gpu-variant-manifest.mjs';
import {git} from './acceptance-revision.mjs';
const path='shared/model-imports.json',root=fileURLToPath(new URL('../',import.meta.url));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
function registryAt(ref,options={}){
 const exists=git(['ls-tree','--name-only',ref,'--',path],options).trim();
 return exists?JSON.parse(git(['show',ref+':'+path],options)):{version:1,models:[],imports:{}};
}
const hashPattern=/^[a-f0-9]{64}$/;
export function priorModelHashAllowed(url,approved,current,registry=data){
 const e=registry.imports[url];return !!e&&e.sourceSha256===current&&Array.isArray(e.previousHashes)&&e.previousHashes.includes(approved);
}
export function changedModelImports(base,head='HEAD',options={}){
 if(!/^[a-f0-9]{40}$/.test(base??''))throw Error('Exact PR base required');
 const before=registryAt(base,options),after=registryAt(head,options);
 return Object.keys(after.imports).filter(url=>JSON.stringify(before.imports[url])!==JSON.stringify(after.imports[url]));
}
// Explicit identity changes retain prior source bytes and the entire import history.
export function verifyRegistryRenames(before,after){
 const previous=before.renames??[],history=after.renames??[];
 assert.ok(Array.isArray(history));
 assert.deepEqual(history.slice(0,previous.length),previous,'Do not rewrite prior rename history');
 const movedFrom=new Map(),movedTo=new Map(),byId=new Map();
 for(const r of history.slice(previous.length)){
  assert.match(r.sourceSha256??'',hashPattern);
  const m=before.models.find(x=>x.id===r.fromId);
  assert.ok(m&&m.url===r.fromUrl&&r.fromId!==r.toId&&r.fromUrl!==r.toUrl,'Rename must identify a distinct existing registration');
  assert.ok(!movedFrom.has(r.fromUrl)&&!movedTo.has(r.toUrl)&&!byId.has(r.fromId),'Ambiguous model rename');
  assert.equal(typeof r.toLabel,'string');assert.ok(r.toLabel.trim());
  assert.deepEqual(after.models.find(x=>x.id===r.toId),{...m,id:r.toId,label:r.toLabel,url:r.toUrl},'Only the model identity, label and URL may change');
  assert.equal(before.imports[r.fromUrl]?.sourceSha256,r.sourceSha256,'Rename must identify the original source hash');
  assert.deepEqual(after.imports[r.toUrl],before.imports[r.fromUrl],'Rename must preserve the exact import receipt');
  movedFrom.set(r.fromUrl,r);movedTo.set(r.toUrl,r);byId.set(r.fromId,r);
 }
 const consolidated=verifyRegistryConsolidations(before,after),retired=verifyRegistryRetirements(before,after);
 for(const m of before.models)if(!byId.has(m.id)&&!consolidated.some(c=>c.fromId===m.id)&&!retired.some(r=>r.model.id===m.id))assert.deepEqual(after.models.find(x=>x.id===m.id),m,'Existing model registration changed without a verified rename or retirement');
 for(const url of Object.keys(before.imports))assert.ok(Object.hasOwn(after.imports,url)||movedFrom.has(url)||consolidated.some(c=>c.fromUrl===url)||retired.some(r=>r.model.url===url),'Do not discard model history: '+url);
 return {movedFrom,movedTo};
}
// Consolidation is not a rename or a replacement: preserve the retired receipt,
// keep the original registration ID, and verify the removed bytes against the
// surviving asset from the exact PR base before accepting the deletion.
export function verifyRegistryConsolidations(before,after){
 const previous=before.consolidations??[],history=after.consolidations??[];
 assert.ok(Array.isArray(history));
 assert.deepEqual(history.slice(0,previous.length),previous,'Do not rewrite consolidation history');
 assert.equal(new Set(history.map(c=>c.fromUrl)).size,history.length,'Duplicate consolidated asset');
 const added=history.slice(previous.length);
 for(const c of added){
  const m=before.models.find(x=>x.id===c.fromId);
  assert.ok(m&&m.url===c.fromUrl&&c.fromUrl!==c.toUrl,'Consolidation must identify an existing asset');
  assert.deepEqual(c.receipt,before.imports[c.fromUrl],'Preserve the complete retired receipt');
  assert.ok(c.receipt&&before.imports[c.toUrl],'Both original assets must have receipts');
  assert.deepEqual(after.imports[c.toUrl],before.imports[c.toUrl],'The shared target must be unchanged');
  assert.ok(!Object.hasOwn(after.imports,c.fromUrl),'Retired asset must leave active imports');
  assert.ok(Number.isFinite(c.sourceScale)&&c.sourceScale>0);
  assert.deepEqual(after.models.find(x=>x.id===c.fromId),{...m,url:c.toUrl,...(c.assembly?{assembly:c.assembly}:{})});
 }
 return added;
}
// An unused prepared model may leave active registration only with its complete historical receipt.
export function verifyRegistryRetirements(before,after){
 const previous=before.retirements??[],history=after.retirements??[];
 assert.ok(Array.isArray(history));
 assert.deepEqual(history.slice(0,previous.length),previous,'Do not rewrite retirement history');
 assert.equal(new Set(history.map(r=>r.model.url)).size,history.length,'Duplicate retirement');
 const added=history.slice(previous.length);
 for(const r of added){
  const m=r.model,url=m.url;
  assert.ok(m.sheetPending===true&&m.format==='glb-gzip','Only a prepared model may be retired');
  assert.deepEqual(before.models.find(x=>x.id===m.id),m,'Preserve the original model registration');
  assert.ok(before.imports[url],'Retirement requires an existing receipt');
  assert.deepEqual(r.receipt,before.imports[url],'Preserve the complete original receipt');
  assert.match(r.archiveRevision,/^[a-f0-9]{40}$/);assert.ok(typeof r.reason==='string'&&r.reason.trim());
  assert.ok(!after.models.some(x=>x.id===m.id||x.url===url)&&!Object.hasOwn(after.imports,url),'Retired model must leave active registration');
 }
 return added;
}
function modelParts(bytes){
 const raw=gunzipSync(bytes);
 assert.equal(raw.toString('ascii',0,4),'glTF');
 const n=raw.readUInt32LE(12),json=JSON.parse(raw.toString('utf8',20,20+n)),bin=raw.subarray(28+n);
 assert.equal(raw.toString('ascii',24+n,28+n),'BIN\0');
 const view=i=>{const v=json.bufferViews[i];assert.equal(v.buffer,0);return bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);};
 const accessor=i=>{const a=json.accessors[i],v=json.bufferViews[a.bufferView];assert.ok(!v.byteStride&&!a.sparse,'Consolidation requires packed accessors');const count={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],width={5121:1,5123:2,5125:4,5126:4}[a.componentType];assert.ok(count&&width);const offset=a.byteOffset??0;return {type:a.type,componentType:a.componentType,count:a.count,bytes:view(a.bufferView).subarray(offset,offset+a.count*count*width)};};
 return {json,view,accessor};
}
export function verifyConsolidatedGeometry(retiredBytes,targetBytes,c){
 const a=modelParts(retiredBytes),b=modelParts(targetBytes);
 for(const {json} of [a,b]){assert.equal(json.meshes.length,1);assert.equal(json.meshes[0].primitives.length,1);}
 const pa=a.json.meshes[0].primitives[0],pb=b.json.meshes[0].primitives[0];
 assert.equal(pa.mode??4,pb.mode??4);assert.equal(pa.material,pb.material);
 assert.deepEqual(Object.keys(pa.attributes).sort(),Object.keys(pb.attributes).sort());
 for(const key of [...Object.keys(pa.attributes),'indices']){
  const x=a.accessor(key==='indices'?pa.indices:pa.attributes[key]),y=b.accessor(key==='indices'?pb.indices:pb.attributes[key]);
  assert.equal(x.type,y.type);assert.equal(x.componentType,y.componentType);assert.equal(x.count,y.count);assert.equal(x.bytes.length,y.bytes.length);
  if(key==='POSITION'&&c.sourceScale!==1){
   assert.equal(x.componentType,5126);
   for(let i=0;i<x.bytes.length;i+=4){const actual=x.bytes.readFloatLE(i),expected=y.bytes.readFloatLE(i)*c.sourceScale;assert.ok(Math.abs(actual-expected)<=1e-5*Math.max(1,Math.abs(expected)),'Position differs after uniform rescaling');}
  }else assert.deepEqual(x.bytes,y.bytes,key+' data must be identical');
 }
 for(const key of ['materials','textures','samplers'])assert.deepEqual(a.json[key],b.json[key],key+' must be identical');
 assert.equal(a.json.images.length,b.json.images.length);
 for(let i=0;i<a.json.images.length;i++){const x=a.json.images[i],y=b.json.images[i];assert.equal(x.mimeType,y.mimeType);assert.deepEqual(a.view(x.bufferView),b.view(y.bufferView),'Embedded texture differs');}
 const transforms=json=>json.scenes[json.scene??0].nodes.map(i=>{const node=json.nodes[i];assert.equal(node.mesh,0);assert.ok(!node.children&&!node.matrix);return {translation:node.translation??[0,0,0],rotation:node.rotation??[0,0,0,1],scale:node.scale??[1,1,1]};});
 const identity={translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1]};
 assert.deepEqual(transforms(b.json),[identity]);
 assert.deepEqual(transforms(a.json),c.assembly?c.assembly.map(part=>({...part,scale:[1,1,1]})):[identity]);
}
export function verifyModelImports(base){
 const before=base?registryAt(base):null;
 const changed=base?new Set(git(['diff','--no-renames','--name-only','-z',base,'HEAD']).split('\0').filter(Boolean)):null;
 assert.equal(data.version,1);
 assert.equal(new Set(data.models.map(m=>m.id)).size,data.models.length);
 for(const [url,e] of Object.entries(data.imports)){
  assert.match(url,/^\/models\/(?!tactical\/|compressed\/|gpu-candidates\/)[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.glb\.gz$/);
  assert.match(e.sourceSha256,hashPattern);assert.ok(Array.isArray(e.previousHashes)&&e.previousHashes.every(h=>hashPattern.test(h)));
  const file=resolve(root,'public'+url);assert.ok(existsSync(file),'Registered model missing: '+url);
  if(!changed||changed.has('public'+url)||JSON.stringify(before.imports[url])!==JSON.stringify(e))assert.equal(sha(readFileSync(file)),e.sourceSha256,url);
  assert.match(e.inputSha256,hashPattern);assert.ok([...SHOWCASE_MODELS,...PREPARED_SHIP_MODELS].some(m=>m.url===url&&m.format==='glb-gzip'),'Receipt must identify a registered original model: '+url);
 }
 for(const m of data.models){assert.ok(data.imports[m.url]);assert.ok(m.sheetPending&&m.format==='glb-gzip'&&shipRaceId(m));assert.ok(PREPARED_SHIP_MODELS.some(v=>v.id===m.id&&v.url===m.url)||SHOWCASE_MODELS.some(v=>v.url===m.url),m.id);}
 if(!base)return;
 const {movedFrom,movedTo}=verifyRegistryRenames(before,data);
 for(const r of verifyRegistryRetirements(before,data)){
  const m=r.model,url=m.url;
  assert.equal(git(['merge-base',r.archiveRevision,base]).trim(),r.archiveRevision,'Archive revision must be an ancestor of the PR base');
  assert.equal(sha(readFileAt(r.archiveRevision,'public'+url)),r.receipt.sourceSha256,'Archived bytes must match the receipt');
  assert.equal(sha(readFileAt(base,'public'+url)),r.receipt.sourceSha256,'Retired bytes must match the receipt');
  assert.ok(!existsSync(resolve(root,'public'+url)),'Retired binary must be removed');
  const active=[...HULL_PROFILES.map(h=>hullModel(h.id)),...SHOWCASE_MODELS,...PREPARED_SHIP_MODELS,...Object.values(SMALL_CRAFT_ASSETS),...Object.values(FIGHTER_MODELS)];
  assert.ok(!HULL_PROFILES.some(h=>h.modelUrl===url)&&!active.some(x=>x?.url===url),'Retired model must not have an active hull or viewer reference');
  assert.equal(showcaseSheet(m),null,'Retired model must have no SCS association');
  assert.ok(!Object.hasOwn(TACTICAL_VARIANTS,url)&&!Object.hasOwn(GPU_VARIANTS,url),'Retired model must have no quality variants');
 }
 for(const c of verifyRegistryConsolidations(before,data)){
  const retired=readFileAt(base,'public'+c.fromUrl),target=readFileSync(resolve(root,'public'+c.toUrl));
  assert.equal(sha(retired),c.receipt.sourceSha256,'Retired binary must match original receipt');
  assert.ok(!existsSync(resolve(root,'public'+c.fromUrl)),'Retired file must be removed');
  verifyConsolidatedGeometry(retired,target,c);
 }
 for(const [url,r] of movedFrom){
  assert.equal(sha(readFileAt(base,'public'+url)),r.sourceSha256,'Rename source bytes must match the recorded receipt');
  assert.ok(git(['diff','--no-renames','--name-only',base,'HEAD','--','public'+r.toUrl]).trim(),'Rename must include destination bytes');
 }
 for(const url of changedModelImports(base)){
  // A verified move carries its entire existing receipt, not a fabricated replacement history.
  if(movedTo.has(url))continue;
  const e=data.imports[url],old=before.imports[url];let previous=null;
  // Binary output from git is hashed as bytes, never through UTF-8.
  if(git(['ls-tree','--name-only',base,'--','public'+url]).trim())previous=sha(readFileAt(base,'public'+url));else assert.ok(!old,'Previous model missing');
  assert.deepEqual(e.previousHashes,[...(old?.previousHashes??[]),...(previous?[previous]:[])],url+' replacement history');
  if(previous)assert.notEqual(e.sourceSha256,previous,'No model change');
  assert.ok(git(['diff','--name-only',base,'HEAD','--','public'+url]).trim(),'Receipt must accompany changed model bytes');
 }
}
import {execFileSync} from 'node:child_process';
function readFileAt(ref,path){return execFileSync('git',['show',ref+':'+path],{cwd:root,maxBuffer:128*1024*1024});}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){verifyModelImports(process.argv[2]);console.log('Registered model receipts verified');}
