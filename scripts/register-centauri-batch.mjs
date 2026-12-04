import {serializeImportedShips} from '../shared/imported-ship-serialization.mjs';
// Register a reviewed, unpacked Centauri batch, with models explicitly deferred.
// Run from a clean repository checkout: node scripts/register-centauri-batch.mjs /path/to/unpacked
import {readFile,writeFile,mkdir,access,copyFile} from 'node:fs/promises';
import {resolve,basename,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareShipData} from './import-ship.mjs';
import {validateAssetBytes} from './audit-assets.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {IMPORTED_SHIPS} from '../shared/imported-ships.mjs';
import {FIGHTER_CATALOG,SENTRI_FLIGHT_DATA} from '../shared/fighter-catalog.mjs';
import {fighterWeapon} from '../shared/weapon-catalog.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const dirs=['altarian','altarian-magnus','darkner','darmoti','elutarian','haven','kutai','octurion','sulust','vasachi'];
const source=resolve(process.argv[2]??'');
const fail=msg=>{throw Error(msg)};
const parse=async p=>JSON.parse(await readFile(resolve(source,p),'utf8'));
const pending=[],copies=[];
async function newPath(p){
 const path=resolve(root,p);
 try{await access(path);fail('Destination already exists: '+p);}catch(e){if(e.code!=='ENOENT')throw e;}
 return path;
}
async function planCopy(p){await access(resolve(source,p));copies.push([resolve(source,p),await newPath(p)]);}
async function checkSCS(path,slug){
 if(path!==('/images/'+slug+'-v2-schematic.svg'))fail('Unexpected SCS path '+path);
 for(const [p,live] of [[path,false],[path.replace('-v2-schematic.svg','-live.svg'),true]]){
  const rel='public'+p,bytes=await readFile(resolve(source,rel)),svg=bytes.toString('utf8');
  validateAssetBytes(bytes,'svg');
  if(!/viewBox=["']0(?:\.0+)? 0(?:\.0+)? 612(?:\.0+)? 792(?:\.0+)?["']/.test(svg)||live&&!/<text(?:\s|>)/.test(svg))fail('Invalid SCS '+p);
  await planCopy(rel);
 }
}
if(!process.argv[2])fail('Supply unpacked reviewed archive path');
for(const slug of dirs){
 const path='ship-imports/'+slug+'/ship.json',raw=await parse(path);
 if(raw.modelUrl||raw.modelFormat||raw.mapToken||raw.selectable!==false||raw.automaticCombatReady!==false||raw.id!=='centauri-'+slug+'-v2-2e-sf'||raw.verification?.sourceReviewed!==true||raw.verification?.numericArcsVerified!==true)fail('Unexpected reviewed ship '+slug);
 const ship=prepareShipData(raw,[...HULL_PROFILES,...pending]);
 // A token is a temporary presentation, not a model or permission to enter combat.
 Object.assign(ship,{mapToken:slug,modelDeferred:true,verification:{...raw.verification,...ship.verification,sourceReviewed:true,importerExecuted:true,readyForCombat:false}});
 pending.push(ship);
 await checkSCS(ship.scsImage,slug);await planCopy(path);await planCopy('ship-imports/'+slug+'/source-text.txt');
}
const fighter=await parse('fighter-imports/sitara/fighter.json');
if(fighter.id!=='centauri-sitara-v2-2e-sf'||fighter.selectable!==false||fighter.variantOf!==SENTRI_FLIGHT_DATA.id||fighter.deployment!=='Uncommon'||FIGHTER_CATALOG.some(f=>f.id===fighter.id)||fighter.weapon?.id!=='ion-bolt'||fighter.weapon.guns!==1||fighter.weapon.linked!==false||fighter.fullFlightCombatPoints!==fighter.combatPoints*fighter.fighterCount||fighter.verification?.sourceReviewed!==true)fail('Unexpected reviewed Sitara');
const sitara={...fighter,weapon:fighterWeapon(fighter.weapon.id,fighter.weapon.guns,fighter.weapon.linked,{firingArc:fighter.weapon.firingArc}),modelDeferred:true,verification:{...fighter.verification,importerExecuted:true,readyForCombat:false}};
await checkSCS(fighter.scsImage,'sitara');await planCopy('fighter-imports/sitara/fighter.json');await planCopy('fighter-imports/sitara/source-text.txt');
for(const name of ['manifest.json','audit-report.json','verification.json','README.md','verify.py']){
 const dst=await newPath('ship-imports/centauri-batch-audit/'+name);
 copies.push([resolve(source,name),dst]);
}
const catalogPath=resolve(root,'shared/fighter-catalog.mjs'),catalog=await readFile(catalogPath,'utf8');
const anchor='export const FIGHTER_CATALOG=Object.freeze([SENTRI_FLIGHT_DATA,RAZIK_FLIGHT_DATA,RUTARIAN_FLIGHT_DATA,RAZARIK_FLIGHT_DATA]);';
if(!catalog.includes(anchor))fail('Unexpected fighter registry');
const fighterModule="// Generated from audited Sitara source. Disabled until acceptance.\nimport {fighterWeapon} from './weapon-catalog.mjs';\nexport const SITARA_FLIGHT_DATA=Object.freeze("+JSON.stringify({...sitara,weapon:null},null,2).replace('"weapon": null','"weapon": fighterWeapon(\'ion-bolt\',1,false,{firingArc:'+JSON.stringify(fighter.weapon.firingArc)+'})')+");\n";
const fighterPath=await newPath('shared/sitara-fighter.mjs');
const shipModule=serializeImportedShips([...IMPORTED_SHIPS,...pending]);
// All records and asset paths are validated before any write.
for(const [from,to] of copies){await mkdir(dirname(to),{recursive:true});await copyFile(from,to,1);}
await writeFile(fighterPath,fighterModule,{flag:'wx'});
await writeFile(catalogPath,"import {SITARA_FLIGHT_DATA} from './sitara-fighter.mjs';\nexport {SITARA_FLIGHT_DATA};\n"+catalog.replace(anchor,anchor.replace('RAZARIK_FLIGHT_DATA]','RAZARIK_FLIGHT_DATA,SITARA_FLIGHT_DATA]')));
await writeFile(resolve(root,'shared/imported-ships.mjs'),shipModule);
console.log(JSON.stringify({registeredShips:pending.map(s=>s.id),registeredFighter:sitara.id,svgCount:22,enabled:0,modelsAdded:0}));
