// Independent research comparison. Does not enter quoteShip, saved snapshots, combat approval or fleet budgets.
import {hullProfile} from '../../../shared/hull-registry.mjs';
import {materialiseDraft} from '../design/ship-designer.mjs';
import {FEATURE_KEYS,FORMS,SUPPORT,WEAPON_EFFECTS,RESEARCH_REFERENCES} from './universal-research-data.mjs';
export const RESEARCH_VERSION='universal-v1.0.1-research/stage6-increment3';
const fail=reason=>({status:'unsupported',combatPoints:null,gameplayApproved:false,reasons:Array.isArray(reason)?reason:[reason]});
const sum=a=>a.reduce((s,x)=>s+x,0);
const mean=a=>sum(a)/a.length;
const requireNumber=(x,k)=>{if(typeof x!=='number'||!Number.isFinite(x))throw new RangeError('Missing or invalid '+k);return x;};
const raceCode=h=>({'Centauri Republic':'C','Centauri':'C','Minbari':'M','Narn':'N','Narn Regime':'N'})[h?.faction];
const byId=new Map(RESEARCH_REFERENCES.map(x=>[x.id,x]));
export function featureSignature(f){
 const s=FEATURE_KEYS.map(k=>Math.round(requireNumber(f[k],k)*100000)).join(',');let hash=2166136261;
 for(let i=0;i<s.length;i++)hash=Math.imul(hash^s.charCodeAt(i),16777619)>>>0;
 return hash.toString(16).padStart(8,'0');
}
export function extractUniversalFeatures(h,{draft=false}={}){
 if(!h||!raceCode(h)||!Array.isArray(h.scs?.systems)||!h.scs.systems.length||!Array.isArray(h.weaponMounts)||!h.weaponMounts.length)throw new RangeError('Unsupported or incomplete SCS');
 if(h.experimentalTest||h.dedicatedWeaponPower||Object.keys(h.dedicatedWeaponPowerByMount??{}).length)throw new RangeError('Custom or dedicated power technology is unpriced');
 const systems=h.scs.systems,bySystem=new Map(systems.map(s=>[s.id,s]));
 if(bySystem.size!==systems.length||systems.some(s=>!Number.isInteger(s.boxes)||s.boxes<=0||!Number.isFinite(s.armour)||s.armour<0||(!draft&&s.verified!==true)))throw new RangeError('Incomplete or unverified system tracks');
 const count=k=>systems.filter(s=>s.kind===k).length;
 const total=(k,armoured=false)=>sum(systems.filter(s=>s.kind===k).map(s=>s.boxes*(armoured?s.armour:1)));
 const structure=total('structure'),structureArmour=total('structure',true),weaponBoxes=total('weapon'),otherBoxes=sum(systems.filter(s=>!['structure','weapon'].includes(s.kind)).map(s=>s.boxes)),cargoBoxes=total('cargo');
 if(!structure||count('weapon')!==h.weaponMounts.length||new Set(h.weaponMounts.map(m=>m.id)).size!==h.weaponMounts.length)throw new RangeError('Mount/system parity not established');
 const raw=Array.from({length:4},()=>Array(360).fill(0)),powered=Array.from({length:4},()=>Array(360).fill(0));let weaponLoad=0;
 const installations=h.weaponMounts.map(m=>{
  const s=bySystem.get(m.id),w=WEAPON_EFFECTS[m.weaponId],card=h.weapons?.find(x=>x.id===m.weaponId),arc=m.arc;
  if(!w||!card||s?.kind!=='weapon'||s.boxes!==m.damageBoxes||s.armour!==m.armour||!arc?.verified||!Number.isFinite(arc.start)||!Number.isFinite(arc.coverageDegrees)||arc.start<0||arc.start>360||arc.coverageDegrees<=0||arc.coverageDegrees>360)throw new RangeError('Unpriced or unverified weapon mount: '+m.id);
  // Weapon expectations are frozen, not recomputed from current cards. Mismatched power means a different calibration.
  if(card.powerRequired!==w[4])throw new RangeError('Weapon power differs from frozen research card: '+m.weaponId);
  weaponLoad+=w[4];return {m,w};
 });
 const power=requireNumber(h.extraPower,'power'),availability=Math.max(0,Math.min(1,(weaponLoad+Math.min(0,power))/Math.max(1,weaponLoad)));
 for(const {m,w} of installations)for(let angle=0;angle<360;angle++)if((angle+.5-m.arc.start+360)%360<m.arc.coverageDegrees)for(let k=0;k<4;k++){
  raw[k][angle]+=w[k];powered[k][angle]+=w[k]*availability*(m.weaponId==='energy-mine'&&k<3?.5:1);
 }
 const sensor=requireNumber(h.sensorStrength,'sensor strength'),thrust=sum(systems.filter(s=>s.kind==='engine').map(s=>requireNumber(s.iconValue,'engine thrust')));
 const manoeuvreInitiative=thrust/(requireNumber(h.accelerationCost,'acceleration')+requireNumber(h.turnCost?.[7],'turn cost at speed 8')/8+requireNumber(h.turnDelay?.[7],'turn delay at speed 8')/8)*(1+requireNumber(h.initiativeBonus,'initiative')/20);
 const profile=20-mean(['forward','aft','port','starboard'].map(k=>requireNumber(h.defence?.[k],'defence '+k)));
 const fighters=requireNumber(h.hangar?.fighters??0,'fighter capacity'),launchCapacity=fighters+requireNumber(h.hangar?.flyers??0,'flyer capacity')+requireNumber(h.hangar?.assaultShuttles??0,'assault capacity');
 const militaryInternal=otherBoxes-cargoBoxes,durability=structure+militaryInternal*.5+weaponBoxes*.5;
 const jammerLongReduction=count('jammer')*.6945520642057085;
 const f={advancedDefence:count('shield')+Number(!!h.adaptiveArmour),cargoFraction:cargoBoxes/(otherBoxes+structure+weaponBoxes),closeMean:mean(raw[0]),closePeak:Math.max(...raw[0]),elintCapacity:Number(!!h.elint)*Math.max(0,Math.floor((sensor-1)/2)),fighterMean:mean(raw[2]),fighters,gravitic:Number(!!h.graviticDrive),intercept:mean(raw[3]),jammerDurability:jammerLongReduction*durability,jammerLongReduction,launchCapacity,longMean:mean(raw[1]),longPeak:Math.max(...raw[1]),manoeuvreInitiative,militaryInternal,mobilityFire:manoeuvreInitiative*(Math.max(...powered[0])-mean(powered[0])),power,powerReserve:Math.max(0,power),poweredCloseMean:mean(powered[0]),poweredClosePeak:Math.max(...powered[0]),poweredFighterMean:mean(powered[2]),poweredInterceptMean:mean(powered[3]),poweredLongMean:mean(powered[1]),poweredLongPeak:Math.max(...powered[1]),profile,sensor,structure,structureArmour,weaponReach:mean(powered[1])/(1+mean(powered[0])),weightedDurability:durability*(1+structureArmour/structure/5)};
 for(const k of FEATURE_KEYS)requireNumber(f[k],k);
 return f;
}
function reviewedReference(id){
 const row=byId.get(id),h=hullProfile(id);
 if(!row||!h||h.experimentalTest||h.combatPoints!==row.cp||raceCode(h)!==row.race||!(/^[0-9a-f]{64}$/i.test(h.source?.sha256??'')||(/^[0-9a-f]{64}$/i.test(h.scs?.source?.sha256??'')&&h.scs.source.sha256===h.damageDiagram?.sourceSha256)))throw new RangeError('Reference not reconciled to frozen research corpus');
 const features=extractUniversalFeatures(h),signature=featureSignature(features);
 if(signature!==row.signature)throw new RangeError('SCS calibration drift: '+row.signature+' expected; '+signature+' observed');
 return {row,h,features};
}
export function researchReferences(){
 return RESEARCH_REFERENCES.map(row=>({id:row.id,race:row.race,name:hullProfile(row.id)?.name??row.name,recordedCP:row.cp,sourceStatus:row.race==='N'?'Targeted source reconciliation':'Prior audited research record; publication eligibility not reclassified'}));
}
function estimate(formName,f,base=null,cp=null){
 const form=FORMS[formName];if(!form)return fail('Unknown research estimator');
 const reasons=[],warnings=['Research hardware estimate only; no legal-design, fleet-budget or combat approval.'];
 let v=form.intercept;
 FEATURE_KEYS.forEach((k,i)=>{
  const c=form.coefficients[i];if(c===null)return;
  const x=f[k],[min,max,nonzero,varying]=SUPPORT[i];
  if(!Number.isFinite(x)||x<min-1e-9||x>max+1e-9)reasons.push('Outside observed feature support: '+k);
  if(base&&Math.abs(x-base[k])>1e-9){if(varying===0)reasons.push('No within-family support for '+k);else if(varying<3)warnings.push('Sparse within-family support: '+k);}
  if(!base&&Math.abs(x)>1e-9&&nonzero<3)warnings.push('Sparse feature support: '+k);
  v+=c*(base?x-base[k]:x);
 });
 if(reasons.length)return fail(reasons);
 const value=base?cp+v:Math.exp(v);
 if(!Number.isFinite(value)||value<=0)return fail('Invalid estimate');
 return {status:'provisional',combatPoints:value,gameplayApproved:false,model:formName,empiricalErrorRange:base?[Math.max(0,value-form.absoluteError),value+form.absoluteError]:form.range.map(m=>m*value),warnings,...(base?{anchorCP:cp,deltaCP:v}:{})};
}
export function quoteResearchReference(id,form='baseline'){
 try{const {row,features}=reviewedReference(id);if(!['baseline','candidate'].includes(form))return fail('Select a whole-hull model');return {...estimate(form,features),recordedCP:row.cp,referenceId:id};}catch(e){return fail(e.message);}
}
// The study editor is isolated from the real Designer document and catalogue.
// Only represented changes are allowed. Donor arcs must match exactly; no
// guessed layouts, cross-race technology, or special-weapon substitutions.
const conventional=new Set(['battle-laser','twin-array','heavy-array','assault-laser','tactical-laser','light-particle-beam','particle-projector','medium-plasma-cannon','plasma-accelerator','plasma-stream','matter-cannon','neutron-laser','fusion-cannon','improved-neutron-laser','molecular-pulsar','light-pulse-cannon','medium-pulse-cannon','heavy-pulse-cannon','medium-laser-cannon','heavy-laser-cannon','heavy-plasma-cannon','light-plasma-cannon','standard-particle-beam','mag-gun']);
const compatible=(a,b)=>a.section===b.section&&a.arc.start===b.arc.start&&a.arc.coverageDegrees===b.arc.coverageDegrees;
const refitWarning='Experimental hardware only: geometry, engineering, power allocation, arming and hit charts require separate review. No crew enhancements or purchased craft priced.';
const validInt=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const weaponCard=(h,id)=>h.weapons.find(w=>w.id===id);
const mountById=(h,id)=>h.weaponMounts.find(m=>m.id===id);
const systemById=(h,id)=>h.scs.systems.find(s=>s.id===id);
function supportedEdit(s,h,field){
 return s&&(field==='iconValue'&&(['sensor','engine'].includes(s.kind))&&h.scs.systems.filter(x=>x.kind===s.kind).length===1||s.kind==='structure'&&['boxes','armour'].includes(field));
}
function donorMount(base,m,donorId,donorMountId){
 const {h:donor}=reviewedReference(donorId),d=mountById(donor,donorMountId),s=systemById(donor,donorMountId);
 if(raceCode(donor)!==raceCode(base)||donor.class!==base.class||!d||!s||s.verified!==true||!d.arc.verified||!conventional.has(m.weaponId)||!conventional.has(d.weaponId)||!compatible(m,d)||d.weaponId===m.weaponId)throw new RangeError('Replacement requires a different conventional weapon from a reconciled same-race, same-class, same-section and exact-arc donor.');
 return {d,s,card:weaponCard(donor,d.weaponId),donor};
}
function cleanResearchHull(base){
 const h=structuredClone(base);
 h.id='research-study:'+base.id;h.selectable=false;h.automaticCombatReady=false;h.completeForAutomaticCombat=false;
 h.verification={researchOnly:true,readyForCombat:false,sourceReviewed:false};delete h.combatPoints;delete h.source;delete h.hitCharts;delete h.hitLocationOverrides;delete h.scs.source;delete h.damageDiagram;delete h.scsImage;
 return h;
}
export function researchStudyOptions(id){
 try{
  const {h,row}=reviewedReference(id);
  const systems=h.scs.systems.flatMap(s=>['iconValue','boxes','armour'].filter(field=>supportedEdit(s,h,field)).map(field=>({id:s.id,label:(s.displayName??s.id.replaceAll('_',' '))+' · '+({iconValue:'Rating',boxes:'Damage Boxes',armour:'Armour'}[field]),field,value:s[field],min:field==='armour'?0:1,max:field==='armour'?20:field==='boxes'?400:40})));
  const mounts=h.weaponMounts.filter(m=>conventional.has(m.weaponId)).map(m=>({id:m.id,label:(weaponCard(h,m.weaponId)?.name??m.weaponId)+' · '+m.id}));
  // Resolve each donor once, retaining fail-closed corpus reconciliation.
  const donors=[];
  for(const r of RESEARCH_REFERENCES.filter(r=>r.race===row.race))try{const {h:d}=reviewedReference(r.id);if(d.class===h.class)donors.push(d);}catch{}
  const replacements=Object.fromEntries(mounts.map(m=>{
   const old=mountById(h,m.id),out=[],seen=new Set();
   for(const d of donors)for(const dm of d.weaponMounts){
    if(!conventional.has(dm.weaponId)||dm.weaponId===old.weaponId||!compatible(old,dm))continue;
    const key=[dm.weaponId,dm.armour,dm.damageBoxes,weaponCard(d,dm.weaponId)?.powerRequired].join(':');if(seen.has(key))continue;seen.add(key);
    out.push({id:d.id+'|'+dm.id,donorId:d.id,mountId:dm.id,label:(weaponCard(d,dm.weaponId)?.name??dm.weaponId)+' · '+d.name+' · '+dm.damageBoxes+' Boxes / Armour '+dm.armour});
   }
   return [m.id,out];
  }));
  return {systems,mounts,replacements,anchorCP:row.cp,race:row.race};
 }catch(e){return {systems:[],mounts:[],replacements:{},error:e.message};}
}
export function quoteResearchStudy(id,operations=[],{mode='refit',form='baseline'}={}){
 try{
  const {h:base,features:baseFeatures,row}=reviewedReference(id);
  if(!Array.isArray(operations)||operations.length>30||!['refit','new-hull'].includes(mode)||!['baseline','candidate'].includes(form))return fail('Invalid research study');
  const h=cleanResearchHull(base),changed=new Set(),descriptions=[];
  let powerDelta=0;
  for(const op of operations){
   if(!op||typeof op!=='object'||typeof op.id!=='string')return fail('Invalid research operation');
   if(op.type==='edit-system'){
    const s=systemById(h,op.id),key=op.id+':'+op.field;
    if(changed.has(key)||!supportedEdit(s,h,op.field)||!validInt(op.value,op.field==='armour'?0:1,op.field==='armour'?20:op.field==='boxes'?400:40))return fail('Unpriced, duplicate or invalid system edit: '+key);
    changed.add(key);const before=s[op.field];s[op.field]=op.value;s.verified=false;
    if(s.kind==='sensor'){s.sensorStrength=op.value;h.sensorStrength=op.value;}
    descriptions.push({system:op.id,field:op.field,before,after:op.value});
   }else if(['remove-mount','replace-mount'].includes(op.type)){
    const m=mountById(h,op.id),s=systemById(h,op.id),key=op.id+':weapon';
    if(!m||!s||changed.has(key)||!conventional.has(m.weaponId))return fail('Unpriced, duplicate or unknown weapon edit: '+op.id);
    changed.add(key);const oldCard=weaponCard(h,m.weaponId),oldPower=s.powerRequired??oldCard.powerRequired;
    if(oldPower!==oldCard.powerRequired)return fail('Non-standard mount power requires specialist review');
    if(op.type==='remove-mount'){
     powerDelta+=oldPower;h.weaponMounts=h.weaponMounts.filter(x=>x.id!==op.id);h.scs.systems=h.scs.systems.filter(x=>x.id!==op.id);
     descriptions.push({mount:op.id,before:m.weaponId,after:null});
    }else{
     const {d,s:ds,card}=donorMount(base,m,op.donorId,op.donorMountId),newPower=ds.powerRequired??card.powerRequired;
     if(newPower!==card.powerRequired)return fail('Non-standard donor mount power requires specialist review');
     powerDelta+=oldPower-newPower;
     Object.assign(m,{weaponId:d.weaponId,armour:d.armour,damageBoxes:d.damageBoxes});
     Object.assign(s,{weaponCardId:d.weaponId,armour:d.armour,boxes:d.damageBoxes,powerRequired:newPower,verified:false});
     if(!weaponCard(h,d.weaponId))h.weapons.push(structuredClone(card));
     descriptions.push({mount:op.id,before:oldCard.id,after:d.weaponId,donorId:op.donorId,donorMountId:op.donorMountId});
    }
   }else return fail('Unsupported research operation: '+op.type);
  }
  h.extraPower+=powerDelta;
  h.weapons=h.weapons.filter(w=>h.weaponMounts.some(m=>m.weaponId===w.id)).map(w=>({...w,mounts:h.weaponMounts.filter(m=>m.weaponId===w.id).length}));
  if(!operations.length&&mode==='refit')return {status:'recorded-reference',combatPoints:row.cp,gameplayApproved:false,model:'recorded-reference',warnings:[refitWarning]};
  const f=extractUniversalFeatures(h,{draft:true});
  const modified=FEATURE_KEYS.filter(k=>Math.abs(f[k]-baseFeatures[k])>1e-8);
  if(operations.length&&!modified.length)return fail('No represented change to price; unsupported or unchanged hardware');
  const used=FORMS[mode==='refit'?'refit':form];
  if(mode==='refit'&&modified.length&&!modified.some(k=>{const c=used.coefficients[FEATURE_KEYS.indexOf(k)];return c!==null&&Math.abs(c)>1e-12;}))return fail('Changed descriptors have no fitted refit contribution');
  const q=mode==='refit'?estimate('refit',f,baseFeatures,row.cp):estimate(form,f);
  return {...q,anchorCP:row.cp,nominalSparePower:h.extraPower,powerDelta,changes:descriptions,changedFeatures:modified,warnings:[...(q.warnings??[]),refitWarning]};
 }catch(e){return fail(e.message);}
}
// Existing Centauri draft bridge remains conservative. It validates the real
// Designer document, then translates the supported fields into the isolated
// study. New placement, arc and chart edits are not inferred.
export function quoteResearchDraft(draft,form='baseline'){
 try{
  const {h}=reviewedReference(draft.baseId),material=materialiseDraft(draft);
  if(material.base!==h||!['refit','new-hull'].includes(draft.mode)||!['baseline','candidate'].includes(form))return fail('Invalid draft comparison');
  if(draft.combat?.arcs?.length||Object.values(draft.combat?.charts??{}).some(rows=>rows.some(r=>r!==null)))return fail('Unreviewed arc or hit chart changes');
  const ops=[],last=new Map();
  for(const op of draft.operations){
   if(op.type==='edit-system'&&supportedEdit(systemById(h,op.id),h,op.field))last.set(op.id+':'+op.field,{type:op.type,id:op.id,field:op.field,value:op.value});
   else if(op.type==='remove-system'&&conventional.has(mountById(h,op.id)?.weaponId))ops.push({type:'remove-mount',id:op.id});
   else return fail('Draft modification requires specialist review: '+op.type);
  }
  return quoteResearchStudy(draft.baseId,[...last.values(),...ops],{mode:draft.mode,form});
 }catch(e){return fail(e.message);}
}

// Increment 3: isolated specialist technology sensitivities. These are NOT
// construction orders, legal refits, component prices or production quotes.
// They preserve all frozen coefficients and never expose a payable total.
const SPECIALIST_WEAPONS=new Set(['antimatter-converter','ballistic-torpedo','electro-pulse-gun','gravity-net','guardian-array','molecular-disruptor','sentinel-point-defence','shock-cannon','pulsar-mine','energy-mine','ion-torpedo','burst-beam']);
const SPECIALIST_DOMAINS=Object.freeze({
 elint:{label:'ELINT Sensor Package',features:['sensor','elintCapacity','militaryInternal','power','powerReserve'],limits:'Fleet composition, EW allocation, link ranges, disruption and blanket protection are not independently priced.'},
 jammer:{label:'Jammer',features:['jammerLongReduction','jammerDurability','militaryInternal','power','powerReserve'],limits:'No within-family variation for jammer range reduction; opponent penetration and power state are conditional.'},
 gravitic:{label:'Gravitic Propulsion',features:['gravitic','manoeuvreInitiative','mobilityFire'],limits:'No within-family variation for gravitic drive. A different drive cannot be assumed to retain the same movement rules or thrust allocation.'},
 hangar:{label:'Hangar Package',features:['fighters','launchCapacity','militaryInternal'],limits:'Launch rate, bay restrictions, shuttle/flyer utility and purchased craft are not separately calibrated; capacity coefficient is not a fighter price.'},
 defence:{label:'Shield / Adaptive Armour',features:['advancedDefence','militaryInternal','power','powerReserve'],limits:'Only defence count is represented; shield strength/arcs and adaptive armour exposure are not independently valued.'},
 weapon:{label:'Specialist Weapon',features:['closeMean','longMean','fighterMean','intercept','poweredCloseMean','poweredLongMean','poweredFighterMean','poweredInterceptMean'],limits:'Special effects, interception assignment, area damage, ballistic travel, sustained mode and target behaviour are not fully represented.'}
});
const sourceDigest=h=>h.source?.sha256??h.scs?.source?.sha256;
const one=(h,k)=>{const ss=h.scs.systems.filter(s=>s.kind===k);return ss.length===1?ss[0]:null;};
const installedPower=(s,card)=>{const n=s?.powerRequired??card?.powerRequired;if(!Number.isFinite(n)||n<0)throw new RangeError('Missing verified nominal system power');return n;};
function specialistFacts(h){
 return {
  elint:!!h.elint,sensor:h.sensorStrength,gravitic:!!h.graviticDrive,
  jammers:h.scs.systems.filter(s=>s.kind==='jammer').map(s=>({id:s.id,boxes:s.boxes,armour:s.armour,power:s.powerRequired??null})),
  shields:h.scs.systems.filter(s=>s.kind==='shield').map(s=>({id:s.id,strength:s.shieldFactor??null,boxes:s.boxes,armour:s.armour,power:s.powerRequired??null})),
  adaptiveArmour:h.adaptiveArmour?.pool??0,
  hangar:{fighters:h.hangar?.fighters??0,flyers:h.hangar?.flyers??0,assaultShuttles:h.hangar?.assaultShuttles??0,shuttles:h.hangar?.shuttles??0,launchRate:h.hangarRate??null,independentBays:h.hangar?.bays?.length??0},
  weapons:h.weaponMounts.filter(m=>SPECIALIST_WEAPONS.has(m.weaponId)).map(m=>({id:m.id,weaponId:m.weaponId,name:weaponCard(h,m.weaponId)?.name??m.weaponId,section:m.section,arc:m.arc.coverageDegrees}))
 };
}
function referenceDonors(row,h){const out=[];for(const r of RESEARCH_REFERENCES){if(r.race!==row.race||r.id===row.id)continue;try{const d=reviewedReference(r.id);if(d.h.class===h.class)out.push(d);}catch{}}return out;}
function researchOptionsFrom(row,h){
 const f=specialistFacts(h),options=[],add=(domain,action,id,label,donorId)=>options.push({key:JSON.stringify([domain,action,id,donorId??null]),domain,action,id,label,...(donorId?{donorId}:{})});
 const donors=referenceDonors(row,h),sensor=one(h,'sensor'),hangar=one(h,'hangar');
 if(sensor&&Number.isFinite(sensor.powerRequired))for(const {h:d} of donors){const s=one(d,'sensor');if(s&&s.section===sensor.section&&Number.isFinite(s.powerRequired)&&!!d.elint!==!!h.elint)add('elint','sensor-package',sensor.id,(d.elint?'ELINT':'Non-ELINT')+' Sensor Package · '+d.name,d.id);}
 for(const j of f.jammers)if(Number.isFinite(j.power))add('jammer','withhold-system',j.id,'Remove Jammer In Sensitivity Study · '+j.id);
 for(const s of f.shields)if(Number.isFinite(s.power))add('defence','withhold-system',s.id,'Remove Shield In Sensitivity Study · '+s.id);
 if(h.adaptiveArmour)add('defence','withhold-adaptive','adaptiveArmour','Without Adaptive Armour Descriptor');
 // Drive removal is a descriptor sensitivity, not a hypothetical installed engine.
 if(h.graviticDrive)add('gravitic','descriptor-only','graviticDrive','Without Gravitic Drive Descriptor');
 // A bay transfer is restricted to single, same-section source-backed bays.
 if(hangar&&!h.hangar?.bays?.length&&!h.fixedFighterComplement)for(const {h:d} of donors){
  const s=one(d,'hangar');if(!s||s.section!==hangar.section||d.hangar?.bays?.length||d.fixedFighterComplement)continue;
  if(JSON.stringify(specialistFacts(d).hangar)!==JSON.stringify(f.hangar))add('hangar','hangar-package',hangar.id,'Hangar Package · '+d.name,d.id);
 }
 for(const w of f.weapons){const m=mountById(h,w.id),s=systemById(h,w.id),c=weaponCard(h,m.weaponId);if(Number.isFinite(s?.powerRequired??c?.powerRequired))add('weapon','withhold-mount',w.id,'Without '+w.name+' · '+w.id);}
 return options;
}
export function specialistStudyOptions(id){
 try{const {row,h}=reviewedReference(id);return {id,race:row.race,referenceCP:row.cp,sourceSha256:sourceDigest(h),facts:specialistFacts(h),domains:Object.entries(SPECIALIST_DOMAINS).map(([id,v])=>({id,...v})),options:researchOptionsFrom(row,h)};}catch(e){return {error:e.message,options:[]};}
}
export function researchTechnologyProfile(race){
 if(!['C','M','N'].includes(race))throw new RangeError('Unknown research race');
 const records=[],blocked=[];
 for(const row of RESEARCH_REFERENCES.filter(r=>r.race===race))try{records.push(reviewedReference(row.id));}catch{blocked.push(row.id);}
 const counts={elint:0,jammer:0,gravitic:0,hangar:0,defence:0,weapon:0};
 for(const {h} of records){const f=specialistFacts(h);counts.elint+=Number(f.elint);counts.jammer+=Number(f.jammers.length>0);counts.gravitic+=Number(f.gravitic);counts.hangar+=Number(f.hangar.fighters+f.hangar.flyers+f.hangar.assaultShuttles>0);counts.defence+=Number(f.shields.length>0||f.adaptiveArmour>0);counts.weapon+=Number(f.weapons.length>0);}
 return {race,referenceCount:records.length,blocked,classes:[...new Set(records.map(r=>r.h.class))].sort(),weaponIds:[...new Set(records.flatMap(r=>r.h.weaponMounts.map(m=>m.weaponId)))].sort(),systemKinds:[...new Set(records.flatMap(r=>r.h.scs.systems.map(s=>s.kind)))].sort(),specialistCounts:counts,constructionApproved:false,gameplayApproved:false};
}
export function quoteSpecialistStudy(id,key){
 try{
  const {row,h:base,features:before}=reviewedReference(id),option=researchOptionsFrom(row,base).find(o=>o.key===key);
  if(!option)return fail('Unrecognised or unsupported specialist study');
  const domain=SPECIALIST_DOMAINS[option.domain],h=cleanResearchHull(base);let powerDelta=0,donor=null,after;
  const s=systemById(h,option.id);
  if(option.action==='descriptor-only')after={...before,gravitic:0};
  else{
   if(option.action==='sensor-package'){
    const d=reviewedReference(option.donorId).h,ds=one(d,'sensor');donor=d;
    powerDelta=installedPower(s)-installedPower(ds);Object.assign(s,{boxes:ds.boxes,armour:ds.armour,iconValue:ds.iconValue,sensorStrength:d.sensorStrength,powerRequired:ds.powerRequired,verified:false});
    h.sensorStrength=d.sensorStrength;h.elint=!!d.elint;
   }else if(option.action==='hangar-package'){
    const d=reviewedReference(option.donorId).h,ds=one(d,'hangar');donor=d;
    // Capacity descriptors only; never materialise a legal carrier conversion.
    Object.assign(s,{boxes:ds.boxes,armour:ds.armour,iconValue:ds.iconValue,verified:false});
    h.hangar=structuredClone(d.hangar);h.hangarRate=d.hangarRate;
   }else if(option.action==='withhold-adaptive')delete h.adaptiveArmour;
   else if(option.action==='withhold-system'){
    powerDelta=installedPower(s);h.scs.systems=h.scs.systems.filter(x=>x.id!==s.id);
   }else if(option.action==='withhold-mount'){
    const m=mountById(h,option.id),c=weaponCard(h,m.weaponId);
    powerDelta=installedPower(s,c);h.weaponMounts=h.weaponMounts.filter(x=>x.id!==m.id);h.scs.systems=h.scs.systems.filter(x=>x.id!==s.id);
    h.weapons=h.weapons.filter(w=>h.weaponMounts.some(m=>m.weaponId===w.id)).map(w=>({...w,mounts:h.weaponMounts.filter(m=>m.weaponId===w.id).length}));
   }else return fail('Unsupported specialist operation');
   h.extraPower+=powerDelta;after=extractUniversalFeatures(h,{draft:true});
  }
  const factsBefore=specialistFacts(base),factsAfter=option.action==='descriptor-only'?{...factsBefore,gravitic:false}:specialistFacts(h);
  const observedChanges=Object.keys(factsBefore).filter(k=>JSON.stringify(factsBefore[k])!==JSON.stringify(factsAfter[k])).map(k=>({field:k,before:factsBefore[k],after:factsAfter[k]}));
  const changes=FEATURE_KEYS.flatMap((k,i)=>Math.abs(after[k]-before[k])>1e-8?[{feature:k,before:before[k],after:after[k],delta:after[k]-before[k],withinFamilyCount:SUPPORT[i][3],inRange:after[k]>=SUPPORT[i][0]-1e-9&&after[k]<=SUPPORT[i][1]+1e-9,refitCoefficient:FORMS.refit.coefficients[i]}]:[]);
  const unsupported=changes.filter(c=>!c.inRange||!c.withinFamilyCount||c.refitCoefficient===null||Math.abs(c.refitCoefficient)<1e-12);
  // Only a subset sum, never presented as a complete price. Do not sum at
  // all if a changed priced variable lies outside support.
  const supported=changes.filter(c=>c.inRange&&c.withinFamilyCount&&c.refitCoefficient!==null&&Math.abs(c.refitCoefficient)>1e-12);
  const partial=changes.some(c=>!c.inRange)?null:supported.length?supported.reduce((n,c)=>n+c.delta*c.refitCoefficient,0):null;
  return {status:'specialist-sensitivity',combatPoints:null,gameplayApproved:false,constructionApproved:false,domain:option.domain,label:option.label,anchorCP:row.cp,sourceSha256:sourceDigest(base),donor:donor?{id:donor.id,name:donor.name,sourceSha256:sourceDigest(donor)}:null,changes,observedChanges,unsupportedFeatures:unsupported.map(c=>c.feature),modelledSubsetDeltaCP:partial,nominalPowerChange:option.action==='descriptor-only'||option.action==='hangar-package'?null:powerDelta,warnings:[domain.limits,...(!changes.length?['Source characteristics differ, but no calibrated descriptor changes; this does not establish zero cost.']:[]),'No total refit price. A modelled subset contribution is not an equipment price, and excludes all unrepresented interactions.','Existing hulls, combat state and fleet budgets are unchanged.']};
 }catch(e){return fail(e.message);}
}
