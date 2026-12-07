// Replace a registered original and its dependent variants, never ship mechanics.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,mkdirSync,unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync,gzipSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import modelImports from '../shared/model-imports.json' with {type:'json'};
import {SHOWCASE_MODELS,PREPARED_SHIP_MODELS} from '../shared/ship-assets.mjs';
import {SHIP_RACES} from '../shared/ship-races.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {assetManifest,validateAssetBytes} from './audit-assets.mjs';
import {TACTICAL_VARIANTS} from '../shared/tactical-variant-manifest.mjs';
import {GPU_VARIANTS} from '../shared/gpu-variant-manifest.mjs';
const MAX=25*1024*1024, hash=b=>createHash('sha256').update(b).digest('hex');
const hex=/^[a-f0-9]{64}$/;
const sourcePattern=/^\/models\/(?!tactical\/|compressed\/|gpu-candidates\/)[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.glb\.gz$/i;
const local=url=>'public'+url;
export function validateRequest(r,{localInput=false}={}){
 assert.ok(r&&Object.getPrototypeOf(r)===Object.prototype);
 const registration=r.registration;
 if(registration){
  assert.match(registration.id??'',/^[a-z0-9]+(?:-[a-z0-9]+)*$/);for(const k of ['label','faction'])assert.ok(typeof registration[k]==='string'&&registration[k].trim()&&registration[k].length<=100&&!/[\r\n]/.test(registration[k]),'Model '+k+' required');
  const faction=SHIP_RACES.find(x=>x.faction===registration.faction||x.label===registration.faction||x.id===registration.faction)?.faction??registration.faction.trim();
  assert.match(faction,/^[A-Za-z0-9][A-Za-z0-9 _-]*$/,'Invalid faction name');r={...r,registration:{...registration,faction}};
  if(!r.target)r={...r,target:'/models/ships/'+registration.id+'.glb.gz'};
 }
 assert.match(r.target??'',sourcePattern,'Target must be an original GLB-gzip asset URL');
 if(r.sha256!==undefined)assert.match(r.sha256,hex,'Invalid input SHA-256');
 if(r.previousSha256!==undefined)assert.match(r.previousSha256,hex,'Invalid existing SHA-256');
 if(registration)assert.ok(r.previousSha256===undefined,'New registration cannot replace an existing asset');
 const url=localInput?null:new URL(r.url);
 if(url){assert.ok(url.protocol==='https:'&&url.hostname==='www.dropbox.com'&&!url.port&&!url.username&&!url.password&&/^\/(?:scl\/fi\/[^/]+\/[^/]+|s\/[^/]+\/[^/]+)$/.test(url.pathname),'Use a public Dropbox file link');
 assert.ok(!url.hash);url.searchParams.set('dl','1');}
 const orientation=r.orientation??(registration?'native':'existing');assert.equal(orientation,registration?'native':'existing','Align to existing asset facing before replacement');
 // Ownership and licence information is optional metadata, not an import gate.
 return {...r,orientation,...(url?{url:url.href}:{})};
}
export function packModel(input){
 assert.ok(input.length>20&&input.length<=MAX,'Invalid input size');
 const gz=input[0]===31&&input[1]===139;
 const raw=gz?gunzipSync(input,{maxOutputLength:128*1024*1024}):input;
 assert.ok(raw.length>=20);
 assert.equal(raw.toString('ascii',0,4),'glTF');
 assert.equal(raw.readUInt32LE(4),2);assert.equal(raw.readUInt32LE(8),raw.length);
 const n=raw.readUInt32LE(12);
 assert.ok(n>0&&n%4===0&&20+n<=raw.length);
 assert.equal(raw.readUInt32LE(16),0x4e4f534a);
 const g=JSON.parse(raw.toString('utf8',20,20+n));
 assert.ok(g.asset?.version==='2.0'&&g.meshes?.length&&g.buffers?.length&&g.scenes?.length,'Missing GLB scene or geometry');
 for(const b of [...g.buffers,...(g.images??[])])assert.ok(!b.uri||b.uri.startsWith('data:'),'External dependencies are not allowed');
 assert.ok((g.images??[]).every(i=>Number.isInteger(i.bufferView)||i.uri?.startsWith('data:')),'Images must be embedded');
 assert.ok(g.meshes.some(m=>m.primitives?.some(p=>Number.isInteger(p.attributes?.POSITION))),'Missing position geometry');
 const packed=gz?input:gzipSync(raw,{level:9});
 assert.ok(packed.length<=MAX,'Exceeds 25 MiB asset limit');
 validateAssetBytes(packed,'glb-gzip');return packed;
}
export function reviewedVariant(row,source,sourceHash,candidate,run,commit){
 assert.equal(row.sourceUrl,source);assert.equal(row.sourceSha256,sourceHash);
 assert.equal(row.browserPassed,true,'Requested model must pass browser review');
 assert.ok(row.views?.length===3&&row.views.every(v=>v.silhouetteIoU>=.94&&v.meanRgbDifference<=.12&&v.foregroundPixels>0),'Three valid views required');
 assert.ok(Number.isSafeInteger(row.originalTriangles)&&row.originalTriangles>0);
 assert.ok(Number.isSafeInteger(run)&&run>0&&/^[a-f0-9]{40}$/.test(commit),'Exact CI run/revision required');
 if(row.status==='retained')return null;
 assert.equal(row.status,'candidate');
 assert.ok(row.boundsVerified&&row.texturesByteIdentical&&row.materialsVerified);
 assert.equal(row.candidateUrl,source.replace('/models/','/models/tactical/'));
 assert.equal(hash(candidate),row.candidateSha256);
 assert.ok(row.candidateTriangles>0&&row.candidateTriangles<row.originalTriangles);
 return {url:row.candidateUrl,sourceSha256:sourceHash,candidateSha256:row.candidateSha256,originalTriangles:row.originalTriangles,candidateTriangles:row.candidateTriangles,reviewRun:run};
}
function writeManifest(path,name,entries){
 const old=readFileSync(path,'utf8'),marker='export const '+name+'=Object.freeze(',index=old.indexOf(marker);
 assert.ok(index>=0&&old.trimEnd().endsWith('});'),'Unexpected manifest format');
 writeFileSync(path,old.slice(0,index)+marker+JSON.stringify(entries,null,2)+');\n');
}
function registered(r){
 assert.ok([...SHOWCASE_MODELS,...PREPARED_SHIP_MODELS].some(a=>a.url===r.target&&a.format==='glb-gzip'),'Target is not a registered GLB asset');
 assert.ok(existsSync(local(r.target)),'Existing original missing');
}
function prepare(r,inputPath){
 if(r.registration){assert.ok(!existsSync(local(r.target))&&!assetManifest().some(a=>a.url===r.target),'Registration target already exists');assert.ok(![...SHOWCASE_MODELS,...PREPARED_SHIP_MODELS,...HULL_PROFILES].some(m=>m.id===r.registration.id),'Model ID already exists');}
 else {registered(r);const previous=hash(readFileSync(local(r.target)));if(r.previousSha256!==undefined)assert.equal(previous,r.previousSha256,'Existing source changed since request');r.previousSha256=previous;}
 const input=readFileSync(inputPath),inputHash=hash(input);if(r.sha256!==undefined)assert.equal(inputHash,r.sha256,'Downloaded bytes mismatch');r.sha256=inputHash;
 const packed=packModel(input);assert.notEqual(hash(packed),r.previousSha256,'No model change');
 mkdirSync(dirname(local(r.target)),{recursive:true});writeFileSync(local(r.target),packed);console.log(JSON.stringify({target:r.target,sha256:hash(packed),bytes:packed.length}));return r;
}
function recordImport(r){
 const sourceSha256=hash(readFileSync(local(r.target))),old=modelImports.imports[r.target];
 const entry={sourceSha256,previousHashes:[...(old?.previousHashes??[]),...(r.previousSha256?[r.previousSha256]:[])],inputSha256:r.sha256,...(r.attribution!==undefined?{attribution:r.attribution}:{}),...(r.licence!==undefined?{licence:r.licence}:{}),...(r.redistributionConfirmed!==undefined?{redistributionConfirmed:r.redistributionConfirmed}:{})};
 const models=r.registration?[...modelImports.models,{id:r.registration.id,label:r.registration.label,faction:r.registration.faction,url:r.target,format:'glb-gzip',sheetPending:true,previewSize:28,previewRotation:[0,0,0]}]:modelImports.models;
 writeFileSync('shared/model-imports.json',JSON.stringify({...modelImports,models,imports:{...modelImports.imports,[r.target]:entry}},null,2)+'\n');
}
function finalize(r){
 if(!r.registration)registered(r);
 if(!r.optimise&&!TACTICAL_VARIANTS[r.target]){recordImport(r);return;}
 const report=JSON.parse(readFileSync('tactical-candidates/report.json','utf8'));
 assert.equal(report.commit,process.env.GITHUB_SHA,'Report must be from exact import revision');
 assert.equal(report.reports.length,1);
 const row=report.reports[0],sourceHash=hash(readFileSync(local(r.target))),candidateUrl=r.target.replace('/models/','/models/tactical/');
 const entry=reviewedVariant(row,r.target,sourceHash,row.status==='candidate'?readFileSync(local(candidateUrl)):null,Number(process.env.GITHUB_RUN_ID),report.commit);
 const tactical={...TACTICAL_VARIANTS},gpu={...GPU_VARIANTS},old=tactical[r.target],oldGpu=gpu[candidateUrl];
 if(old){assert.equal(old.url,candidateUrl);assert.equal(old.sourceSha256,r.previousSha256,'Stale previous tactical entry');}
 if(oldGpu){
  assert.ok(old,'GPU entry requires reviewed tactical source');
  for(const v of [oldGpu.mesh,oldGpu.gpu].filter(Boolean)){
   assert.equal(v.sourceSha256,old.candidateSha256);
   const suffix=candidateUrl.slice('/models/tactical/'.length);
   assert.ok(['/models/compressed/mesh/'+suffix,'/models/compressed/gpu/'+suffix].includes(v.url));
   assert.equal(hash(readFileSync(local(v.url))),v.sha256);
   assert.ok(!Object.entries(gpu).some(([k,e])=>k!==candidateUrl&&[e.mesh?.url,e.gpu?.url].includes(v.url)));
   unlinkSync(local(v.url));
  }
  delete gpu[candidateUrl];writeManifest('shared/gpu-variant-manifest.mjs','GPU_VARIANTS',gpu);
 }
 if(entry)tactical[r.target]=entry;
 else if(old){assert.equal(hash(readFileSync(local(candidateUrl))),old.candidateSha256);unlinkSync(local(candidateUrl));delete tactical[r.target];}
 if(entry||old)writeManifest('shared/tactical-variant-manifest.mjs','TACTICAL_VARIANTS',tactical);
 const name=r.target.slice('/models/'.length).replaceAll('/','--').replace('.glb.gz',''),doc='docs/model-replacements/'+name+'.md';
 mkdirSync(dirname(doc),{recursive:true});
 const info={asset:r.target,attribution:r.attribution,licence:r.licence,sourceSha256:sourceHash,originalTriangles:row.originalTriangles,tactical:entry,retiredGpu:!!oldGpu,reviewedRevision:report.commit,reviewRun:Number(process.env.GITHUB_RUN_ID),views:row.views};
 writeFileSync(doc,'# Model replacement evidence\n\nAutomated comparison; actual game facing, scale, appearance and shared-model aliases require PR review. No ship mechanics or activation evidence changed.\n\n~~~json\n'+JSON.stringify(info,null,2)+'\n~~~\n');
 console.log(JSON.stringify(info));recordImport(r);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [stage,path,input]=process.argv.slice(2),request=JSON.parse(readFileSync(path,'utf8')),transfer=request.transfer==='blue-dwarf-rc2',r=validateRequest(request,{localInput:stage==='install'||transfer});
 if(stage==='download'&&transfer){
  const bytes=Buffer.concat(Array.from({length:15},(_,i)=>readFileSync('.model-transfer/part-'+String(i).padStart(2,'0'))));
  assert.equal(bytes.length,4344485);assert.equal(hash(bytes),r.sha256,'Segmented transfer SHA mismatch');
  writeFileSync(input,bytes);
 }else if(stage==='download'){
  const res=spawnSync('curl',['--fail','--location','--proto','=https','--proto-redir','=https','--max-time','180','--max-filesize',String(MAX),'--silent','--show-error','--output',input,r.url],{stdio:'inherit'});
  assert.equal(res.status,0,'Dropbox download failed');
 }else if(stage==='prepare'){prepare(r,input);writeFileSync(path,JSON.stringify(r,null,2)+'\n');}
 else if(stage==='needs-optimisation')console.log(Boolean(r.optimise||TACTICAL_VARIANTS[r.target]));
 else if(stage==='install'){assert.ok(!r.optimise&&!TACTICAL_VARIANTS[r.target],'Existing tactical variant: use the automated preparation workflow to regenerate it safely');prepare(r,input);recordImport(r);}
 else if(stage==='finalize'){
  finalize(r);
  if(transfer){
   const hull='shared/ships/minbari/minbari-blue-dwarf-v1-4-r1.mjs',bundle='ship-imports/minbari-blue-dwarf-v1-4-r1/ship.json';
   const config={mapSize:9,mapScale:0.5,mapRotation:[0,0,0],previewSize:28,previewRotation:[0,0,0]};
   const runtime=readFileSync(hull,'utf8');assert.ok(runtime.includes(' "modelDeferred": true,'));
   writeFileSync(hull,runtime.replace(' "modelDeferred": true,',' "modelUrl": '+JSON.stringify(r.target)+',\n "modelFormat": "glb-gzip",\n "modelConfig": '+JSON.stringify(config)+','));
   const source=readFileSync(bundle,'utf8');assert.ok(source.includes('  "modelDeferred": true,'));
   writeFileSync(bundle,source.replace('  "modelDeferred": true,','  "modelUrl": '+JSON.stringify(r.target)+',\n  "modelFormat": "glb-gzip",\n  "reuseModel": true,\n  "modelConfig": '+JSON.stringify(config)+','));
   const git=args=>assert.equal(spawnSync('git',args,{stdio:'inherit'}).status,0,'Git staging failed');
   git(['add','--',hull,bundle]);
   git(['rm','-r','--','.model-transfer']);
   git(['fetch','--no-tags','--depth=1','origin','fd1e06e21143eb6aa54d116d9c529853df8d21a8']);
   git(['restore','--source=fd1e06e21143eb6aa54d116d9c529853df8d21a8','--staged','--worktree','--','scripts/replace-model.mjs']);
  }
 }
 else throw Error('Use install REQUEST LOCAL_FILE, download, prepare or finalize');
}
