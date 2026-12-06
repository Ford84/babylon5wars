// Replace a registered original and its dependent variants, never ship mechanics.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,mkdirSync,unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync,gzipSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {assetManifest,validateAssetBytes} from './audit-assets.mjs';
import {TACTICAL_VARIANTS} from '../shared/tactical-variant-manifest.mjs';
import {GPU_VARIANTS} from '../shared/gpu-variant-manifest.mjs';
const MAX=25*1024*1024, hash=b=>createHash('sha256').update(b).digest('hex');
const hex=/^[a-f0-9]{64}$/;
const sourcePattern=/^\/models\/(?!tactical\/|compressed\/|gpu-candidates\/)[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.glb\.gz$/i;
const local=url=>'public'+url;
export function validateRequest(r){
 assert.ok(r&&Object.getPrototypeOf(r)===Object.prototype);
 assert.match(r.target??'',sourcePattern,'Target must be an original GLB-gzip asset URL');
 assert.match(r.sha256??'',hex,'Expected input SHA-256 required');
 assert.match(r.previousSha256??'',hex,'Expected existing source SHA-256 required');
 const url=new URL(r.url);
 assert.ok(url.protocol==='https:'&&url.hostname==='www.dropbox.com'&&!url.port&&!url.username&&!url.password&&/^\/(?:scl\/fi\/[^/]+\/[^/]+|s\/[^/]+\/[^/]+)$/.test(url.pathname),'Use a public Dropbox file link');
 assert.ok(!url.hash);url.searchParams.set('dl','1');
 assert.equal(r.orientation,'existing','Align to existing asset facing before import');
 for(const key of ['attribution','licence'])assert.ok(typeof r[key]==='string'&&r[key].trim().length&&r[key].length<=500&&!/[\r\n]/.test(r[key]),'One-line '+key+' required');
 assert.equal(r.redistributionConfirmed,true,'Confirm redistribution rights before public import');
 return {...r,url:url.href};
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
 assert.ok(assetManifest().some(a=>a.url===r.target&&a.format==='glb-gzip'),'Target is not a registered original GLB asset');
 assert.ok(existsSync(local(r.target)),'Existing original missing');
}
function prepare(r,inputPath){
 registered(r);
 assert.equal(hash(readFileSync(local(r.target))),r.previousSha256,'Existing source changed since request');
 const input=readFileSync(inputPath);assert.equal(hash(input),r.sha256,'Downloaded bytes mismatch');
 const packed=packModel(input);assert.notEqual(hash(packed),r.previousSha256,'No model change');
 writeFileSync(local(r.target),packed);console.log(JSON.stringify({target:r.target,sha256:hash(packed),bytes:packed.length}));
}
function finalize(r){
 registered(r);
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
 console.log(JSON.stringify(info));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [stage,path,input]=process.argv.slice(2),r=validateRequest(JSON.parse(readFileSync(path,'utf8')));
 if(stage==='download'){
  const res=spawnSync('curl',['--fail','--location','--proto','=https','--proto-redir','=https','--max-time','180','--max-filesize',String(MAX),'--silent','--show-error','--output',input,r.url],{stdio:'inherit'});
  assert.equal(res.status,0,'Dropbox download failed');
 }else if(stage==='prepare')prepare(r,input);
 else if(stage==='finalize')finalize(r);
 else throw Error('Use download, prepare or finalize');
}
