// Full, read-only validation of the exact seven supplied faction archives.
// This is a source preparation diagnostic, not an import/activation operation.
import {readFileSync,writeFileSync,readdirSync,existsSync,realpathSync} from 'node:fs';
import {resolve,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {runSourcePreparation} from './prepare-scs.mjs';

const list=x=>Array.isArray(x)?x:[];
const sha=b=>createHash('sha256').update(b).digest('hex');
const readJson=p=>JSON.parse(readFileSync(p,'utf8'));
export const EXPECTED_ARCHIVES=Object.freeze(JSON.parse(readFileSync(new URL('./scs-archive-manifest.json',import.meta.url),'utf8')));
const key=r=>r.sha256+':'+r.page;
export function checkInventory(inventory,expected=EXPECTED_ARCHIVES){
 const errors=[];
 if(inventory.length!==expected.length)errors.push('Unexpected number of archives');
 for(const spec of expected){
  const rows=inventory.filter(x=>x.archive===spec.archive);
  if(rows.length!==1){errors.push('Missing or repeated archive: '+spec.archive);continue;}
  if(rows[0].sha256!==spec.sha256||rows[0].pdfs.length!==spec.count)errors.push('Archive hash or member count differs: '+spec.archive);
 }
 return errors;
}
export function validateArchiveResults(inventory,preparation,assembly,{profiles=HULL_PROFILES,fighterProfiles=FIGHTER_CATALOG,root=null}={}){
 const issues=[],bad=(message,source)=>issues.push({message,...(source?{source}: {})});
 const known=new Set(profiles.map(h=>h.source?.sha256).filter(Boolean));
 const knownFighters=new Map();
 for(const f of fighterProfiles)if(f.source?.sha256&&Number.isInteger(f.source.page)){
  const k=key(f.source);if(!knownFighters.has(k))knownFighters.set(k,[]);knownFighters.get(k).push(f.id);
 }
 const unique=new Map(),duplicates=[],factions=inventory.map(a=>({archive:a.archive,sha256:a.sha256,pdfs:a.pdfs.length,pages:0,uniqueSources:0,duplicateMembers:0,registered:0,shipDrafts:0,fighterOnlySources:0,layoutSources:0,fighterPages:0,shipCandidates:0,fighterCandidates:0,historicalConfigurations:0,identifiedSystems:0,unresolvedGroups:0,physicalDamageCells:0,assembledMounts:0,linkedCharts:0,conversionReviews:0}));
 const byArchive=new Map(factions.map(a=>[a.archive,a]));
 for(const archive of inventory)for(const row of archive.pdfs){
  const stats=byArchive.get(archive.archive);stats.pages+=row.pages;
  if(unique.has(row.sha256)){duplicates.push(row);stats.duplicateMembers++;continue;}
  const route=!row.standard?'layout':row.fighterPages.length?'fighter':known.has(row.sha256)?'registered':'ship';
  unique.set(row.sha256,{...row,archive:archive.archive,route});stats.uniqueSources++;
  stats[({layout:'layoutSources',fighter:'fighterOnlySources',registered:'registered',ship:'shipDrafts'})[route]]++;
  stats.fighterPages+=row.fighterPages.length;
 }
 function checkRows(actual,expected,label,makeKey=x=>x.sha256){
  const seen=new Set();
  for(const row of list(actual)){
   const k=makeKey(row),expectedRow=expected.get(k);
   if(seen.has(k))bad('Repeated '+label,row.file);seen.add(k);
   if(!expectedRow||row.file!==expectedRow.file)bad('Unexpected '+label,row.file);
  }
  for(const [k,row] of expected)if(!seen.has(k))bad('Missing '+label,row.file);
 }
 const expectedRoute=route=>new Map([...unique].filter(([,r])=>r.route===route));
 const fighterPages=new Map([...unique.values()].flatMap(r=>r.fighterPages.map(page=>[r.sha256+':'+page,{...r,page}])));
 if(preparation.status!=='drafts-only')bad('Preparation is not draft-only');
 if(assembly.status!=='review-required'||assembly.registrationAllowed!==false||assembly.totals?.registrationAllowed!==0)bad('Assembly registration guard is absent');
 for(const row of list(preparation.errors))bad('Preparation error: '+row.reason,row.file);
 for(const row of list(assembly.errors))bad('Assembly error: '+row.reason,row.file);
 for(const row of list(assembly.preparationErrors))bad('Assembly reports preparation error: '+row.reason,row.file);
 checkRows(preparation.registered,expectedRoute('registered'),'registered source');
 checkRows(preparation.drafts,expectedRoute('ship'),'ship draft');
 checkRows(preparation.layoutReview,expectedRoute('layout'),'layout review');
 checkRows(preparation.fighterDrafts,fighterPages,'fighter draft',key);
 checkRows(preparation.duplicates,new Map(duplicates.map(r=>[r.file,r])),'duplicate member',r=>r.file);
 for(const d of list(preparation.duplicates))if(!duplicates.some(r=>r.file===d.file&&r.sha256===d.sha256))bad('Duplicate digest differs',d.file);
 checkRows(assembly.shipCandidates,expectedRoute('ship'),'assembled ship');
 checkRows(assembly.fighterCandidates,fighterPages,'assembled fighter',key);
 checkRows(assembly.layoutReview,expectedRoute('layout'),'assembled layout review');
 const histories=new Map();
 for(const row of list(preparation.historicalRefitReview)){
  if(histories.has(row.sha256)||!unique.has(row.sha256))bad('Repeated or unknown historical source',row.file);
  histories.set(row.sha256,row);
 }
 checkRows(assembly.historicalCandidates,histories,'assembled historical source');
 for(const row of list(preparation.registered)){
  const ids=profiles.filter(h=>h.source?.sha256===row.sha256).map(h=>h.id).sort();
  if(!isDeepStrictEqual([...list(row.ids)].sort(),ids))bad('Registered source IDs differ',row.file);
 }
 for(const row of list(preparation.fighterDrafts)){
  if(!isDeepStrictEqual([...list(row.registeredIds)].sort(),[...(knownFighters.get(key(row))??[])].sort()))bad('Registered fighter IDs differ',row.file);
 }
 for(const row of list(preparation.drafts)){
  const a=unique.get(row.sha256);if(a&&row.conversion==='review')byArchive.get(a.archive).conversionReviews++;
 }
 for(const row of list(assembly.shipCandidates)){
  const a=unique.get(row.sha256);if(!a)continue;const s=byArchive.get(a.archive),c=row.coverage??{};
  s.shipCandidates++;for(const k of ['identifiedSystems','unresolvedGroups','physicalDamageCells','assembledMounts','linkedCharts'])s[k]+=c[k]??0;
 }
 for(const row of list(assembly.fighterCandidates)){const a=unique.get(row.sha256);if(a)byArchive.get(a.archive).fighterCandidates++;}
 for(const row of list(assembly.historicalCandidates)){const a=unique.get(row.sha256);if(a)byArchive.get(a.archive).historicalConfigurations+=row.configurations??0;}
 // Inspect the actual written outputs, independently of their report counts.
 if(root!==null){
  root=realpathSync(root);
  function file(path){
   const actual=realpathSync(resolve(root,path)),rel=relative(root,actual);
   if(rel==='..'||rel.startsWith('..'+sep))throw Error('Output path escapes validation root');
   return actual;
  }
  function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){const p=resolve(dir,e.name);if(e.isSymbolicLink())bad('Unexpected symlink',relative(root,p));else if(e.isDirectory())walk(p);else if(['ship.json','source-review.json','ship-activations.json','ship-acceptance-evidence.json'].includes(e.name))bad('Forbidden registration output',relative(root,p));}}
  walk(root);
  const cached=new Set();
  function checkSource(row){if(!cached.has(row.sha256)){const bytes=readFileSync(file(row.sha256+'/source.pdf'));if(sha(bytes)!==row.sha256)throw Error('Preserved PDF differs from archive digest');cached.add(row.sha256);}}
  function inspect(row,kind,path){try{
   if(row.path!==path)throw Error('Unexpected candidate path');
   checkSource(row);
   const a=readJson(file(path));
   if(a.source?.sha256!==row.sha256||a.source.page!==(row.page??1))throw Error('Candidate source identity differs');
   if(a.registrationAllowed!==false||a.status!=='review-required')throw Error('Candidate registration guard is absent');
   if(kind==='historical'){
    if(!list(a.configurations).every(c=>c.registrationAllowed===false&&c.selectable===false&&c.automaticCombatReady===false))throw Error('Historical candidate is not disabled');
    if(a.configurations.length!==row.configurations)throw Error('Historical configuration count differs');
   }else{
    if(a.selectable!==false||a.automaticCombatReady!==false||a.candidate?.selectable!==false||a.candidate?.automaticCombatReady!==false)throw Error('Candidate is not disabled');
    if(!list(a.blockers).some(b=>b.code==='source-review'))throw Error('Independent source review blocker missing');
    if(list(a.candidate.scs?.systems).some(s=>s.verified!==false)||list(a.candidate.weaponMounts).some(m=>m.arc?.verified!==false))throw Error('Candidate certifies source geometry');
    if(!isDeepStrictEqual(a.coverage,row.coverage)||a.blockers.length!==row.blockers)throw Error('Candidate coverage or blocker count differs');
   }
   const dir=resolve(root,path,'..');
   for(const [name,artifact] of Object.entries(a.artifacts??{})){
    const bytes=readFileSync(file(relative(root,resolve(dir,artifact.file))));
    if(bytes.length!==artifact.bytes||sha(bytes)!==artifact.sha256)throw Error('Artifact fingerprint differs: '+name);
   }
  }catch(e){bad(kind+' candidate: '+e.message,row.file);}}
  for(const row of list(assembly.shipCandidates))inspect(row,'ship',row.sha256+'/bundle-candidate.json');
  for(const row of list(assembly.fighterCandidates))inspect(row,'fighter',row.sha256+'/fighter-page-'+row.page+'/fighter-bundle-candidate.json');
  for(const row of list(assembly.historicalCandidates))inspect(row,'historical',row.sha256+'/refit-bundle-candidates.json');
  for(const row of list(assembly.layoutReview)){try{checkSource(row);const a=readJson(file(row.sha256+'/layout-review.json'));if(a.status!=='layout-review'||a.sha256!==row.sha256||a.pages.length!==unique.get(row.sha256)?.pages)throw Error('Layout evidence differs');}catch(e){bad('Layout review: '+e.message,row.file);}}
 }
 const totals=Object.fromEntries(Object.keys(factions[0]??{}).filter(k=>typeof factions[0][k]==='number').map(k=>[k,factions.reduce((n,a)=>n+a[k],0)]));
 return {formatVersion:1,status:issues.length?'validation-failed':'validation-complete',registrationAllowed:false,sourceInventoryVerified:true,factions,totals,issues,registeredFighterAudits:list(preparation.registeredFighterAudit),registeredComponentAudits:list(preparation.registeredComponentAudit),registeredWeaponAudits:list(preparation.registeredWeaponAudit),registeredSectionAudits:list(preparation.registeredSectionAudit)};
}
export function validateArchives(archiveDirectory,outputDirectory){
 const paths=EXPECTED_ARCHIVES.map(a=>resolve(archiveDirectory,a.archive));
 if(existsSync(outputDirectory))throw Error('Validation output directory must be new');
 const r=spawnSync(process.env.PYTHON||'python3',[fileURLToPath(new URL('./scs-archive-inventory.py',import.meta.url)),...paths],{encoding:'utf8',maxBuffer:32*1024*1024});
 if(r.error)throw r.error;if(r.status!==0)throw Error(r.stderr||'Source inventory failed');
 const inventory=JSON.parse(r.stdout),errors=checkInventory(inventory);
 if(errors.length)throw Error(errors.join('; '));
 const output=resolve(outputDirectory);
 const exit=runSourcePreparation([...paths,'--output',output]);
 if(exit!==0)throw Error('Preparation/assembly failed; inspect the generated evidence reports');
 const prep=readJson(resolve(output,'preparation-report.json')),assembly=readJson(resolve(output,'bundle-assembly-report.json'));
 const result=validateArchiveResults(inventory,prep,assembly,{root:output});
 writeFileSync(resolve(output,'archive-validation-report.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
 writeFileSync(resolve(output,'archive-source-inventory.json'),JSON.stringify(inventory,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({status:result.status,totals:result.totals,issues:result.issues},null,2));
 return result;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length!==4)throw Error('Usage: node scripts/validate-scs-archives.mjs ARCHIVE_DIRECTORY NEW_OUTPUT_DIRECTORY');const result=validateArchives(process.argv[2],process.argv[3]);if(result.issues.length)process.exitCode=1;}
 catch(e){console.error(e.message);process.exitCode=1;}
}

// Stage 3: retain the offline importer kit for source-PDF registration when a local Git checkout is unavailable. No change to validator behaviour.
