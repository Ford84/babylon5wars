import {readdir,readFile,writeFile,mkdtemp,mkdir,rm} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {validateShipSchema} from './ship-import-schema.mjs';
import {shipCapabilityReport} from './ship-capability-report.mjs';
import {serializeImportedShipRecord} from '../shared/imported-ship-serialization.mjs';
const root=fileURLToPath(new URL('../ship-imports/',import.meta.url));
// Only import/release metadata may differ. Mechanics, geometry and asset paths
// are compared exactly, including missing/added fields; never overwrite them.
const metadata=new Set(['$schema','schemaVersion','importContractVersion','activationEvidence','verification','selectable','automaticCombatReady','completeForAutomaticCombat','supportedScenarios','reuseModel']);
export function comparableHull(h){return Object.fromEntries(Object.entries(h).filter(([k])=>!metadata.has(k)).map(([k,v])=>[k,k==='weapons'?v.map(w=>({id:w.id,mounts:w.mounts})):v]));}
export function bundleDifferences(source,runtime){
 // Compare the preserved printed record, not the explicitly derived game policy.
 const {historicalReactorRefit:refit,...printed}=runtime;
 if(refit)printed.extraPower=refit.sourceExtraPower;
 const a=comparableHull(source),b=comparableHull(printed);
 return [...new Set([...Object.keys(a),...Object.keys(b)])].sort().filter(k=>!isDeepStrictEqual(a[k],b[k])).map(k=>({field:k,status:!Object.hasOwn(a,k)?'runtime-only':!Object.hasOwn(b,k)?'archive-only':'changed'}));
}
export function migrationCandidate(raw,runtime){
 const candidate={...raw,schemaVersion:2};
 const schema=validateShipSchema(candidate),differences=runtime?bundleDifferences(raw,runtime):[{field:'id',status:'unregistered'}];
 // Serializer must preserve all source data (apart from documented weapon expansion).
 const roundTrip=serializeImportedShipRecord(candidate);
 return {candidate,schema,differences,serializable:roundTrip.files.length===2,eligible:schema.valid&&differences.length===0};
}
// These additions were identified by the 22-bundle audit. They are copied
// from existing approved runtime records, never inferred from the source PDF.
// Anything changed or removed, or a new runtime-only field, requires review.
export const REVIEWED_RUNTIME_ADDITIONS=Object.freeze(['mapToken','modelDeferred','modelFormat','modelUrl','modelConfig','testingStatus','assaultShip','marineComplement']);
export function reconcileArchive(raw,runtime){
 if(!runtime)throw Error('Unregistered archive '+raw.id);
 const differences=bundleDifferences(raw,runtime);
 if(differences.some(d=>d.status!=='runtime-only'||!(REVIEWED_RUNTIME_ADDITIONS.includes(d.field)||(raw.id==='centauri-emperors-transport-v2-2e-sf'&&d.field==='uniqueVessel'&&runtime.uniqueVessel===true))))throw Error('Unreviewed archive drift: '+JSON.stringify(differences));
 const additions=Object.fromEntries(differences.map(d=>[d.field,runtime[d.field]]));
 const candidate={...raw,...additions,schemaVersion:2};
 const result=validateShipSchema(candidate);
 if(!result.valid)throw Error('Cannot migrate '+raw.id+': '+JSON.stringify(result.issues));
 if(bundleDifferences(candidate,runtime).length)throw Error('Reconciled record differs from runtime '+raw.id);
 return {candidate,additions,differences};
}
export async function verifySerializedRoundTrip(record){
 const temp=await mkdtemp(resolve(tmpdir(),'b5w-roundtrip-'));
 try{
  const generated=serializeImportedShipRecord(record);
  for(const f of generated.files){const path=resolve(temp,f.path);await mkdir(dirname(path),{recursive:true});await writeFile(path,f.content);}
  const restored=(await import(pathToFileURL(resolve(temp,generated.path)).href)).default;
  return isDeepStrictEqual(comparableHull(record),comparableHull(restored));
 }finally{await rm(temp,{recursive:true,force:true});}
}
export async function auditShipBundles(directory=root,{profiles=HULL_PROFILES}={}){
 const results=[];
 for(const d of (await readdir(directory,{withFileTypes:true})).filter(d=>d.isDirectory()).sort((a,b)=>a.name.localeCompare(b.name))){
  const path=resolve(directory,d.name,'ship.json');let raw;
  try{raw=JSON.parse(await readFile(path,'utf8'));}catch(e){if(e.code==='ENOENT')continue;throw e;}
  const runtime=profiles.find(h=>h.id===raw.id),m=migrationCandidate(raw,runtime),capability=shipCapabilityReport(m.candidate,{existing:profiles}),roundTrip=await verifySerializedRoundTrip(m.candidate);
  results.push({bundle:d.name,id:raw.id,schemaVersion:raw.schemaVersion??'legacy-unversioned',schemaValid:m.schema.valid,schemaIssues:m.schema.issues,differences:m.differences,roundTrip,eligible:m.eligible&&roundTrip,capabilities:capability.counts,blockers:capability.activation.blockers.map(x=>({path:x.path,message:x.message}))});
 }
 return results;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const results=await auditShipBundles();
 if(process.argv.includes('--migration-plan')){
  for(const r of results){const raw=JSON.parse(await readFile(resolve(root,r.bundle,'ship.json'),'utf8')),runtime=HULL_PROFILES.find(h=>h.id===raw.id);const m=reconcileArchive(raw,runtime);if(!await verifySerializedRoundTrip(m.candidate))throw Error('Round trip failed '+r.bundle);console.log('MIGRATION '+JSON.stringify({bundle:r.bundle,additions:m.additions}));}
 }else if(process.argv.includes('--json'))console.log(JSON.stringify(results,null,2));
 else for(const r of results)console.log('BUNDLE',r.bundle,'schema='+r.schemaValid,'eligible='+r.eligible,'roundTrip='+r.roundTrip,'diff='+r.differences.map(x=>x.field+':'+x.status).join(','),'issues='+r.schemaIssues.map(x=>x.path+':'+x.message).join(';'));
 console.error('Audited '+results.length+' archives; '+results.filter(x=>x.eligible).length+' exact migration candidates; '+results.filter(x=>!x.eligible).length+' held for review.');
}
