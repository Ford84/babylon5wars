import {createHash} from 'node:crypto';
import {readFile,writeFile,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {IMPORTED_SHIP_DEFINITIONS} from '../shared/imported-ships.mjs';
import {activationManifest,acceptanceEvidence,projectImportedActivation,registryProblems} from '../shared/ship-activation-registry.mjs';
import {verifyActivation,reviewFingerprint,sourceReviewFingerprint} from './verify-ship-activation.mjs';
import {dependencyFingerprint,assertCleanDependencies,verifyRevisionBinding,git} from './acceptance-revision.mjs';
import {githubAcceptance} from './ship-acceptance-ci.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const manifestPath='shared/ship-activations.json',evidencePath='shared/ship-acceptance-evidence.json';
const find=id=>{const h=IMPORTED_SHIP_DEFINITIONS.find(x=>x.id===id&&x.importContractVersion===2);if(!h)throw Error('Unknown v2 imported hull '+id);return h;};
const hash=async url=>{if(!/^\/(images|models)\/[a-z0-9/.-]+$/.test(url??'')||url.includes('..'))throw Error('Invalid asset path');return createHash('sha256').update(await readFile(resolve(root,'public'+url))).digest('hex');};
const save=async(path,data)=>{const dest=resolve(root,path),tmp=dest+'.tmp';await writeFile(tmp,JSON.stringify(data,null,2)+'\n',{flag:'wx'});await rename(tmp,dest);};
const requireReview=v=>typeof v==='string'&&v.trim().length>0;
export async function verifyPromotionEvidence(id,e,{authenticate=githubAcceptance}={}){
 const h=find(id);if(!Number.isSafeInteger(e?.revisionEvidence?.jobId)||e.revisionEvidence.jobId<1||!requireReview(e?.sourceReview)||!requireReview(e?.visualReview))throw Error('Explicit source and visual review required for '+id);
 verifyRevisionBinding(e.revisionEvidence);
 await authenticate({id,runId:e.revisionEvidence.runId,jobId:e.revisionEvidence.jobId,commit:e.revisionEvidence.testedCommit});
 const candidate=projectImportedActivation(h,{activations:{version:1,enabled:[id]},reviewed:{version:1,records:{[id]:e}}});
 if(!candidate.automaticCombatReady)throw Error('Activation gate rejected '+id);
 const issues=await verifyActivation(candidate);if(issues.length)throw Error(id+': '+issues.join('; '));return true;
}
// Prepare reviewed availability in the same PR as the source and assets.
// The record is a declaration of reviewed inputs; CI success is recorded by
// GitHub's required consolidated merge gate, never manufactured in JSON.
export async function verifyMergeGateEvidence(id,e){
 const h=find(id);
 if(e?.approvalMode==='source-reviewed'){
  const candidate=projectImportedActivation(h,{activations:{version:1,enabled:[id]},reviewed:{version:1,records:{[id]:e}}});
  if(!candidate.automaticCombatReady)throw Error('Source review rejected '+id);
  const issues=await verifyActivation(candidate);if(issues.length)throw Error(id+': '+issues.join('; '));return true;
 }
 if(e?.approvalMode!=='consolidated-merge-gate'||!requireReview(e.sourceReview)||!requireReview(e.visualReview))throw Error('Explicit source and visual review required for '+id);
 if(!h.modelUrl)throw Error('Dedicated textured model required for merge-gate acceptance');
 const candidate=projectImportedActivation(h,{activations:{version:1,enabled:[id]},reviewed:{version:1,records:{[id]:e}}});
 if(!candidate.automaticCombatReady)throw Error('Activation gate rejected '+id);
 const issues=await verifyActivation(candidate);if(issues.length)throw Error(id+': '+issues.join('; '));
 return true;
}
async function stage(id,options){
 const h=find(id),review=JSON.parse(await readFile(options.review,'utf8'));
 const original=await readFile(options.source);if(original.subarray(0,5).toString()!=='%PDF-'||createHash('sha256').update(original).digest('hex')!==h.source.sha256)throw Error('Original SCS differs from recorded source');
 if(!requireReview(review.sourceReview)||review.sourceSha256!==h.source.sha256)throw Error('Review JSON needs sourceReview and matching original sourceSha256');
 const editable=h.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg');if(editable===h.scsImage)throw Error('Distinct editable SCS required');
 const e={approvalMode:'source-reviewed',hullId:id,dataRevision:h.dataRevision,sourceSha256:h.source.sha256,sourceReview:review.sourceReview,recordSha256:sourceReviewFingerprint(h),assets:{schematic:await hash(h.scsImage),editable:await hash(editable)}};
 await verifyMergeGateEvidence(id,e);
 const reviewed={...acceptanceEvidence,records:{...acceptanceEvidence.records,[id]:e}};
 const activations={version:1,enabled:[...new Set([...activationManifest.enabled,id])].sort()};
 const issues=registryProblems(IMPORTED_SHIP_DEFINITIONS,{activations,reviewed});if(issues.length)throw Error(issues.join('; '));
 if(options.apply){await save(evidencePath,reviewed);try{await save(manifestPath,activations);}catch(error){await save(evidencePath,acceptanceEvidence);throw error;}}
 console.log(JSON.stringify({id,staged:!!options.apply,approvalMode:e.approvalMode,tests:'targeted import checks only; no separate acceptance run'},null,2));
}
async function accept(id,options){
 assertCleanDependencies();const h=find(id);if(activationManifest.enabled.includes(id))throw Error('Already enabled; use explicit re-review process for existing ships');
 const commit=options.commit,runId=Number(options.run),review=JSON.parse(await readFile(options.review,'utf8'));
 if(!requireReview(review.sourceReview)||!requireReview(review.visualReview))throw Error('Review JSON needs sourceReview and visualReview (actual inspection, not generated claims)');
 const binding={testedCommit:commit,dependencySha256:dependencyFingerprint(commit)};verifyRevisionBinding(binding);
 const actual=await githubAcceptance({id,runId,commit});Object.assign(binding,actual);
 const editable=h.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg');if(editable===h.scsImage)throw Error('Distinct editable SCS path required');if(!h.modelUrl)throw Error('Dedicated textured model required by current acceptance workflow');
 const reference='Ship revision acceptance run '+runId+', job '+actual.jobId+', commit '+commit;
 const e={hullId:id,dataRevision:h.dataRevision,sourceSha256:h.source.sha256,sourceReview:review.sourceReview,visualReview:review.visualReview,recordSha256:reviewFingerprint(h),assets:{schematic:await hash(h.scsImage),editable:await hash(editable),model:await hash(h.modelUrl)},rulesRegression:{result:'passed',reference},battleAcceptance:{result:'passed',reference},browserAcceptance:{result:'passed',reference},revisionEvidence:binding};
 await verifyPromotionEvidence(id,e);const next={...acceptanceEvidence,records:{...acceptanceEvidence.records,[id]:e}};if(options.apply)await save(evidencePath,next);console.log(JSON.stringify({id,accepted:true,written:!!options.apply,evidence:e},null,2));
}
async function activate(ids,options){
 assertCleanDependencies();if(!ids.length)throw Error('No eligible hulls requested');for(const id of ids){if(activationManifest.enabled.includes(id))throw Error('Already enabled '+id);await verifyPromotionEvidence(id,acceptanceEvidence.records[id]);}
 const next={version:1,enabled:[...new Set([...activationManifest.enabled,...ids])].sort()};const issues=registryProblems(IMPORTED_SHIP_DEFINITIONS,{activations:next,reviewed:acceptanceEvidence});if(issues.length)throw Error(issues.join('; '));if(options.apply)await save(manifestPath,next);console.log(JSON.stringify({enabled:ids,written:!!options.apply},null,2));
}
// Migration exception is anchored to the reviewed Minbari merge; its existing
// approvals must remain byte-for-byte equivalent and are verified separately.
const migrationBase='536904833c6f343754207d3a068cc93f1e18223a';
export async function verifyPromotionDiff(base){
 if(!/^[a-f0-9]{40}$/.test(base??''))throw Error('Exact base commit required');
 let previous,oldEvidence;try{previous=JSON.parse(git(['show',base+':'+manifestPath]));oldEvidence=JSON.parse(git(['show',base+':'+evidencePath]));}catch(error){if(base!==migrationBase)throw error;const oldDefinitions=git(['show',base+':shared/imported-ships.mjs']);const paths=[...oldDefinitions.matchAll(/import source\d+ from "(\.\/ships\/[^"\n]+)";/g)].map(m=>'shared/'+m[1].slice(2));const legacyEvidence={};for(const path of paths){const source=git(['show',base+':'+path]);const start=source.indexOf('"activationEvidence"');if(start<0)continue;const open=source.indexOf('{',start);let depth=0,quoted=false,escape=false;for(let i=open;i<source.length;i++){const c=source[i];if(quoted){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')quoted=false;continue;}if(c==='"')quoted=true;else if(c==='{')depth++;else if(c==='}'&&!--depth){const e=JSON.parse(source.slice(open,i+1));legacyEvidence[e.hullId]=e;break;}}}previous={enabled:Object.keys(legacyEvidence)};oldEvidence={records:legacyEvidence};if(JSON.stringify([...previous.enabled].sort())!==JSON.stringify([...activationManifest.enabled].sort()))throw Error('Migration must preserve the exact approved hull inventory');}
 const before=new Set(previous.enabled);for(const [id,e] of Object.entries(acceptanceEvidence.records))if(!oldEvidence.records[id]||JSON.stringify(oldEvidence.records[id])!==JSON.stringify(e)||activationManifest.enabled.includes(id)&&!before.has(id))await (['consolidated-merge-gate','source-reviewed'].includes(e.approvalMode)?verifyMergeGateEvidence(id,e):verifyPromotionEvidence(id,e));
 for(const id of activationManifest.enabled)if(!Object.hasOwn(acceptanceEvidence.records,id))throw Error('Missing evidence '+id);
 console.log('Changed review records validated; merge-gated records require the current PR tests. Historical approvals retained');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [cmd,...args]=process.argv.slice(2),options=Object.fromEntries(args.filter(x=>x.startsWith('--')).map(x=>{const [k,...v]=x.slice(2).split('=');return [k,v.length?v.join('='):true];}));const ids=args.filter(x=>!x.startsWith('--'));
 if(cmd==='stage'&&ids.length===1)await stage(ids[0],options);else if(cmd==='accept'&&ids.length===1)await accept(ids[0],options);else if(cmd==='activate')await activate(options.batch?Object.keys(acceptanceEvidence.records).filter(id=>!activationManifest.enabled.includes(id)):ids,options);else if(cmd==='verify'&&ids.length===1)await verifyPromotionDiff(ids[0]);else throw Error('stage ID --review=FILE --source=PDF [--apply]; accept ID --commit=SHA --run=ID --review=FILE [--apply]; activate ID... or --batch [--apply]; verify BASE_SHA');
}
