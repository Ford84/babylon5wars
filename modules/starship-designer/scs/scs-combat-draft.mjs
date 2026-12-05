// Draft combat geometry only. Never register or activate these records.
import {damageSystemCandidates} from '../../../shared/vorchan-damage.mjs';
import {canonicalHexLaneArc} from '../../../shared/hex-lane-arcs.mjs';
export const SECTIONS=Object.freeze(['forward','port','starboard','aft','primary']);
const fail=m=>{throw new RangeError(m)};
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const norm=v=>((v%360)+360)%360;
const clone=v=>structuredClone(v);
export function draftArc(start,width){
 if(!integer(start,0,359)||start%30||!integer(width,60,360)||width%60)fail('Choose 30-degree start and 60-degree coverage increments');
 return {start,end:norm(start+width),coverageDegrees:width,orientation:'forward',verified:false,source:'Designer proposal; not reviewed for combat'};
}
const validSourceArc=a=>a?.verified===true&&[a.start,a.end,a.coverageDegrees].every(Number.isFinite)&&a.coverageDegrees>0&&a.coverageDegrees<=360&&(a.coverageDegrees===360||Math.abs(norm(a.end-a.start)-a.coverageDegrees)<.001);
export function validateCombatOverrides(design,base,combat={}){
 if(!combat||typeof combat!=='object'||Array.isArray(combat))fail('Invalid combat draft');
 if(Object.keys(combat).some(k=>!['arcs','charts'].includes(k)))fail('Unknown combat draft field');
 const arcs=combat.arcs??[],charts=combat.charts??{};
 if(!Array.isArray(arcs)||arcs.length>design.weaponMounts.length||!charts||typeof charts!=='object'||Array.isArray(charts))fail('Invalid combat overrides');
 const seen=new Set(),mounts=new Set(design.weaponMounts.map(m=>m.id)),systems=new Map(design.scs.systems.map(s=>[s.id,s]));
 for(const a of arcs){if(!a||!mounts.has(a.id)||seen.has(a.id))fail('Unknown or duplicate arc mount');draftArc(a.start,a.width);seen.add(a.id);}
 for(const [section,rows] of Object.entries(charts)){
  if(!SECTIONS.includes(section)||!Array.isArray(base.hitCharts?.[section])||!Array.isArray(rows)||rows.length!==20)fail('Invalid hit chart section or d20 coverage');
  for(const r of rows){
   if(r===null)continue;
   if(!r||typeof r!=='object'||Array.isArray(r))fail('Invalid hit assignment');
   if(r.primary===true){if(section==='primary'||Object.keys(r).length!==1)fail('Invalid primary redirect');continue;}
   if(Object.keys(r).length!==1||!Array.isArray(r.ids)||!r.ids.length||r.ids.length>systems.size||new Set(r.ids).size!==r.ids.length)fail('Invalid hit assignment group');
   for(const id of r.ids){const s=systems.get(id);if(!s)fail('Unknown hit system '+id);if(s.section!==section)fail('Hit assignment must use systems in the selected section');}
  }
 }
 return combat;
}
function sourceRows(design,base,section){
 const original=new Map(base.scs.systems.map(s=>[s.id,s])),current=new Map(design.scs.systems.map(s=>[s.id,s]));
 return Array.from({length:20},(_,i)=>{
  const token=base.hitCharts?.[section]?.find(([a,b])=>i+1>=a&&i+1<=b)?.[2];
  if(!token)return {token:null,ids:[],origin:'unassigned'};
  if(token==='primary')return {token,primary:true,origin:'source'};
  let ids=[];try{ids=damageSystemCandidates(token,section,base.id)}catch{/* unresolved source group */}
  const retained=ids.filter(id=>{const a=original.get(id),b=current.get(id);return a&&b&&a.kind===b.kind&&a.section===b.section&&a.weaponCardId===b.weaponCardId});
  return {token,ids:retained,origin:retained.length===ids.length&&retained.length?'source':'stale-source'};
 });
}
export function buildCombatDraft(design,base,combat={}){
 validateCombatOverrides(design,base,combat);
 const overrides=new Map((combat.arcs??[]).map(a=>[a.id,a])),issues=[],arcs=[];
 for(const m of design.weaponMounts){
  const a=overrides.get(m.id),source=validSourceArc(m.arc);
  const arc=a?draftArc(a.start,a.width):source?clone(m.arc):null;
  if(!arc)issues.push({code:'missing-arc',id:m.id});
  arcs.push({id:m.id,mountNumber:m.mountNumber,weaponId:m.weaponId,section:m.section,arc,origin:a?'draft':source?'source':'missing'});
 }
 const charts={},reachable=new Set();
 for(const section of SECTIONS){
  if(!Array.isArray(base.hitCharts?.[section])){
   if(['forward','aft','primary'].includes(section))issues.push({code:'missing-chart',section});
   continue;
  }
  const source=sourceRows(design,base,section),edited=combat.charts?.[section];
  const rolls=source.map((r,i)=>{
   const e=edited?.[i];
   const row=e==null?r:e.primary?{token:'primary',primary:true,origin:'draft'}:{token:null,ids:[...e.ids],origin:'draft'};
   if(row.primary){if(section==='primary')issues.push({code:'recursive-primary',section,roll:i+1});}
   else if(!row.ids?.length||row.origin==='stale-source')issues.push({code:'unresolved-hit',section,roll:i+1,token:row.token});
   for(const id of row.ids??[])reachable.add(id);
   return row;
  });
  charts[section]=rolls;
 }
 for(const s of design.scs.systems)if(!reachable.has(s.id))issues.push({code:'unreachable-system',id:s.id});
 return {arcs,charts,sideChoice:['port','starboard'].filter(s=>!charts[s]),issues,coverageComplete:issues.length===0,approved:false};
}
export function assignHit(combat,section,lo,hi,assignment){
 if(!SECTIONS.includes(section)||!integer(lo,1,20)||!integer(hi,lo,20))fail('Invalid d20 range');
 const rows=[...(combat.charts?.[section]??Array(20).fill(null))];
 for(let i=lo-1;i<hi;i++)rows[i]=clone(assignment);
 return {...combat,charts:{...combat.charts,[section]:rows}};
}
export function setDraftArc(combat,id,start,width){
 draftArc(start,width);
 return {...combat,arcs:[...(combat.arcs??[]).filter(a=>a.id!==id),{id,start,width}]};
}
export function resetDraftArc(combat,id){return {...combat,arcs:(combat.arcs??[]).filter(a=>a.id!==id)};}
export function reconcileCombatOverrides(design,base,combat={}){
 const systems=new Set(design.scs.systems.map(s=>s.id)),mounts=new Set(design.weaponMounts.map(m=>m.id));
 const arcs=(combat.arcs??[]).filter(a=>mounts.has(a.id));
 const charts=Object.fromEntries(Object.entries(combat.charts??{}).filter(([s])=>Array.isArray(base.hitCharts?.[s])).map(([s,rows])=>[s,rows.map(r=>r?.ids?.some(id=>!systems.has(id))?null:r)]));
 return {arcs,charts};
}
// Preview exact canonical lattice lanes; noncanonical source arcs use angular fallback.
export function previewArc(arc,q,r){
 if(!arc||!Number.isSafeInteger(q)||!Number.isSafeInteger(r)||(!q&&!r))return false;
 if(arc.coverageDegrees===360)return true;
 const canonical=canonicalHexLaneArc({q,r,facing:0,arc:{...arc,verified:true}});
 if(canonical!==null)return canonical;
 const angle=norm(Math.atan2(1.5*r,Math.sqrt(3)*(q+r/2))*180/Math.PI+60);
 const end=norm(arc.end),start=norm(arc.start);
 return start<=end?angle>=start-1e-8&&angle<=end+1e-8:angle>=start-1e-8||angle<=end+1e-8;
}
export function compileCombatDraft(state,referenceId){
 const hitCharts={},hitLocationOverrides={};
 for(const [section,rolls] of Object.entries(state.charts)){
  const rows=[],groups={};let previous=null;
  for(const [i,r] of rolls.entries()){
   const key=r.primary?'primary':r.ids?.length&&r.origin!=='stale-source'?(r.origin==='source'?'source:'+r.token:'draft:')+JSON.stringify(r.ids):'unresolved';
   if(previous?.key===key){previous.row[1]=i+1;continue;}
   const token=key==='primary'?'primary':key==='unresolved'?'draft_unresolved_'+(i+1):r.origin==='source'?r.token:'draft_hit_'+(i+1);
   if(key!=='primary'&&key!=='unresolved')groups[token]=[...r.ids];
   const row=[i+1,i+1,token];rows.push(row);previous={key,row};
  }
  hitCharts[section]=rows;hitLocationOverrides[section]=groups;
 }
 return {schemaVersion:1,kind:'scs-combat-draft',referenceId,approved:false,coverageComplete:state.coverageComplete,issues:clone(state.issues),weaponArcs:state.arcs.map(a=>({id:a.id,arc:a.arc?{...a.arc,verified:false}:null,origin:a.origin})),hitCharts,hitLocationOverrides,sideChoice:[...state.sideChoice]};
}
