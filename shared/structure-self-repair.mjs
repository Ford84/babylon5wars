// Kitchen Sink §10.18.2.2, printed pp205–206.
// Structure self-repair is not ordinary self-repair and has no inferred
// lifetime limit, previous-turn restriction or ordinary critical budget.
import {systemDamageCapacity} from './starbase-rules.mjs';
import {isRepairLocked} from './repair-restoration.mjs';
const positive=n=>Number.isSafeInteger(n)&&n>0;
const fail=message=>{throw new RangeError(message);};
const systems=h=>h?.scs?.systems??[];
const lost=d=>[...new Set([...(d.sectionsLost??[]),...(d.destroyedSections??[])])];
const rate=s=>s.repairRate??s.iconValue;
export const structureRepairSystems=h=>systems(h).filter(s=>s.kind==='structure-self-repair'&&s.verified===true&&positive(s.boxes)&&positive(rate(s)));
export function beginStructureRepairTurn(condition,turn){
 if(!positive(turn))fail('Invalid structure repair turn');
 if(condition.structureRepair?.turn===turn)return condition;
 if(condition.structureRepair?.turn>turn)fail('Cannot rewind structure repair');
 return {...condition,structureRepair:{turn,committed:false,previousLost:lost(condition.damage),attachments:{}}};
}
// Save only marks added by physical section-loss processing in this turn.
// Old detached sections and genuinely destroyed systems cannot be resurrected.
export function captureStructureRepairLoss(hull,window,before,after,turn){
 if(window?.turn!==turn)return window;
 const nowLost=lost(after),newlyLost=nowLost.filter(x=>!window.previousLost.includes(x));
 if(!newlyLost.length)return window;
 const attachments={...window.attachments};
 for(const s of systems(hull).filter(s=>s.kind!=='structure')){
  const a=before.tracks[s.id]?.marked,b=after.tracks[s.id]?.marked;
  const sections=hull.weaponMounts?.find(m=>m.id===s.id)?.attachedSections??[s.section];
  if(Number.isSafeInteger(a)&&Number.isSafeInteger(b)&&b>a&&sections.some(x=>newlyLost.includes(x))&&sections.every(x=>nowLost.includes(x))&&!Object.hasOwn(attachments,s.id))attachments[s.id]={marked:a,sections:[...sections]};
 }
 return {...window,attachments};
}
function surviving(hull,condition){
 const d=condition.damage;
 return !d.shipDestroyed&&!systems(hull).some(s=>s.kind==='structure'&&s.section==='primary'&&(d.tracks[s.id]?.marked??0)>=systemDamageCapacity(hull,s));
}
export function structureRepairBudgets(hull,condition,turn){
 if(condition.structureRepair?.turn!==turn||condition.structureRepair.committed||!surviving(hull,condition))return [];
 return structureRepairSystems(hull).filter(s=>{
  const n=condition.damage.tracks[s.id]?.marked;
  return Number.isSafeInteger(n)&&n>=0&&n<systemDamageCapacity(hull,s)&&!lost(condition.damage).includes(s.section)&&!isRepairLocked(condition,s.id);
 }).map(s=>({systemId:s.id,label:s.displayName??s.id,available:rate(s)}));
}
export function structureRepairTargets(hull,condition,turn){
 if(condition.structureRepair?.turn!==turn||!surviving(hull,condition))return [];
 return systems(hull).filter(s=>s.kind==='structure'&&s.verified===true&&!condition.structureRepair.previousLost.includes(s.section)&&!(condition.damage.diffuserDestroyedSegments??[]).includes(s.id)).flatMap(s=>{
  const boxes=condition.damage.tracks[s.id]?.marked;
  // Weighted mega-boxes require a separate reviewed box-to-point policy.
  return positive(boxes)&&boxes<=systemDamageCapacity(hull,s)&&systemDamageCapacity(hull,s)===s.boxes?[{systemId:s.id,label:s.displayName??s.id,boxes}]:[];
 });
}
export function applyStructureRepair(hull,condition,turn,systemId,boxes){
 const option=structureRepairTargets(hull,condition,turn).find(t=>t.systemId===systemId);
 if(!option||!positive(boxes)||boxes>option.boxes)fail('Ineligible structure repair');
 const n=structuredClone(condition),d=n.damage,w=n.structureRepair,s=systems(hull).find(x=>x.id===systemId);
 d.tracks[systemId].marked-=boxes;
 // A structure repair can remove current damage too. Normal repair still
 // cannot exceed the remaining prior-turn marks.
 if(n.selfRepair?.eligible&&Object.hasOwn(n.selfRepair.eligible,systemId))n.selfRepair.eligible[systemId]=Math.min(n.selfRepair.eligible[systemId],d.tracks[systemId].marked);
 if(lost(d).includes(s.section)&&!w.previousLost.includes(s.section)&&!systems(hull).some(x=>x.kind==='structure'&&x.section===s.section&&d.tracks[x.id].marked>=systemDamageCapacity(hull,x))){
  d.destroyedSections=(d.destroyedSections??[]).filter(x=>x!==s.section);
  d.sectionsLost=(d.sectionsLost??[]).filter(x=>x!==s.section);
  const remaining=lost(d);
  for(const [id,a] of Object.entries(w.attachments)){
   if(a.sections.every(x=>remaining.includes(x)))continue;
   // Preserve all original combat damage, criticals and restoration locks.
   d.tracks[id].marked=Math.min(d.tracks[id].marked,a.marked);
   delete w.attachments[id];
  }
 }
 return n;
}
