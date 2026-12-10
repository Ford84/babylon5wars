import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import data from '../shared/model-imports.json' with {type:'json'};
import {shipRaceId} from '../shared/ship-races.mjs';
import {SHOWCASE_MODELS,PREPARED_SHIP_MODELS} from '../shared/ship-assets.mjs';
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
 for(const m of before.models)if(!byId.has(m.id))assert.deepEqual(after.models.find(x=>x.id===m.id),m,'Existing model registration changed without a verified rename');
 for(const url of Object.keys(before.imports))assert.ok(Object.hasOwn(after.imports,url)||movedFrom.has(url),'Do not discard model history: '+url);
 return {movedFrom,movedTo};
}
export function verifyModelImports(base){
 assert.equal(data.version,1);
 assert.equal(new Set(data.models.map(m=>m.id)).size,data.models.length);
 for(const [url,e] of Object.entries(data.imports)){
  assert.match(url,/^\/models\/(?!tactical\/|compressed\/|gpu-candidates\/)[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.glb\.gz$/);
  assert.match(e.sourceSha256,hashPattern);assert.ok(Array.isArray(e.previousHashes)&&e.previousHashes.every(h=>hashPattern.test(h)));
  assert.equal(sha(readFileSync(resolve(root,'public'+url))),e.sourceSha256,url);
  assert.match(e.inputSha256,hashPattern);assert.ok([...SHOWCASE_MODELS,...PREPARED_SHIP_MODELS].some(m=>m.url===url&&m.format==='glb-gzip'),'Receipt must identify a registered original model: '+url);
 }
 for(const m of data.models){assert.ok(data.imports[m.url]);assert.ok(m.sheetPending&&m.format==='glb-gzip'&&shipRaceId(m));assert.ok(PREPARED_SHIP_MODELS.some(v=>v.id===m.id&&v.url===m.url)||SHOWCASE_MODELS.some(v=>v.url===m.url),m.id);}
 if(!base)return;
 const before=registryAt(base);
 const {movedFrom,movedTo}=verifyRegistryRenames(before,data);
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
