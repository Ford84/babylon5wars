import {shipCapabilityReport} from './ship-capability-report.mjs';
import {validateImportVersion} from './ship-import-schema.mjs';
import {appendImportedShips} from './write-imported-ships.mjs';
import {readFile,open,unlink,mkdir,access} from 'node:fs/promises';
import {resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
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
 if(ship.modelDeferred===true){if(ship.modelUrl||ship.modelFormat||ship.reuseModel||ship.mapToken)throw Error('Deferred model cannot also specify an asset or token');return ship;}
 if(ship.reuseModel===true&&!existing.some(h=>h.modelUrl===ship.modelUrl&&(h.modelFormat??'glb-gzip')===ship.modelFormat))throw Error('Reuse requires a registered model path and format');
 if(ship.mapToken==='civilian-passenger-liner'&&!ship.modelUrl&&!ship.modelFormat){/* explicitly supported tactical counter */}else if(!/^\/models\/ships\/[a-z0-9-]+\.glb\.gz$/.test(ship.modelUrl||'')||ship.modelFormat!=='glb-gzip')throw Error('Expected textured GLB gzip model path');
 for(const k of ['mapSize','previewSize'])if(!Number.isFinite(ship.modelConfig?.[k])||ship.modelConfig[k]<=0)throw Error('Invalid '+k);
 for(const k of ['mapRotation','previewRotation'])if(!Array.isArray(ship.modelConfig?.[k])||ship.modelConfig[k].length!==3||!ship.modelConfig[k].every(Number.isFinite))throw Error('Invalid '+k);
 return ship;
}
export async function importShip(directory,{apply=false}={}){
 const raw=JSON.parse(await readFile(resolve(directory,'ship.json'),'utf8'));
 const ship=prepareShip(raw);
 const coverage=shipCapabilityReport(raw,{existing:HULL_PROFILES});
 const live=ship.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg');
 const assets=[[ship.scsImage,'svg'],[live,'svg'],...(ship.modelUrl?[[ship.modelUrl,'glb-gzip']]:[])];
 const plan=[];
 for(const [url,format] of assets){
  const dest=resolve(root,'public'+url),from=resolve(directory,basename(url));
  const reuse=ship.reuseModel===true&&url===ship.modelUrl;
  let bytes;
  if(reuse){
   bytes=await readFile(dest);
   try{const supplied=await readFile(from);if(!supplied.equals(bytes))throw Error('Supplied reuse asset differs from registered model: '+url);}catch(e){if(e.code!=='ENOENT')throw e;}
  }else{
   bytes=await readFile(from);
   try{await access(dest);throw Error('Asset already exists: '+url)}catch(e){if(e.code!=='ENOENT')throw e}
  }
  validateAssetBytes(bytes,format);
  if(format==='svg'){
   const svg=bytes.toString('utf8');
   if(!/viewBox=["']0(?:\.0+)? 0(?:\.0+)? 612(?:\.0+)? 792(?:\.0+)?["']/.test(svg))throw Error('Invalid SCS coordinates: '+url);
   if(url===live&&!/<text(?:\s|>)/.test(svg))throw Error('Editable SCS missing text');
  }
  if(!reuse)plan.push({dest,bytes});
 }
 if(apply){
  const created=[];
  try{
   for(const {dest,bytes} of plan){
    await mkdir(dirname(dest),{recursive:true});
    const file=await open(dest,'wx');created.push(dest);
    try{await file.writeFile(bytes);}finally{await file.close();}
   }
   const {reuseModel,...record}=ship;
   await appendImportedShips(root,[record]);
  }catch(error){
   for(const dest of created.reverse())await unlink(dest).catch(()=>{});
   throw error;
  }
 }

 return {id:ship.id,applied:apply,selectable:false,assets:assets.map(([url])=>url),schemaVersion:ship.schemaVersion??'legacy-unversioned',modelStatus:ship.modelDeferred?'deferred':ship.reuseModel?'reused':ship.modelUrl?'validated':'token',verification:{structural:'passed',source:'unverified',gameplay:'unverified',activation:'disabled'},coverage};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(!process.argv[2])throw Error('Usage: node scripts/import-ship.mjs <bundle-directory> [--apply]');console.log(await importShip(process.argv[2],{apply:process.argv.includes('--apply')}));}catch(e){console.error(e.message);process.exitCode=1}
}
