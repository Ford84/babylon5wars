import {serializeImportedShips} from '../shared/imported-ship-serialization.mjs';
import {readFile,writeFile,copyFile,mkdir,access} from 'node:fs/promises';
import {resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {IMPORTED_SHIPS} from '../shared/imported-ships.mjs';
import {shipWeapon,WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {validateAssetBytes} from './audit-assets.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export function prepareShipData(input,existing=HULL_PROFILES){
 const ship=structuredClone(input);
 if(!ship||typeof ship!=='object'||!/^[-a-z0-9]+$/.test(ship.id||''))throw Error('Invalid ship ID');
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
 return {...ship,verification:{...audit,sourceReviewed:false,readyForCombat:false}};
}
export function prepareShip(input,existing=HULL_PROFILES){
 const ship=prepareShipData(input,existing);
 if(ship.mapToken==='civilian-passenger-liner'&&!ship.modelUrl&&!ship.modelFormat){/* explicitly supported tactical counter */}else if(!/^\/models\/ships\/[a-z0-9-]+\.glb\.gz$/.test(ship.modelUrl||'')||ship.modelFormat!=='glb-gzip')throw Error('Expected textured GLB gzip model path');
 for(const k of ['mapSize','previewSize'])if(!Number.isFinite(ship.modelConfig?.[k])||ship.modelConfig[k]<=0)throw Error('Invalid '+k);
 for(const k of ['mapRotation','previewRotation'])if(!Array.isArray(ship.modelConfig?.[k])||ship.modelConfig[k].length!==3||!ship.modelConfig[k].every(Number.isFinite))throw Error('Invalid '+k);
 return ship;
}
export async function importShip(directory,{apply=false}={}){
 const ship=prepareShip(JSON.parse(await readFile(resolve(directory,'ship.json'),'utf8')));
 const live=ship.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg');
 const assets=[[ship.scsImage,'svg'],[live,'svg'],...(ship.modelUrl?[[ship.modelUrl,'glb-gzip']]:[])];
 for(const [url,format] of assets){
  const bytes=await readFile(resolve(directory,basename(url)));
  validateAssetBytes(bytes,format);
  if(format==='svg'){
   const svg=bytes.toString('utf8');
   if(!/viewBox=["']0(?:\.0+)? 0(?:\.0+)? 612(?:\.0+)? 792(?:\.0+)?["']/.test(svg))throw Error('Invalid SCS coordinates: '+url);
   if(url===live&&!/<text(?:\s|>)/.test(svg))throw Error('Editable SCS missing text');
  }
  try{await access(resolve(root,'public'+url));throw Error('Asset already exists: '+url)}catch(e){if(e.code!=='ENOENT')throw e}
 }
 if(apply){
  for(const [url] of assets){const dest=resolve(root,'public'+url);await mkdir(dirname(dest),{recursive:true});await copyFile(resolve(directory,basename(url)),dest,1);}
  await writeFile(resolve(root,'shared/imported-ships.mjs'),serializeImportedShips([...IMPORTED_SHIPS,ship]));
 }
 return {id:ship.id,applied:apply,selectable:false,assets:assets.map(([url])=>url)};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(!process.argv[2])throw Error('Usage: node scripts/import-ship.mjs <bundle-directory> [--apply]');console.log(await importShip(process.argv[2],{apply:process.argv.includes('--apply')}));}catch(e){console.error(e.message);process.exitCode=1}
}
