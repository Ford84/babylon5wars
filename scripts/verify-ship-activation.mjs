import {priorModelHashAllowed} from './model-import-review.mjs';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {IMPORTED_SHIP_DEFINITIONS,IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {activationEvidenceProblems} from '../shared/ship-activation.mjs';
import {shipCapabilityReport} from './ship-capability-report.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
import {LEGACY_IMPORTED_IDS,registryProblems} from '../shared/ship-activation-registry.mjs';
export {LEGACY_IMPORTED_IDS};
const hash=v=>createHash('sha256').update(v).digest('hex');
const stable=v=>Array.isArray(v)?v.map(stable):v!==null&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
export function sourceReviewFingerprint(record){
 // Model changes do not change the printed SCS or its mechanics.
 const {modelUrl,modelFormat,modelConfig,modelDeferred,mapToken,reuseModel,...source}=record;
 return reviewFingerprint({...source,weapons:source.weapons.map(w=>({id:w.id,mounts:w.mounts,...(w.technologyOrigin?{technologyOrigin:w.technologyOrigin}:{})}))});
}
export function reviewFingerprint(record){
 const {activationEvidence,verification,selectable,automaticCombatReady,completeForAutomaticCombat,...payload}=record;
 return hash(JSON.stringify(stable(payload)));
}
export async function verifyActivation(record,{repositoryRoot=root,existing=HULL_PROFILES}={}){
 if(LEGACY_IMPORTED_IDS.includes(record.id)&&record.importContractVersion!==2)return [];
 if(record.importContractVersion!==2)return ['New imported hull must retain importContractVersion 2'];
 if(!record.selectable&&!record.automaticCombatReady)return [];
 const issues=activationEvidenceProblems(record);
 if(record.selectable!==true||record.automaticCombatReady!==true)issues.push('Activation flags must agree');
 if(record.schemaVersion!==2)issues.push('A versioned v2 source record is required for activation');
 const {activationEvidence,importContractVersion,verification,completeForAutomaticCombat,...raw}=record;
 const coverage=shipCapabilityReport({...raw,selectable:false,automaticCombatReady:false},{existing});
 issues.push(...coverage.activation.blockers.map(x=>x.path+': '+x.message));
 const sourceOnly=activationEvidence?.approvalMode==='source-reviewed';
 if(activationEvidence?.recordSha256!==(sourceOnly?sourceReviewFingerprint(record):reviewFingerprint(record)))issues.push('Reviewed record fingerprint does not match');
 const assets={schematic:record.scsImage,editable:record.id==='civilian-freedom-station-2258'?'/images/civilian-freedom-station-2258-live.svg':record.scsImage?.replace(/-v\d+-schematic\.svg$/,'-live.svg'),...(!sourceOnly&&record.modelUrl?{model:record.modelUrl}:{})};
 for(const [key,url] of Object.entries(assets)){
  if(typeof url!=='string'||!/^\/(images|models)\/[a-z0-9/.-]+$/.test(url)||url.includes('..')){issues.push('Invalid reviewed asset '+key);continue;}
  try{const current=hash(await readFile(resolve(repositoryRoot,'public'+url)));if(activationEvidence?.assets?.[key]!==current&&!(key==='model'&&priorModelHashAllowed(url,activationEvidence?.assets?.model,current)))issues.push('Reviewed asset fingerprint differs: '+key);}catch(e){issues.push('Missing reviewed asset '+key);}
 }
 return issues;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const issues=registryProblems(IMPORTED_SHIP_DEFINITIONS).map(message=>({id:'activation-registry',message}));
 for(const h of IMPORTED_SHIP_SOURCES)for(const message of await verifyActivation(h))issues.push({id:h.id,message});
 console.log(JSON.stringify({imported:IMPORTED_SHIP_SOURCES.length,issues},null,2));
 if(issues.length)process.exitCode=1;
}
