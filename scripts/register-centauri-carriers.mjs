// Stage the four reviewed Centauri carriers from the unpacked preparation archive.
// Dry run by default. No model substitutes or activation.
import {readFile,readdir,writeFile,mkdir,access,copyFile} from 'node:fs/promises';
import {resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareShipData} from './import-ship.mjs';
import {validateAssetBytes} from './audit-assets.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {IMPORTED_SHIPS} from '../shared/imported-ships.mjs';
import {serializeImportedShips} from '../shared/imported-ship-serialization.mjs';
import {hangarBayStates,allocateHangarGroups,planHangarTransaction} from '../shared/hangar-bays.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const expected={amar:[12,1,0,0,13],balvarin:[36,2,0,0,18],balvarix:[36,2,0,0,18],decurion:[0,2,24,2,13]};
const kinds=['fighters','shuttles','assaultShuttles','breachingPods'];
const fail=m=>{throw Error(m)};
async function walk(dir){const entries=await readdir(dir,{withFileTypes:true});return (await Promise.all(entries.map(e=>e.isDirectory()?walk(resolve(dir,e.name)):e.isFile()?[resolve(dir,e.name)]:[]))).flat();}
function sourceSlug(id){return Object.keys(expected).find(s=>new RegExp('^centauri-'+s+'(?:-|$)').test(id??''));}
function uniqueFile(files,name){const found=files.filter(p=>basename(p)===name);if(found.length!==1)fail('Expected exactly one '+name+'; found '+found.length);return found[0];}
async function unused(p){try{await access(p);fail('Destination already exists: '+p)}catch(e){if(e.code!=='ENOENT')throw e;}}
function checkOperations(h){
 const states=hangarBayStates(h,{condition:{damage:{tracks:{}},effects:{}}});
 const groups=states.flatMap(b=>kinds.flatMap(k=>{
  const count=b[k]??0,kind={fighters:'fighter',shuttles:'shuttle',assaultShuttles:'assaultShuttle',breachingPods:'pod'}[k];
  const fighterId=/Rutarian-Capable/.test(b.fighterRestriction??'')?'centauri-rutarian-v2-2e-sf':'centauri-sentri-v3-2e-sf';
  return Array.from({length:count},(_,i)=>({id:b.systemId+':'+k+':'+i,bayId:b.systemId,craft:[{id:b.systemId+':'+k+':'+i,kind,flightType:fighterId,fighterClass:'medium fighter',podSlot:'dedicated'}]}));
 }));
 const assignments=allocateHangarGroups(h,states,groups);
 const occupants=groups.flatMap(g=>g.craft.map(c=>({...c,bayId:assignments[g.id]})));
 const departures=states.flatMap(b=>occupants.filter(c=>c.bayId===b.systemId).slice(0,b.rate).map(c=>c.id));
 const launch=planHangarTransaction(h,states,occupants,{launch:departures});
 const remaining=launch.flatMap(b=>b.remaining);
 planHangarTransaction(h,states,remaining,{recover:occupants.filter(c=>departures.includes(c.id))});
 for(const b of states){
  const damaged=hangarBayStates(h,{condition:{damage:{tracks:{[b.systemId]:{marked:1}}},effects:{}}});
  for(const d of damaged)if(d.capacity!==states.find(x=>x.systemId===d.systemId).capacity-(d.systemId===b.systemId?1:0))fail('Damage escaped bay '+b.systemId);
  const loss=occupants.find(c=>c.bayId===b.systemId);
  if(loss)planHangarTransaction(h,damaged,occupants,{loss:[loss.id]});
 }
 return {occupants:occupants.length,simultaneousLaunch:departures.length};
}
export async function registerCarriers(directory,{apply=false}={}){
 const files=await walk(resolve(directory)),records=new Map(),copies=[],pending=[],checks=[];
 for(const p of files.filter(p=>p.endsWith('.json'))){
  let raw;try{raw=JSON.parse(await readFile(p,'utf8'))}catch{continue}
  const slug=sourceSlug(raw?.id);
  if(!slug||!raw.scs||!raw.weapons)continue;
  if(records.has(slug))fail('Duplicate source record for '+slug);
  records.set(slug,{raw,p});
 }
 for(const [slug,values] of Object.entries(expected)){
  const record=records.get(slug);if(!record)fail('Missing prepared carrier record: '+slug);
  const {raw,p}=record;
  if(raw.selectable!==false||raw.automaticCombatReady!==false)fail('Carrier must remain disabled: '+slug);
  if(raw.faction!=='Centauri Republic')fail('Unexpected faction: '+slug);
  if(raw.hangar?.bays?.length!==3||[...kinds.map(k=>raw.hangar[k]??0),raw.hangarRate].some((n,i)=>n!==values[i]))fail('Unexpected reviewed bay complement: '+slug);
  const ship=prepareShipData(raw,[...HULL_PROFILES,...pending]);
  // Preserve source review flags exactly; runtime validation is not source or gameplay approval.
  ship.verification={...raw.verification,...ship.verification,sourceReviewed:raw.verification?.sourceReviewed===true,importerExecuted:true,readyForCombat:false};
  if(!ship.modelUrl){ship.modelDeferred=true;}
  const staticPath=ship.scsImage,livePath=staticPath.replace(/-v\d+-schematic\.svg$/,'-live.svg');
  for(const url of [staticPath,livePath]){
   const from=uniqueFile(files,basename(url)),bytes=await readFile(from),svg=bytes.toString('utf8');
   validateAssetBytes(bytes,'svg');
   if(!/viewBox=["']0(?:\.0+)? 0(?:\.0+)? 612(?:\.0+)? 792(?:\.0+)?["']/.test(svg)||url===livePath&&!/<text(?:\s|>)/.test(svg))fail('Invalid SCS '+url);
   copies.push([from,resolve(root,'public'+url)]);
  }
  if(ship.modelUrl){if(!/^\/models\/ships\/[a-z0-9-]+\.glb\.gz$/.test(ship.modelUrl)||ship.modelFormat!=='glb-gzip')fail('Unsupported model path: '+slug);await access(resolve(root,'public'+ship.modelUrl));}
  copies.push([p,resolve(root,'ship-imports',slug,'ship.json')]);
  for(const name of ['source-groups.json','source-text.txt']){const from=resolve(dirname(p),name);await access(from);copies.push([from,resolve(root,'ship-imports',slug,name)]);}
  checks.push({id:ship.id,bays:ship.hangar.bays.length,mounts:ship.weaponMounts.length,...checkOperations(ship)});
  pending.push(ship);
 }
 if(pending.reduce((n,h)=>n+h.weaponMounts.length,0)!==25)fail('Expected 25 reviewed weapon mounts');
 if(new Set(copies.map(c=>c[1])).size!==copies.length)fail('Duplicate destination');
 for(const [,to] of copies)await unused(to);
 if(apply){
  const registry=serializeImportedShips([...IMPORTED_SHIPS,...pending]);
  for(const [from,to] of copies){await mkdir(dirname(to),{recursive:true});await copyFile(from,to,1);}
  await writeFile(resolve(root,'shared/imported-ships.mjs'),registry);
 }
 return {applied:apply,registered:pending.length,enabled:0,svgCount:8,checks};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(!process.argv[2]||process.argv[2].startsWith('--'))fail('Usage: node scripts/register-centauri-carriers.mjs <unpacked-archive> [--apply]');console.log(JSON.stringify(await registerCarriers(process.argv[2],{apply:process.argv.includes('--apply')}),null,2));}
 catch(e){console.error(e.message);process.exitCode=1;}
}
