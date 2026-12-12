import {reviewedPlanetKillerProfile,planetKillerSpecialMount} from '../shared/planet-killer-source-layout.mjs';
// A source-first development path: unimplemented rules are never turned into
// executable placeholder weapons. Preserve source and editable artwork locally.
import {readFile,writeFile,rename,unlink,readdir} from 'node:fs/promises';
import {resolve,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {WEAPON_CATALOG,STAGED_WEAPON_CATALOG,shipWeapon} from '../shared/weapon-catalog.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {validateImportVersion} from './ship-import-schema.mjs';
import {shipCapabilityReport,importSystemSupported} from './ship-capability-report.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),safeId=/^[a-z0-9]+(?:-[a-z0-9]+)*$/,list=v=>Array.isArray(v)?v:[];
const hash=b=>createHash('sha256').update(b).digest('hex');
const json=x=>JSON.stringify(x,null,2)+'\n';
const hasWeapon=id=>Object.hasOwn(WEAPON_CATALOG,id)&&!!WEAPON_CATALOG[id].firingOptions;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Permit new vocabulary in the development path, never missing mandatory
// source fields, wrong field types, invalid numbers or premature activation.
export function validateDevelopmentSource(raw,existing=HULL_PROFILES){
 if(!raw||!safeId.test(raw.id)||raw.selectable!==false||raw.automaticCombatReady!==false)throw Error('Development import requires a valid ID and disabled flags');
 if(existing.some(h=>h.id===raw.id))throw Error('Duplicate ship ID: '+raw.id);
 const schema=validateImportVersion(raw);
 if(schema.version!==2)throw Error('Development imports require schemaVersion 2');
 const fatal=schema.issues.filter(i=>i.message!=='Unknown field'&&!(i.path.startsWith('ship.traits.')&&i.message==='Not an allowed value'));
 if(fatal.length)throw Error('Ship import schema: '+JSON.stringify(fatal));
 const unknown=new Set(raw.weapons.filter(w=>!hasWeapon(w.id)).map(w=>w.id));
 const expanded={...raw,weapons:raw.weapons.map(w=>unknown.has(w.id)?w:shipWeapon(w.id,w.mounts,w.technologyOrigin?{technologyOrigin:w.technologyOrigin}:{}))};
 const audit=validateShipRecord(expanded);
 // Only missing conventional weapon statistics and unknown trait vocabulary
 // may be postponed. Do not hide broken mounts, tracks or hit charts.
 const issues=[...audit.issues,...audit.warnings].filter(i=>!(i.path.startsWith('traits.')&&i.message==='Unknown ship trait')&&![...unknown].some(id=>(i.path==='weapons.'+id||i.path==='weapons.'+id+'.powerRequired')&&['Invalid power requirement','Invalid fire control','Missing firing options'].includes(i.message)));
 for(const w of raw.weapons)if(raw.weaponMounts.filter(m=>m.weaponId===w.id).length!==w.mounts)issues.push({path:'weapons.'+w.id,message:'Mount count mismatch'});
 for(const s of raw.scs.systems)for(const b of s.damageBoxes)if(b.rect[0]<0||b.rect[1]<0||b.rect[2]>612||b.rect[3]>792)issues.push({path:'scs.systems.'+s.id,message:'Damage rectangle outside SCS'});
 if(issues.length)throw Error('Invalid SCS structure: '+JSON.stringify(issues));
 if(!/^\/images\/[a-z0-9-]+-v\d+-schematic\.svg$/.test(raw.scsImage))throw Error('Invalid schematic path');
 return audit;
}
export function developmentPlan(raw,{existing=HULL_PROFILES}={}){
 const coverage=shipCapabilityReport(raw,{existing}),items=new Map();
 const add=(key,kind,id,message,affected=[],status='implementation-required',sourceReference=null)=>{
  const old=items.get(key);if(old){old.affected=[...new Set([...old.affected,...affected])];if(sourceReference)old.sourceReference=sourceReference;return;}
  items.set(key,{key,kind,id,status,message,affected:[...new Set(affected)],sourceReference:sourceReference??raw.source?.publication??null});
 };
 for(const w of list(raw.weapons))if(!hasWeapon(w.id)&&!(w.id==='planet-cracker-beam'&&reviewedPlanetKillerProfile(raw)))add('weapon:'+w.id,'weapon',w.id,STAGED_WEAPON_CATALOG[w.id]?'Promote source-reviewed weapon only after implementing its blocked mechanics':'Add source-backed weapon card, executable modes and behaviour',list(raw.weaponMounts).filter(m=>m.weaponId===w.id).map(m=>m.id));
 for(const s of list(raw.scs?.systems))if(!importSystemSupported(raw,s.kind))add('system:'+s.kind,'system',s.kind,'Implement power, damage, critical and phase behaviour for equipment',[s.id]);
 for(const f of coverage.findings){
  if(f.status==='supported')continue;
  if(f.capability==='weapons'&&f.status==='unsupported'&&f.path.startsWith('weapons.')&&items.has('weapon:'+f.path.slice(8)))continue;
  const sys=list(raw.scs?.systems).find(s=>f.path==='scs.systems.'+s.id+'.kind');if(sys&&items.has('system:'+sys.kind))continue;
  if(f.path.startsWith('sourceMechanics.')){const r=list(raw.sourceMechanics).find(r=>r.id===f.path.slice(16));if(r){add(r.kind+':'+r.id,r.kind,r.id,r.description,[], 'implementation-required',r.sourceReference);continue;}}
  // Unknown weapons' absent expanded stats are covered by the weapon item.
  if(f.capability==='structural'&&list(raw.weapons).some(w=>!hasWeapon(w.id)&&(f.path==='weapons.'+w.id||f.path==='weapons.'+w.id+'.powerRequired')))continue;
  add(f.capability+':'+f.path,f.capability,f.path,f.message,[],f.status==='unsupported'?'implementation-required':f.status==='missing-or-invalid'?'source-correction-required':f.status==='asset-pending'?'asset-required':'review-required');
 }
 const previous=list(raw.verification?.implementationPlan?.items);
 for(const item of previous)if(item.status!=='review-required'&&!items.has(item.key))add(item.key,item.kind,item.id,item.message,item.affected,'resolved',item.sourceReference);
 // Recompute from current code; previous generated status is never authoritative.
 const entries=[...items.values()].sort((a,b)=>a.key.localeCompare(b.key));
 return {version:1,shipId:raw.id,status:entries.some(i=>['implementation-required','source-correction-required'].includes(i.status))?'blocked':'ready-for-registration',items:entries,counts:Object.fromEntries(['implementation-required','source-correction-required','asset-required','review-required','resolved'].map(k=>[k,entries.filter(i=>i.status===k).length]))};
}
export function needsDevelopment(raw,{existing=HULL_PROFILES}={}){
 return developmentPlan(raw,{existing}).items.some(i=>i.status==='implementation-required');
}
export function withDevelopmentPlan(raw,options){return {...raw,verification:{...raw.verification,sourceReviewed:false,readyForCombat:false,implementationPlan:developmentPlan(raw,options)}};}
export function developmentPreview(raw){
 const sheet=basename(raw.scsImage),live=sheet.replace(/-v\d+-schematic\.svg$/,'-live.svg'),plan=raw.verification.implementationPlan;
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+esc(raw.name)+' — Development SCS</title><style>body{font:16px system-ui;max-width:900px;margin:2rem auto;padding:0 1rem}img{max-width:100%;height:auto}li{margin:.5rem 0}</style><h1>'+esc(raw.name)+'</h1><p>Development only — not selectable for combat. '+esc(plan.status)+'</p><p><a href="'+esc(live)+'">Editable SVG</a> · <a href="ship.json">Working import JSON</a></p><img src="'+esc(sheet)+'" alt="Original source ship control sheet"><h2>Implementation and review plan</h2><ul>'+plan.items.map(i=>'<li><strong>'+esc(i.status)+'</strong> — '+esc(i.id)+': '+esc(i.message)+(i.affected.length?' ('+esc(i.affected.join(', '))+')':'')+'</li>').join('')+'</ul></html>';
}
export async function refreshDevelopment(directory,{apply=false,existing=HULL_PROFILES}={}){
 const path=resolve(directory,'ship.json'),before=await readFile(path,'utf8'),raw=JSON.parse(before);
 validateDevelopmentSource(raw,existing);
 const next=withDevelopmentPlan(raw,{existing}),after=json(next);
 const original=await readFile(resolve(directory,'ship.source.json'));
 if(next.verification.originalSourceSha256!==hash(original))throw Error('Original source archive changed');
 if(apply&&before!==after){const tmp=path+'.refresh';await writeFile(tmp,after,{flag:'wx'});try{if(await readFile(path,'utf8')!==before)throw Error('Concurrent source update');await rename(tmp,path);}catch(e){await unlink(tmp).catch(()=>{});throw e;}}
 // HTML is a derived, reproducible local preview; JSON is authoritative.
 if(apply)await writeFile(resolve(directory,'preview.html'),developmentPreview(next));
 return {id:raw.id,applied:apply,changed:before!==after,plan:next.verification.implementationPlan};
}
export function developmentFiles(raw,sourceBytes,assets,directory,{existing=HULL_PROFILES}={}){
 const next=withDevelopmentPlan(raw,{existing});next.verification.originalSourceSha256=hash(sourceBytes);
 return [{dest:resolve(directory,'ship.source.json'),bytes:sourceBytes},{dest:resolve(directory,'ship.json'),bytes:Buffer.from(json(next))},{dest:resolve(directory,'preview.html'),bytes:Buffer.from(developmentPreview(next))},...assets.map(x=>({dest:resolve(directory,basename(x.dest)),bytes:x.bytes}))];
}
export async function refreshAllDevelopment({repositoryRoot=root,apply=false,existing=HULL_PROFILES}={}){
 const directory=resolve(repositoryRoot,'ship-imports-pending');let dirs;try{dirs=await readdir(directory,{withFileTypes:true});}catch(e){if(e.code==='ENOENT')return [];throw e;}
 const reports=[];for(const d of dirs.filter(x=>x.isDirectory()).sort((a,b)=>a.name.localeCompare(b.name))){if(existing.some(h=>h.id===d.name))continue;reports.push(await refreshDevelopment(resolve(directory,d.name),{apply,existing}));}return reports;
}
