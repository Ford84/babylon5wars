// Wars of the Ancients printed pp58–59. Purchases are deterministic projections
// of activated, source-reviewed ships, not new published hulls or First One options.
import {planShadowEnhancements,shadowEnhancementIssues,primordialProfileIssues} from './shadow-primordial.mjs';
import {diffuserIssues} from './shadow-diffusers.mjs';
const fail=m=>{throw new RangeError(m)};
const PATTERN=/^(shadow-[a-z0-9-]+)-enh-r([0-5]{1,3})-t([0-3])-c(0|5|10|15)$/;
const parentOf=new WeakMap();
export const isShadowEnhancementId=id=>typeof id==='string'&&id.includes('-enh-r');
export const shadowEnhancementParent=h=>parentOf.get(h)??null;
export function shadowEnhancementPairs(h){
 if(!h||h.faction!=='Shadows'||h.selectable!==true||h.automaticCombatReady!==true||h.scenarioOnly||h.shadowEnhancements||h.shadow?.primaryOnly!==true||h.importContractVersion!==2||h.activationEvidence?.approvalMode!=='source-reviewed'||h.activationEvidence.hullId!==h.id||!h.shadowEquipment)return [];
 const ds=h.shadow.diffusers??[];
 const ports=ds.filter(d=>d.side==='port').sort((a,b)=>a.systemId.localeCompare(b.systemId));
 if(!ports.length||ports.length>3||ds.length!==ports.length*2)return [];
 const pairs=ports.map(p=>{
  const s=ds.find(d=>d.side==='starboard'&&d.systemId===p.systemId.replace('port','starboard'));
  const physical=h.scs.systems.find(d=>d.id===p.systemId&&d.kind==='energy-diffuser');
  const other=h.scs.systems.find(d=>d.id===s?.systemId&&d.kind==='energy-diffuser');
  if(!s||!physical||!other||p.dischargeRate!==s.dischargeRate||!Number.isSafeInteger(p.dischargeRate)||p.dischargeRate<=0||p.tendrils.map(t=>t.capacity).join(',')!==s.tendrils.map(t=>t.capacity).join(','))return null;
  return {portId:p.systemId,starboardId:s.systemId,rate:p.dischargeRate,label:p.systemId.replace('diffuser_port','').replaceAll('_',' ').trim()||'Main'};
 });
 return pairs.every(Boolean)?pairs:[];
}
export function shadowEnhancementSelection(h,base=h){
 const pairs=shadowEnhancementPairs(base),e=h?.shadowEnhancements;
 return {rates:pairs.map(p=>e?.diffuserIncreases.find(q=>q.portId===p.portId)?.increase??0),pair:e?.additionalTendrils?pairs.findIndex(p=>p.portId===e.additionalTendrils.portId)+1:0,capacity:e?.additionalTendrils?.capacity??0};
}
export function shadowEnhancementCapacities(h){
 const all=h?.shadow?.diffusers?.flatMap(d=>d.tendrils.map(t=>t.capacity))??[];
 return all.length?[5,10,15].filter(n=>n<=Math.min(...all)):[];
}
export function shadowEnhancementId(h,{rates,pair=0,capacity=0}={}){
 const pairs=shadowEnhancementPairs(h);
 if(!pairs.length||!Array.isArray(rates)||rates.length!==pairs.length||rates.some(n=>!Number.isSafeInteger(n)||n<0||n>5)||!Number.isSafeInteger(pair)||pair<0||pair>pairs.length||!(pair===0?capacity===0:shadowEnhancementCapacities(h).includes(capacity)))fail('Invalid Shadow enhancement selection');
 if(!rates.some(Boolean)&&pair===0)return h.id;
 return h.id+'-enh-r'+rates.join('')+'-t'+pair+'-c'+capacity;
}
// The registry owns the lookup. No user-provided hull, point value, rating,
// tendril ID or activation evidence is ever accepted from the purchase.
export function resolveShadowEnhancement(id,lookupBase){
 if(typeof id!=='string'||id.length>160)return null;
 const m=PATTERN.exec(id);if(!m)return null;
 const h=lookupBase(m[1]);if(!h)return null;
 const pairs=shadowEnhancementPairs(h),rates=[...m[2]].map(Number),pair=Number(m[3]),capacity=Number(m[4]);
 try{
  if(shadowEnhancementId(h,{rates,pair,capacity})!==id)return null;
  const diffuserIncreases=pairs.flatMap((p,i)=>rates[i]?[{portId:p.portId,starboardId:p.starboardId,increase:rates[i]}]:[]);
  const additionalTendrils=pair?{portId:pairs[pair-1].portId,starboardId:pairs[pair-1].starboardId,capacity}:null;
  const n=planShadowEnhancements(h,{diffuserIncreases,additionalTendrils});
  // Both source descriptions and the canonical battle equipment use the same
  // purchased ratings. Extra tendrils are energy tracks, not structural boxes.
  for(const d of n.shadow.diffusers){
   const device=n.shadowEquipment.diffusers.find(x=>x.id===d.systemId),system=n.scs.systems.find(x=>x.id===d.systemId);
   if(!device||!system)fail('Missing verified diffuser');
   device.dischargeRate=d.dischargeRate;system.dischargeRate=d.dischargeRate;
   for(const t of d.tendrils)if(!n.shadowEquipment.segments.some(x=>x.id===t.id))n.shadowEquipment.segments.push({id:t.id,systemId:d.systemId,side:d.side,capacity:t.capacity,enhancement:true});
  }
  if(diffuserIssues(n).length||shadowEnhancementIssues(n).length||primordialProfileIssues(n).length)fail('Inconsistent Shadow enhancement projection');
  n.id=id;n.shadowEnhancementBaseId=h.id;
  // Original evidence remains attached to the parent only. This is an
  // optional purchase, so it must not be added to the static ship catalogue.
  n.selectable=h.selectable;n.automaticCombatReady=h.automaticCombatReady;
  n.completeForAutomaticCombat=h.completeForAutomaticCombat;
  n.verification={...h.verification,shadowEnhancementProjection:true};
  n.historicalRefitOf=h.historicalRefitOf??h.id;
  if(h.limitedDeploymentPercent!=null)n.limitedDeploymentFamily=h.limitedDeploymentFamily??h.id;
  n.specialNotes=[...(h.specialNotes??[]),'Optional Shadow enhancements: +'+n.shadowEnhancements.points+' CP; see live SCS enhancement supplement.'];
  parentOf.set(n,h);
  return n;
 }catch(e){if(e instanceof RangeError)return null;throw e;}
}
export function shadowEnhancementSheet(h,damage){
 if(!h?.shadowEnhancements)return null;
 const state=damage?.specialist?.diffusers,e=h.shadowEnhancements;
 return {points:e.points,totalPoints:h.combatPoints,ratings:h.shadowEquipment.diffusers.map(d=>{const s=state?.systems.find(s=>s.id===d.id);return {systemId:d.id,rating:d.dischargeRate,currentRate:s?.dischargeRate??d.dischargeRate,online:!s||s.marked<s.boxes&&!s.repairLocked};}),tendrils:h.shadowEquipment.segments.filter(t=>t.enhancement===true).map(t=>{const a=state?.segments.find(s=>s.id===t.id);return {id:t.id,systemId:t.systemId,side:t.side,capacity:a?.capacity??t.capacity,stored:a?.stored??0,destroyed:a?.destroyed??false};})};
}
