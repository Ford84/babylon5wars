import {reviewedPlanetKillerProfile,planetKillerSpecialMount} from '../shared/planet-killer-source-layout.mjs';
import {needsDevelopment,validateDevelopmentSource,developmentFiles,developmentPlan,refreshDevelopment,refreshAllDevelopment} from './ship-development.mjs';
import {shipCapabilityReport} from './ship-capability-report.mjs';
import {validateImportVersion} from './ship-import-schema.mjs';
import {appendImportedShips} from './write-imported-ships.mjs';
import {readFile,open,unlink,mkdir,access,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {sourceReviewFingerprint} from './verify-ship-activation.mjs';
import {resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {canReuseShipModel} from '../shared/ship-assets.mjs';
import {shipWeapon,WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {validateAssetBytes} from './audit-assets.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export function prepareShipData(input,existing=HULL_PROFILES){
 const schema=validateImportVersion(input);
 if(!schema.valid)throw Error('Ship import schema: '+JSON.stringify(schema.issues));
 const ship=structuredClone(input);
 if(!ship||typeof ship!=='object'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(ship.id||''))throw Error('Invalid ship ID');
 if(existing.some(h=>h.id===ship.id))throw Error('Duplicate ship ID: '+ship.id);
 if(ship.selectable!==false||ship.automaticCombatReady!==false)throw Error('Input flags must remain disabled until source review is complete');
 if(!Array.isArray(ship.weapons))throw Error('Missing weapon list');
 ship.weapons=ship.weapons.map(w=>{
  if(!(w.id==='planet-cracker-beam'&&reviewedPlanetKillerProfile(ship))&&(!Object.hasOwn(WEAPON_CATALOG,w.id)||!WEAPON_CATALOG[w.id].firingOptions))throw Error('Unsupported ship weapon: '+w.id);
  if(Object.keys(w).some(k=>!['id','mounts','technologyOrigin'].includes(k)))throw Error('Weapon imports accept only id, mounts and reviewed technology origin; review special installations separately');
  return shipWeapon(w.id,w.mounts,w.technologyOrigin?{technologyOrigin:w.technologyOrigin}:{});
 });
 if(ship.sourceMechanics?.length&&developmentPlan(input,{existing}).items.some(i=>i.status==='implementation-required'))throw Error('Unsupported source mechanics; use development import');
 const audit=validateShipRecord(ship);
 if(!audit.valid||audit.warnings.length)throw Error(JSON.stringify(audit));
 for(const s of ship.scs.systems)for(const b of s.damageBoxes)if(b.rect[0]<0||b.rect[1]<0||b.rect[2]>612||b.rect[3]>792)throw Error('Damage rectangle outside SCS: '+s.id);
 if(!/^\/images\/[a-z0-9-]+-v\d+-schematic\.svg$/.test(ship.scsImage||''))throw Error('Invalid schematic path');
 delete ship.$schema; // Editor metadata is not runtime data.
 delete ship.activationEvidence;
 return {...ship,importContractVersion:2,verification:{...audit,sourceReviewed:false,readyForCombat:false}};
}
export function prepareShip(input,existing=HULL_PROFILES){
 const ship=prepareShipData(input,existing);
 return validateShipModel(ship,existing);
}
function validateShipModel(ship,existing){
 if(ship.modelDeferred===true){if(ship.modelUrl||ship.modelFormat||ship.reuseModel||ship.mapToken)throw Error('Deferred model cannot also specify an asset or token');return ship;}
 if(ship.reuseModel===true&&!canReuseShipModel(ship,existing))throw Error('Reuse requires a registered model path and format with matching faction and versioned hull family, or a declared registered parent/refit');
 if(!ship.modelUrl&&!ship.modelFormat&&!ship.reuseModel)return ship; // Generic counter; no model needed.
 if((!/^\/models\/ships\/[a-z0-9-]+\.glb\.gz$/.test(ship.modelUrl||'')&&!(ship.reuseModel===true&&ship.modelUrl==='/models/vorchan/centauri-vorchan-textured.glb.gz'))||ship.modelFormat!=='glb-gzip')throw Error('Expected textured GLB gzip model path');
 for(const k of ['mapSize','previewSize'])if(!Number.isFinite(ship.modelConfig?.[k])||ship.modelConfig[k]<=0)throw Error('Invalid '+k);
 for(const k of ['mapRotation','previewRotation'])if(!Array.isArray(ship.modelConfig?.[k])||ship.modelConfig[k].length!==3||!ship.modelConfig[k].every(Number.isFinite))throw Error('Invalid '+k);
 return ship;
}
// All registration paths share the same asset plan, exclusive writes and rollback.
export async function planShipAssets(ship,{repositoryRoot=root,sourceFor,developmentDirectory}){
 const live=ship.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg');
 const assets=[[ship.scsImage,'svg'],[live,'svg'],...(ship.modelUrl?[[ship.modelUrl,'glb-gzip']]:[])],plan=[];
 for(const [url,format] of assets){
  const dest=resolve(repositoryRoot,'public'+url),reuse=ship.reuseModel===true&&url===ship.modelUrl;
  const from=await sourceFor(url,{reuse}),bytes=reuse?await readFile(dest):await readFile(from);
  if(reuse&&from){try{const supplied=await readFile(from);if(!supplied.equals(bytes))throw Error('Supplied reuse asset differs from registered model: '+url);}catch(e){if(e.code!=='ENOENT')throw e;}}
  if(!reuse)await assertNewDestination(developmentDirectory?resolve(developmentDirectory,basename(dest)):dest);
  validateAssetBytes(bytes,format);
  if(format==='svg'){
   const svg=bytes.toString('utf8');
   if(!/viewBox=["']0(?:\.0+)? 0(?:\.0+)? 612(?:\.0+)? 792(?:\.0+)?["']/.test(svg))throw Error('Invalid SCS coordinates: '+url);
   if(url===live&&!/<text(?:\s|>)/.test(svg))throw Error('Editable SCS missing text');
  }
  if(!reuse)plan.push({dest,bytes});
 }
 return {assets:assets.map(([url])=>url),plan};
}
export async function assertNewDestination(dest){try{await access(dest);throw Error('Destination already exists: '+dest);}catch(e){if(e.code!=='ENOENT')throw e;}}
export async function planExtraCopy(from,dest){await assertNewDestination(dest);return {dest,bytes:await readFile(from)};}
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
// Source review is an inspection declaration, not a simulated test result.
// The original PDF remains local; its digest is verified before registration.
export async function readReviewedSource(ship,directory,plan,{apply=false}={}){
 if(ship.schemaVersion!==2)throw Error('Reviewed imports require schemaVersion 2');
 const file=resolve(directory,'source-review.json');let review;
 try{review=JSON.parse(await readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT'&&!apply)return null;if(e.code==='ENOENT')throw Error('Compare the original SCS with ship.json and both SVGs; then provide source-review.json');throw e;}
 if(typeof review.sourceReview!=='string'||!review.sourceReview.trim()||review.sourceSha256!==ship.source?.sha256)throw Error('Review must describe the actual source comparison and identify the original PDF digest');
 let geometryReviewSha256;
 if(ship.geometryProvenance?.mode==='custom-conversion'){
  const g=ship.geometryProvenance;
  if(ship.source?.classification!=='custom'||g.reviewStatus!=='reviewed'||!g.reviewReference||
     basename(g.reviewReference)!==g.reviewReference||!review.geometryReviewSha256)
   throw Error('Custom conversion requires a reviewed geometry report and its SHA-256');
  const bytes=await readFile(resolve(directory,g.reviewReference));
  geometryReviewSha256=sha(bytes);
  if(geometryReviewSha256!==review.geometryReviewSha256)throw Error('Custom geometry review digest differs');
  const receipt=JSON.parse(bytes);
  if(receipt.hullId!==ship.id||receipt.sourceClassification!=='custom'||receipt.sources?.rpg?.sha256!==ship.source.sha256||
     !isDeepStrictEqual(receipt.geometryDigests,{parentId:g.parentId,systemDigests:g.systemDigests,routingDigest:g.routingDigest,diagramDigest:g.diagramDigest,mountDigest:g.mountDigest}))
   throw Error('Custom geometry review does not match this source and geometry');
 }
 const pdf=await readFile(resolve(directory,'source.pdf'));
 if(pdf.subarray(0,5).toString()!=='%PDF-'||sha(pdf)!==ship.source.sha256)throw Error('Original source.pdf differs from recorded SCS digest');
 const editable=ship.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg');
 const assetHash=url=>{const found=plan.find(p=>basename(p.dest)===basename(url));if(!found)throw Error('Missing reviewed sheet '+url);return sha(found.bytes);};
 return {approvalMode:'source-reviewed',hullId:ship.id,dataRevision:ship.dataRevision,sourceSha256:ship.source.sha256,sourceReview:review.sourceReview.trim(),recordSha256:sourceReviewFingerprint(ship),...(geometryReviewSha256?{geometryReviewSha256}:{}),assets:{schematic:assetHash(ship.scsImage),editable:assetHash(editable)}};
}
async function reviewUpdates(repositoryRoot,reviews){
 if(!reviews.length)return [];
 const manifest=resolve(repositoryRoot,'shared/ship-activations.json'),evidence=resolve(repositoryRoot,'shared/ship-acceptance-evidence.json');
 const beforeManifest=await readFile(manifest),beforeEvidence=await readFile(evidence),m=JSON.parse(beforeManifest),e=JSON.parse(beforeEvidence);
 if(m.version!==1||e.version!==1||!Array.isArray(m.enabled)||!e.records)throw Error('Invalid existing availability registry');
 for(const r of reviews){if(m.enabled.includes(r.hullId)||Object.hasOwn(e.records,r.hullId))throw Error('Review already exists: '+r.hullId);m.enabled.push(r.hullId);e.records[r.hullId]=r;}
 m.enabled.sort();
 return [[evidence,beforeEvidence,e],[manifest,beforeManifest,m]].map(([dest,before,value])=>({dest,before,bytes:Buffer.from(JSON.stringify(value,null,2)+'\n')}));
}
export async function commitShipImport(repositoryRoot,records,plan,{paths,reviews=[]}={}){
 if(new Set(plan.map(x=>x.dest)).size!==plan.length)throw Error('Duplicate import destination');
 const created=[],updated=[];
 const updates=await reviewUpdates(repositoryRoot,reviews);
 try{
  for(const {dest,bytes} of plan){
   await mkdir(dirname(dest),{recursive:true});
   const file=await open(dest,'wx');created.push(dest);
   try{await file.writeFile(bytes);}finally{await file.close();}
  }
  for(const u of updates){
   if(!(await readFile(u.dest)).equals(u.before))throw Error('Concurrent registry edit: '+u.dest);
   const tmp=u.dest+'.import-new';await writeFile(tmp,u.bytes,{flag:'wx'});
   try{await rename(tmp,u.dest);}catch(e){await unlink(tmp).catch(()=>{});throw e;}
   updated.push(u);
  }
  const clean=records.map(({reuseModel,...record})=>record);
  if(clean.length)await appendImportedShips(repositoryRoot,clean,paths?{paths}:{});
 }catch(error){
  for(const u of updated.reverse())await writeFile(u.dest,u.before);
  for(const dest of created.reverse())await unlink(dest).catch(()=>{});
  throw error;
 }
}
async function planDevelopmentBundle(raw,directory,{repositoryRoot,existing}){
 validateDevelopmentSource(raw,existing);validateShipModel(raw,existing);
 const pending=resolve(repositoryRoot,'ship-imports-pending',raw.id);
 const {assets,plan}=await planShipAssets(raw,{repositoryRoot,sourceFor:url=>resolve(directory,basename(url)),developmentDirectory:pending});
 const files=developmentFiles(raw,await readFile(resolve(directory,'ship.json')),plan,pending,{existing});
 for(const file of files)await assertNewDestination(file.dest);
 return {files,report:{id:raw.id,registered:false,selectable:false,development:true,assets,preview:resolve(pending,'preview.html'),implementationPlan:developmentPlan(raw,{existing})}};
}
export async function importShip(directory,{apply=false,repositoryRoot=root,existing=HULL_PROFILES,paths,development=false}={}){
 const raw=JSON.parse(await readFile(resolve(directory,'ship.json'),'utf8'));
 if(development||needsDevelopment(raw,{existing})){const pending=await planDevelopmentBundle(raw,directory,{repositoryRoot,existing});if(apply)await commitShipImport(repositoryRoot,[],pending.files,{paths});return {...pending.report,applied:apply};}
 const ship=prepareShip(raw,existing),coverage=shipCapabilityReport(raw,{existing});
 if(coverage.activation.blockers.length)throw Error('Unresolved source or mechanics: '+JSON.stringify(coverage.activation.blockers));
 const {assets,plan}=await planShipAssets(ship,{repositoryRoot,sourceFor:url=>resolve(directory,basename(url))});
 // Preserve the exact source JSON in the repository, not a reconstruction from
 // the expanded runtime weapons. Source extras can be retained independently.
 const archive=resolve(repositoryRoot,'ship-imports',ship.id,'ship.json');
 if(resolve(directory,'ship.json')!==archive)plan.push(await planExtraCopy(resolve(directory,'ship.json'),archive));
 const review=await readReviewedSource(ship,directory,plan,{apply});
 if(apply)await commitShipImport(repositoryRoot,[ship],plan,{paths,reviews:[review]});
 return {id:ship.id,applied:apply,registered:apply,selectable:apply,ready:!!review,assets,modelStatus:ship.reuseModel===true?'reused':ship.modelDeferred===true?'deferred':ship.modelUrl?'validated':'token',nextStep:review?'Import registers and enables the reviewed ship in one operation.':'Double-check source data, rules and SVG; add source-review.json and source.pdf, then use --apply.',mechanics:'supported',reviewNotes:coverage.findings.filter(f=>f.status==='unverified'&&f.capability!=='assets')};
}
export async function importShipBatch(directory,{apply=false,repositoryRoot=root,existing=HULL_PROFILES,paths,development=false}={}){
 const {readdir}=await import('node:fs/promises');
 const records=[],plan=[],reports=[],reviews=[];
 for(const entry of (await readdir(directory,{withFileTypes:true})).filter(x=>x.isDirectory()).sort((a,b)=>a.name.localeCompare(b.name))){
  const folder=resolve(directory,entry.name),file=resolve(folder,'ship.json');
  let raw;try{raw=JSON.parse(await readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT')continue;throw e;}
  const prior=[...existing,...records];
  if(development||needsDevelopment(raw,{existing:prior})){const pending=await planDevelopmentBundle(raw,folder,{repositoryRoot,existing:prior});plan.push(...pending.files);reports.push(pending.report);continue;}
  const ship=prepareShip(raw,prior),coverage=shipCapabilityReport(raw,{existing:prior});
  if(coverage.activation.blockers.length)throw Error('Unresolved source or mechanics: '+JSON.stringify(coverage.activation.blockers));
  const prepared=await planShipAssets(ship,{repositoryRoot,sourceFor:url=>resolve(folder,basename(url))});
  plan.push(...prepared.plan);
  const archive=resolve(repositoryRoot,'ship-imports',ship.id,'ship.json');
  if(file!==archive)plan.push(await planExtraCopy(file,archive));
  const review=await readReviewedSource(ship,folder,prepared.plan,{apply});
  if(review)reviews.push(review);
  records.push(ship);reports.push({id:ship.id,ready:!!review,selectable:apply,assets:prepared.assets,mechanics:'supported'});
 }
 if(!reports.length)throw Error('No ship bundles found');
 if(new Set(plan.map(x=>x.dest)).size!==plan.length)throw Error('Duplicate import destination');
 if(apply)await commitShipImport(repositoryRoot,records,plan,{paths,reviews});
 return {applied:apply,registered:apply?records.length:0,ready:reviews.length,development:reports.filter(r=>r.development).length,enabled:apply?reviews.length:0,nextStep:'Review each ready source bundle and apply once; unsupported mechanics stay in development.',reports};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const arg=process.argv[2],apply=process.argv.includes('--apply');if(arg==='--prepare'){const {runSourcePreparation}=await import('./prepare-scs.mjs');process.exitCode=runSourcePreparation(process.argv.slice(3));}else if(arg==='--reconstruct'||arg==='--plan-refits'){if(apply)throw Error('Historical planning/reconstruction is draft-only');const {spawnSync}=await import('node:child_process');const result=spawnSync(process.env.PYTHON||'python3',[fileURLToPath(new URL('./import-scs.py',import.meta.url)),arg,...process.argv.slice(3)],{stdio:'inherit'});if(result.error)throw result.error;process.exitCode=result.status??1;}else if(arg==='--audit'){const {runSourceAudit}=await import('./audit-scs.mjs');process.exitCode=runSourceAudit(process.argv.slice(3));}else{if(!arg)throw Error('Usage: node scripts/import-ship.mjs <bundle-directory> [--batch] [--development] [--apply] | --refresh-all [--apply] | <pending-directory> --refresh [--apply]');const result=arg==='--refresh-all'?await refreshAllDevelopment({apply}):process.argv.includes('--refresh')?await refreshDevelopment(arg,{apply}):await (process.argv.includes('--batch')?importShipBatch:importShip)(arg,{apply,development:process.argv.includes('--development')});console.log(JSON.stringify(result,null,2));}}catch(e){console.error(e.message);process.exitCode=1}
}
