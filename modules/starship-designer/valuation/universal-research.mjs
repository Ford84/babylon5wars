// Independent research comparison. Does not enter quoteShip, saved snapshots, combat approval or fleet budgets.
import {hullProfile} from '../../../shared/hull-registry.mjs';
import {materialiseDraft} from '../design/ship-designer.mjs';
import {FEATURE_KEYS,FORMS,SUPPORT,WEAPON_EFFECTS,RESEARCH_REFERENCES} from './universal-research-data.mjs';
export const RESEARCH_VERSION='universal-v1.0.1-research/stage6-increment2';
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
// Increment 1 deliberately accepts only a single-array sensor rating edit.
// Everything else must wait until feature coverage and design-review contracts exist.
export function quoteResearchDraft(draft,form='baseline'){
 try{
  const {h,features:baseFeatures,row}=reviewedReference(draft.baseId),material=materialiseDraft(draft),design=material.design;
  if(!design||material.base!==h||!['refit','new-hull'].includes(draft.mode)||!['baseline','candidate'].includes(form))return fail('Invalid draft comparison');
  if(draft.combat?.arcs?.length||Object.values(draft.combat?.charts??{}).some(rows=>rows.some(r=>r!==null)))return fail('Unreviewed arc or hit chart changes');
  const sensors=h.scs.systems.filter(s=>s.kind==='sensor');
  if(draft.operations.some(op=>op.type!=='edit-system'||op.field!=='iconValue'||sensors.length!==1||op.id!==sensors[0].id))return fail('This increment supports only single-array sensor rating edits; other design operations require review.');
  if(!draft.operations.length&&draft.mode==='refit')return {status:'recorded-reference',combatPoints:row.cp,gameplayApproved:false,model:'recorded-reference',warnings:['Recorded research anchor; enhancements and purchased fighters excluded.']};
  const f=extractUniversalFeatures(design,{draft:true});
  if(FEATURE_KEYS.some(k=>!['sensor','elintCapacity'].includes(k)&&Math.abs(f[k]-baseFeatures[k])>1e-9))return fail('Unexpected non-sensor feature change');
  return draft.mode==='refit'?estimate('refit',f,baseFeatures,row.cp):estimate(form,f);
 }catch(e){return fail(e.message);}
}
