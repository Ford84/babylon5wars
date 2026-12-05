// Research-only export. Runtime hull definitions remain authoritative.
import { HULL_PROFILES } from '../shared/hull-registry.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { execFileSync } from 'node:child_process';
const out=resolve(process.argv[2]||'valuation-export');
mkdirSync(out,{recursive:true});
const json=(name,value)=>writeFileSync(join(out,name+'.json'),JSON.stringify(value,null,2)+'\n');
const csv=(name,rows)=>{
 const keys=[...new Set(rows.flatMap(Object.keys))];
 const q=v=>'"'+(v==null?'':typeof v==='object'?JSON.stringify(v):String(v)).replaceAll('"','""')+'"';
 writeFileSync(join(out,name+'.csv'),[keys.map(q).join(','),...rows.map(r=>keys.map(k=>q(r[k])).join(','))].join('\n')+'\n');
};
const isCentauri=h=>/centauri/i.test(h.faction||'')||h.id?.startsWith('centauri-');
const sourceClass=h=>h.customRefit||h.source?.customRevision||h.uniqueVessel&&h.source?.classification!=='official-aog'?'custom_or_unique_review':h.source?.classification==='official-aog'?'official-labelled':'source-backed_review';
const copySystem=({damageBoxes,...s})=>({...s,geometryBoxCount:Array.isArray(damageBoxes)?damageBoxes.length:null});
const copyMount=({arc,...m})=>{const {candidateVector,...a}=arc||{};return {...m,arc:a};};
const hulls=[],systems=[],mounts=[],weapons=[],issues=[],excluded=[];
const all=HULL_PROFILES.filter(isCentauri);
for(const h of all){
 const category=sourceClass(h);
 if(category==='custom_or_unique_review'){excluded.push({id:h.id,name:h.name,reason:category,source:h.source,combatPoints:h.combatPoints});continue;}
 const {scs,weaponMounts=[],weapons:cards=[],smallCraftDamageTracks,damageDiagram,modelUrl,modelFormat,modelConfig,scsImage,...rest}=h;
 const rows=(scs?.systems||[]).map(copySystem),ms=weaponMounts.map(copyMount);
 const issue=(code,detail)=>issues.push({hullId:h.id,code,detail});
 if(!Number.isFinite(h.combatPoints))issue('missing_price',h.combatPoints);
 if(!rows.length)issue('missing_systems','No SCS systems');
 if(!h.source)issue('missing_source','No source metadata');
 const seen=new Set();
 for(const s of rows){
  if(seen.has(s.id))issue('duplicate_system',s.id);seen.add(s.id);
  if(!Number.isFinite(s.boxes)||!Number.isFinite(s.armour))issue('missing_system_value',s.id);
  if(s.geometryBoxCount!==null&&s.geometryBoxCount!==s.boxes)issue('geometry_mismatch',s.id);
  if(s.verified!==true)issue('unverified_system',s.id);
  systems.push({hullId:h.id,...s});
 }
 const mountSeen=new Set();
 for(const m of ms){
  if(mountSeen.has(m.id))issue('duplicate_mount',m.id);mountSeen.add(m.id);
  if(!seen.has(m.id))issue('mount_without_system',m.id);
  const s=rows.find(x=>x.id===m.id);
  if(s&&(s.boxes!==m.damageBoxes||s.armour!==m.armour))issue('mount_system_mismatch',m.id);
  if(m.arc?.verified!==true)issue('unverified_arc',m.id);
  mounts.push({hullId:h.id,...m});
 }
 for(const w of cards){
  const actual=ms.filter(m=>m.weaponId===w.id).length;
  if(typeof w.mounts==='number'&&w.mounts!==actual)issue('mount_count_mismatch',w.id);
  weapons.push({hullId:h.id,...w,actualMounts:actual});
 }
 hulls.push({...rest,sourceClass:category,systemCount:rows.length,weaponMountCount:ms.length,structureBoxes:rows.filter(s=>s.kind==='structure').reduce((n,s)=>n+(Number.isFinite(s.boxes)?s.boxes:0),0),totalSystemBoxes:rows.reduce((n,s)=>n+(Number.isFinite(s.boxes)?s.boxes:0),0),sourceGeometry:scs?.source??null});
}
const seen=new Set();for(const h of hulls){if(seen.has(h.id))throw Error('Duplicate hull '+h.id);seen.add(h.id);}
const byId=new Map(hulls.map(h=>[h.id,h]));
const comparisons=[];
for(const h of hulls){
 const parentId=h.variantOf||h.historicalRefitOf;
 if(!parentId)continue;
 const base=byId.get(parentId);
 if(!base){issues.push({hullId:h.id,code:'parent_not_in_export',detail:parentId});continue;}
 const counts=id=>Object.fromEntries(weapons.filter(w=>w.hullId===id).map(w=>[w.id,w.actualMounts]));
 const a=counts(base.id),b=counts(h.id),delta={};
 for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const d=(b[k]||0)-(a[k]||0);if(d)delta[k]=d;}
 comparisons.push({baseId:base.id,variantId:h.id,baseCP:base.combatPoints,variantCP:h.combatPoints,cpDelta:h.combatPoints-base.combatPoints,weaponDelta:delta,structureDelta:h.structureBoxes-base.structureBoxes,systemBoxDelta:h.totalSystemBoxes-base.totalSystemBoxes,sensorDelta:Number.isFinite(h.sensorStrength)&&Number.isFinite(base.sensorStrength)?h.sensorStrength-base.sensorStrength:null,notes:'Net configuration difference, not an isolated component price'});
}
let commit=null;try{commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()}catch{}
const summary={schemaVersion:'0.2',commit,centauriRecords:all.length,hulls:hulls.length,systems:systems.length,weaponMounts:mounts.length,weaponCards:weapons.length,comparisons:comparisons.length,excluded:excluded.length,issues:issues.length,sourceClasses:Object.fromEntries([...new Set(hulls.map(h=>h.sourceClass))].map(k=>[k,hulls.filter(h=>h.sourceClass===k).length])),limitations:['Registry coverage is not the entire official PDF archive.','Source-backed review records need publication reconciliation before model fitting.','Missing values are not inferred; null or absent does not mean zero.','No absolute prices are assigned.','Geometry coordinates excluded; system counts retained.']};
for(const [name,rows] of Object.entries({hulls,systems,mounts,weapons,comparisons,issues,excluded})){json(name,rows);csv(name,rows);}
json('summary',summary);
console.log(JSON.stringify(summary,null,2));
