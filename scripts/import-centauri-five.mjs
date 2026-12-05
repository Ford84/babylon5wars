// One-time five-hull staged import. Uses the existing validated importer and registry writer.
// This trusted script is checked into the repository, not executed from the uploaded archive.
import {readFile,writeFile,mkdir,access,unlink,copyFile} from 'node:fs/promises';
import {resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareShip} from './import-ship.mjs';
import {appendImportedShips} from './write-imported-ships.mjs';
import {validateAssetBytes} from './audit-assets.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const bundle=resolve(process.argv[2]??'');
const apply=process.argv.includes('--apply');
const slugs=['altaron','accelerator-primus','emperors-transport','kendari-upgraded','primus-maximus'];
const expected=[359,521,499,null,null];
const records=[],assets=[],targets=new Set();
for(const [i,slug] of slugs.entries()){
 const input=JSON.parse(await readFile(resolve(bundle,slug,'ship.json'),'utf8'));
 if(input.source?.publicationStatus!=='official-published'||input.selectable!==false||input.automaticCombatReady!==false)throw Error('Unexpected source classification or activation: '+slug);
 input.source.classification='official-aog';
 if(input.scs?.source)input.scs.source.classification='official-aog';
 const parent=HULL_PROFILES.find(h=>h.id===input.variantOf);
 if(!parent||parent.modelUrl!==input.modelUrl||parent.modelFormat!=='glb-gzip')throw Error('Existing parent model does not match '+input.id);
 if(parent.modelConfig?.mapSize>0)input.modelConfig=structuredClone(parent.modelConfig);
 validateAssetBytes(await readFile(resolve(root,'public'+input.modelUrl)),'glb-gzip');
 const ship=prepareShip(input,[...HULL_PROFILES,...records]);
 if(expected[i]!==null&&ship.damageDiagram.totalBoxes!==expected[i])throw Error('Unexpected damage count: '+slug);
 ship.verification={...input.verification,...ship.verification,sourceReviewed:false,readyForCombat:false,importerExecuted:true};
 for(const url of [ship.scsImage,ship.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg')]){
  const path=resolve(root,'public'+url);
  if(targets.has(path))throw Error('Duplicate output '+url);targets.add(path);
  const bytes=await readFile(resolve(bundle,slug,basename(url)));validateAssetBytes(bytes,'svg');
  const svg=bytes.toString('utf8');if(!/viewBox=["']0(?:\.0+)? 0(?:\.0+)? 612(?:\.0+)? 792(?:\.0+)?["']/.test(svg))throw Error('Invalid SCS coordinates '+url);
  if(url.endsWith('-live.svg')&&!/<text(?:\s|>)/.test(svg))throw Error('Missing editable text '+url);
  try{await access(path);throw Error('Asset already exists: '+url)}catch(e){if(e.code!=='ENOENT')throw e;}
  assets.push({path,bytes});
 }
 // Retain canonical staged JSON and source transcription in the same convention as earlier imports.
 for(const [name,bytes] of [['ship.json',Buffer.from(JSON.stringify(input,null,2)+'\n')],['source-text.txt',await readFile(resolve(bundle,slug,'source-text.txt'))]]){
  const path=resolve(root,'ship-imports',slug,name);
  try{await access(path);throw Error('Source already exists: '+path)}catch(e){if(e.code!=='ENOENT')throw e;}
  assets.push({path,bytes});
 }
 records.push(ship);
 console.log(ship.id+': validated; '+ship.scs.systems.length+' systems; '+ship.damageDiagram.totalBoxes+' boxes; model reused; remains disabled');
}
if(records.reduce((n,h)=>n+h.damageDiagram.totalBoxes,0)!==2311)throw Error('Whole batch damage count mismatch');
if(apply){
 const written=[];
 try{
  for(const {path,bytes} of assets){await mkdir(dirname(path),{recursive:true});await writeFile(path,bytes,{flag:'wx'});written.push(path);}
  await appendImportedShips(root,records);
 }catch(e){for(const path of written.reverse())await unlink(path).catch(()=>{});throw e;}
 console.log('Five staged hulls imported with canonical JSON and both SCS assets.');
}else console.log('Dry run: no repository writes.');
