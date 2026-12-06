import {needsDevelopment,validateDevelopmentSource,developmentFiles,developmentPlan,refreshDevelopment,refreshAllDevelopment} from './ship-development.mjs';
import {shipCapabilityReport} from './ship-capability-report.mjs';
import {validateImportVersion} from './ship-import-schema.mjs';
import {appendImportedShips} from './write-imported-ships.mjs';
import {readFile,open,unlink,mkdir,access} from 'node:fs/promises';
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
 if(ship.selectable!==false||ship.automaticCombatReady!==false)throw Error('New imports must remain disabled pending source and gameplay review');
 if(!Array.isArray(ship.weapons))throw Error('Missing weapon list');
 ship.weapons=ship.weapons.map(w=>{
  if(!Object.hasOwn(WEAPON_CATALOG,w.id)||!WEAPON_CATALOG[w.id].firingOptions)throw Error('Unsupported ship weapon: '+w.id);
  if(Object.keys(w).some(k=>!['id','mounts'].includes(k)))throw Error('Weapon imports accept only id and mounts; review special installations separately');
  return shipWeapon(w.id,w.mounts);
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
 if(ship.mapToken==='civilian-passenger-liner'&&!ship.modelUrl&&!ship.modelFormat){/* explicitly supported tactical counter */}else if((!/^\/models\/ships\/[a-z0-9-]+\.glb\.gz$/.test(ship.modelUrl||'')&&!(ship.reuseModel===true&&ship.modelUrl==='/models/vorchan/centauri-vorchan-textured.glb.gz'))||ship.modelFormat!=='glb-gzip')throw Error('Expected textured GLB gzip model path');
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
export async function commitShipImport(repositoryRoot,records,plan,{paths}={}){
 if(new Set(plan.map(x=>x.dest)).size!==plan.length)throw Error('Duplicate import destination');
 const created=[];
 try{
  for(const {dest,bytes} of plan){
   await mkdir(dirname(dest),{recursive:true});
   const file=await open(dest,'wx');created.push(dest);
   try{await file.writeFile(bytes);}finally{await file.close();}
  }
  const clean=records.map(({reuseModel,...record})=>record);
  if(clean.length)await appendImportedShips(repositoryRoot,clean,paths?{paths}:{});
 }catch(error){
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
 const {assets,plan}=await planShipAssets(ship,{repositoryRoot,sourceFor:url=>resolve(directory,basename(url))});
 // Preserve the exact source JSON in the repository, not a reconstruction from
 // the expanded runtime weapons. Source extras can be retained independently.
 const archive=resolve(repositoryRoot,'ship-imports',ship.id,'ship.json');
 plan.push(await planExtraCopy(resolve(directory,'ship.json'),archive));
 if(apply)await commitShipImport(repositoryRoot,[ship],plan,{paths});
 return {id:ship.id,applied:apply,selectable:false,assets,schemaVersion:ship.schemaVersion??'legacy-unversioned',modelStatus:ship.modelDeferred?'deferred':ship.reuseModel?'reused':ship.modelUrl?'validated':'token',verification:{structural:'passed',source:'unverified',gameplay:'unverified',activation:'disabled'},nextStep: 'After source and visual review, npm run stage:ship -- '+ship.id+' --review=FILE --apply; include in the same PR for one consolidated test run',coverage};
}
export async function importShipBatch(directory,{apply=false,repositoryRoot=root,existing=HULL_PROFILES,paths,development=false}={}){
 const {readdir}=await import('node:fs/promises');
 const records=[],plan=[],reports=[];
 for(const entry of (await readdir(directory,{withFileTypes:true})).filter(x=>x.isDirectory()).sort((a,b)=>a.name.localeCompare(b.name))){
  const folder=resolve(directory,entry.name),file=resolve(folder,'ship.json');
  let raw;try{raw=JSON.parse(await readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT')continue;throw e;}
  const prior=[...existing,...records];
  if(development||needsDevelopment(raw,{existing:prior})){const pending=await planDevelopmentBundle(raw,folder,{repositoryRoot,existing:prior});plan.push(...pending.files);reports.push(pending.report);continue;}
  const ship=prepareShip(raw,prior);
  const prepared=await planShipAssets(ship,{repositoryRoot,sourceFor:url=>resolve(folder,basename(url))});
  plan.push(...prepared.plan,await planExtraCopy(file,resolve(repositoryRoot,'ship-imports',ship.id,'ship.json')));
  records.push(ship);reports.push({id:ship.id,assets:prepared.assets,coverage:shipCapabilityReport(raw,{existing:prior})});
 }
 if(!reports.length)throw Error('No ship bundles found');
 if(new Set(plan.map(x=>x.dest)).size!==plan.length)throw Error('Duplicate import destination');
 if(apply)await commitShipImport(repositoryRoot,records,plan,{paths});
 return {applied:apply,registered:records.length,development:reports.filter(r=>r.development).length,enabled:0,nextStep:'Stage reviewed IDs with npm run stage:ship before opening the single import PR; do not merge a disabled candidate solely to run acceptance',reports};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const arg=process.argv[2],apply=process.argv.includes('--apply');if(!arg)throw Error('Usage: node scripts/import-ship.mjs <bundle-directory> [--batch] [--development] [--apply] | --refresh-all [--apply] | <pending-directory> --refresh [--apply]');const result=arg==='--refresh-all'?await refreshAllDevelopment({apply}):process.argv.includes('--refresh')?await refreshDevelopment(arg,{apply}):await (process.argv.includes('--batch')?importShipBatch:importShip)(arg,{apply,development:process.argv.includes('--development')});console.log(JSON.stringify(result,null,2));}catch(e){console.error(e.message);process.exitCode=1}
}
