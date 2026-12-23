import {validateCampaignStructuralSeed} from './campaign-structural-seed.mjs';
import {validateCarryover} from './campaign-condition.mjs';
// Preserve authoritative portable condition separately from repairable working state.
// Legacy structural-only evidence remains readable.
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const key=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_:-]{0,127}$/.test(x);
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const latest=(s,id)=>s.structures?.records.findLast(r=>r.unitId===id);
export const grandStructuralBlocks=(s,id)=>latest(s,id)?.tracks.reduce((n,t)=>n+t.marked,0);
function tracksFor(live,profile){
 const systems=profile?.scs?.systems?.filter(x=>x.kind==='structure')??[];
 if(live?.kind!=='ship'||!systems.length)return null;
 check((live.dataRevision??null)===(profile.dataRevision??null),'Structural catalogue revision changed');
 const condition=live.condition;
 if(condition?.version===1)check(condition.catalogId===undefined||condition.catalogId===live.catalogId,'Structural condition identity changed');
 check(condition?.initial===true||condition?.version===1&&condition.condition?.damage?.tracks,
  'Structural condition requires reconciliation');
 return systems.map(x=>{
  const marked=condition.initial===true?0:condition.condition.damage.tracks[x.id]?.marked;
  check(key(x.id)&&key(x.section)&&nat(x.boxes)&&x.boxes>0&&nat(marked)&&marked<=x.boxes,
   'Invalid structural track evidence');
  return {id:x.id,section:x.section,boxes:x.boxes,marked};
 }).sort((a,b)=>(a.section==='primary'?-1:0)-(b.section==='primary'?-1:0)||a.id.localeCompare(b.id));
}
// Called on the authoritative completed tactical snapshot during settlement.
export function captureGrandStructures(s,linkId,c,profileFor){
 const l=s.tacticalRecords.links.find(x=>x.id===linkId);
 check(l?.status==='settled'&&l.finalRevision===c.revision,'Settled structural source required');
 const n=structuredClone(s);
 n.structures??={version:1,records:[]};
 for(const m of l.unitMap){
  const outcome=c.battleLinks.filter(b=>b.outcomes?.some(o=>o.campaignUnitId===m.tacticalUnitId))
   .sort((a,b)=>b.pulse-a.pulse)[0]?.outcomes.find(o=>o.campaignUnitId===m.tacticalUnitId);
  const portable=outcome?.condition;
  const live=portable?.version===1?{kind:'ship',catalogId:portable.catalogId,
   dataRevision:portable.dataRevision,condition:portable}:c.units.find(u=>u.id===m.tacticalUnitId);
  const profile=live&&profileFor(live.catalogId);
  const tracks=tracksFor(live,profile);
  if(!tracks)continue;
  check(!n.structures.records.some(r=>r.linkId===linkId&&r.unitId===m.unitId),'Duplicate structural evidence');
  const full=live.condition?.inventory!==undefined?structuredClone(validateCarryover(live.condition,{
   catalogId:live.catalogId,dataRevision:live.dataRevision??null})):null;
  n.structures.records.push({...(full?{portableCondition:full,originalPortableCondition:structuredClone(full)}:{}),unitId:m.unitId,linkId,sourceRevision:c.revision,catalogId:live.catalogId,
   dataRevision:live.dataRevision??null,tracks:structuredClone(tracks),original:structuredClone(tracks)});
  const a=n.operations?.assets.find(x=>x.unitId===m.unitId);
  if(a)a.structuralBlocks=tracks.reduce((v,t)=>v+t.marked,0);
 }
 validateGrandStructures(n);return n;
}
export function validateGrandStructures(s){
 const d=s.structures;
 check(d?.version===1&&Array.isArray(d.records),'Invalid structural records');
 const seen=new Set();
 for(const r of d.records){
  const l=s.tacticalRecords?.links.find(x=>x.id===r.linkId),k=JSON.stringify([r.linkId,r.unitId]);
  check(!seen.has(k)&&l?.status==='settled'&&l.finalRevision===r.sourceRevision&&
   l.unitMap.some(m=>m.unitId===r.unitId)&&key(r.catalogId)&&(r.dataRevision===null||nat(r.dataRevision))&&Array.isArray(r.tracks)&&r.tracks.length>0&&
   Array.isArray(r.original)&&r.original.length===r.tracks.length,'Invalid structural provenance');
  if(r.portableCondition)validateCarryover(r.portableCondition,{catalogId:r.catalogId,dataRevision:r.dataRevision});
  if(Object.hasOwn(r,'originalPortableCondition')){
   check(r.portableCondition&&r.originalPortableCondition,'Missing full condition evidence');
   validateCarryover(r.originalPortableCondition,{catalogId:r.catalogId,dataRevision:r.dataRevision});
   check(r.original.every(t=>r.originalPortableCondition.condition.damage.tracks[t.id]?.marked===t.marked),
    'Original condition does not match structural evidence');
  }
  const ids=new Set();
  for(const [i,t] of r.tracks.entries()){
   const o=r.original[i];
   check(key(t.id)&&!ids.has(t.id)&&key(t.section)&&nat(t.boxes)&&t.boxes>0&&nat(t.marked)&&
    t.marked<=o.marked&&o.marked<=t.boxes&&o.id===t.id&&o.section===t.section&&o.boxes===t.boxes,
    'Invalid structural history');ids.add(t.id);
  }
  seen.add(k);
 }
 return d;
}
// Apply scheduled work to hull structure only, primary first.
export function applyGrandStructuralWork(s,unitId,amount){
 const r=latest(s,unitId);
 if(!r)return false;
 check(nat(amount)&&amount<=r.tracks.reduce((n,t)=>n+t.marked,0),'Invalid structural work');
 let left=amount;
 for(const t of r.tracks){const work=Math.min(left,t.marked);t.marked-=work;left-=work;
  if(r.portableCondition)r.portableCondition.condition.damage.tracks[t.id].marked=t.marked;}
 return true;
}
export function checkGrandStructuralMapping(s,unitId,live){
 const r=latest(s,unitId);if(!r)return;
 check(live?.catalogId===r.catalogId&&(live.dataRevision??null)===r.dataRevision,'Structural catalogue identity changed');
 const d=live.condition;
 if(r.portableCondition)check(JSON.stringify(d)===JSON.stringify(r.portableCondition),
  'Prepare complete saved condition before linking');
 check(d?.initial===true?(live.structuralSeed?JSON.stringify(validateCampaignStructuralSeed(live).tracks)===JSON.stringify(r.tracks):r.tracks.every(t=>t.marked===0)):
  d?.version===1&&r.tracks.every(t=>d.condition?.damage?.tracks?.[t.id]?.marked===t.marked),
  'Prepare structural condition before linking');
}
// Trusted reducer for a fresh local campaign. It changes structural marks only.
export function prepareGrandStructuralMapping(s,actor,c,maps){
 const empire=s.members.find(m=>m.id===actor&&m.status==='accepted')?.empireId;
 check(empire&&['setup','active'].includes(c.status)&&c.pulse===0&&c.battleLinks.length===0&&
  Array.isArray(maps)&&maps.length>0&&new Set(maps.map(m=>m.unitId)).size===maps.length&&
  new Set(maps.map(m=>m.tacticalUnitId)).size===maps.length,'Fresh owned tactical mappings required');
 let changed=0;
 for(const m of maps){
  const u=s.tacticalRecords?.units.find(x=>x.id===m.unitId),live=c.units.find(x=>x.id===m.tacticalUnitId);
  const r=latest(s,m.unitId);
  check(u?.empireId===empire&&['available','unavailable'].includes(u.status)&&live?.ownerId===actor&&r&&live.catalogId===r.catalogId&&(live.dataRevision??null)===r.dataRevision&&
   !s.tacticalRecords.links.some(l=>['proposed','active'].includes(l.status)&&l.unitMap.some(x=>x.unitId===u.id)),
   'Structural mapping unavailable');
  if(r.portableCondition){
   live.condition=structuredClone(r.portableCondition);delete live.structuralSeed;changed++;continue;
  }
  if(live.condition?.initial===true){
   live.structuralSeed={version:1,catalogId:r.catalogId,dataRevision:r.dataRevision,tracks:structuredClone(r.tracks)};
   validateCampaignStructuralSeed(live);changed++;continue;
  }
  check(live.condition?.version===1&&live.condition.condition?.damage?.tracks,'Structural tracks required');
  delete live.structuralSeed;
  for(const t of r.tracks){
   const track=live.condition.condition.damage.tracks[t.id];
   check(track&&nat(track.marked)&&track.marked<=t.boxes,'Missing structural track');
   if(track.marked!==t.marked){track.marked=t.marked;changed++;}
  }
 }
 return changed;
}
export function grandStructuresView(s,empireId){
 if(!s.structures)return null;
 validateGrandStructures(s);
 const ids=s.tacticalRecords.units.filter(u=>u.empireId===empireId).map(u=>u.id);
 return ids.flatMap(unitId=>{
  const r=latest(s,unitId);
  return r?[{unitId,catalogId:r.catalogId,sourceRevision:r.sourceRevision,
   structuralBlocks:r.tracks.reduce((n,t)=>n+t.marked,0)}]:[];
 });
}
