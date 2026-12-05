import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {activationEvidenceProblems} from '../shared/ship-activation.mjs';
import {shipCapabilityReport} from './ship-capability-report.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export const LEGACY_IMPORTED_IDS=Object.freeze(['centauri-centurion-v2-2e-sf','centauri-covran-v2-2e-sf','centauri-maximus-v2-2e-sf','centauri-altarian-v2-2e-sf','centauri-altarian-magnus-v2-2e-sf','centauri-darkner-v2-2e-sf','centauri-darmoti-v2-2e-sf','centauri-elutarian-v2-2e-sf','centauri-haven-v2-2e-sf','centauri-kutai-v2-2e-sf','centauri-octurion-v2-2e-sf','centauri-sulust-v2-2e-sf','centauri-vasachi-v2-2e-sf','centauri-kendari-v3-2e-wcr','centauri-kendari-v3-2e-wcr-1966','centauri-ventrus-v1-2e-v6','centauri-ventrus-v1-2e-v6-2007','centauri-amar-v2-2e-sf','centauri-balvarin-v2-2e-sf','centauri-balvarix-v2-2e-sf','centauri-decurion-v2-2e-sf']);
const hash=v=>createHash('sha256').update(v).digest('hex');
const stable=v=>Array.isArray(v)?v.map(stable):v!==null&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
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
 if(activationEvidence?.recordSha256!==reviewFingerprint(record))issues.push('Reviewed record fingerprint does not match');
 const assets={schematic:record.scsImage,editable:record.scsImage?.replace(/-v\d+-schematic\.svg$/,'-live.svg'),...(record.modelUrl?{model:record.modelUrl}:{})};
 for(const [key,url] of Object.entries(assets)){
  if(typeof url!=='string'||!/^\/(images|models)\/[a-z0-9/.-]+$/.test(url)||url.includes('..')){issues.push('Invalid reviewed asset '+key);continue;}
  try{if(activationEvidence?.assets?.[key]!==hash(await readFile(resolve(repositoryRoot,'public'+url))))issues.push('Reviewed asset fingerprint differs: '+key);}catch(e){issues.push('Missing reviewed asset '+key);}
 }
 return issues;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const issues=[];
 for(const h of IMPORTED_SHIP_SOURCES)for(const message of await verifyActivation(h))issues.push({id:h.id,message});
 console.log(JSON.stringify({imported:IMPORTED_SHIP_SOURCES.length,issues},null,2));
 if(issues.length)process.exitCode=1;
}
