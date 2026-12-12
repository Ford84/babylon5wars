import {OUTPOST_ID,outpostScenarioValuation} from './shadow-outpost.mjs';
import {reviewedShadowOutpostProfile} from './shadow-outpost-source.mjs';
import {reviewedShadowCapitalProfile} from './shadow-capital-profile.mjs';
import {shadowPain} from './shadow-primordial.mjs';
import {reviewedShadowPatrolProfile} from './shadow-patrol-profile.mjs';
import {reviewedShadowDestroyerProfile} from './shadow-destroyer-profile.mjs';
import {activationEvidenceProblems} from './ship-activation.mjs';
// B5W 2E Rules Compendium PDF pp236–237,239,242. No activation.
// Explicit per-hull capabilities, not race/faction or First One technology alone.
export const hasShadowLayout=h=>h?.shadowEquipment?.primaryOnly===true||h?.shadow?.primaryOnly===true;
export const hasBioDrives=h=>h?.shadow?.bioDrive===true;
export const hasIntegratedPilot=h=>h?.shadow?.integratedPilot===true;
export const hasShadowRepair=h=>h?.shadow?.repairRestrictions===true;
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const dirs=['forward','aft','port','starboard'];
const fail=m=>{throw new RangeError(m)};
const systems=h=>h?.scs?.systems??[];
export function shadowStage1Issues(h){
 if(h?.shadow===undefined)return [];
 const issues=[],bad=(path,message)=>issues.push({path,message});
 if(!h.shadow||typeof h.shadow!=='object'||Array.isArray(h.shadow))return [{path:'shadow',message:'Invalid Shadow capability profile'}];
 const keys=['primaryOnly','bioDrive','integratedPilot','repairRestrictions','phasingDrive','fighterBomb','primordial','regenerationOutpost'];
 if(Object.keys(h.shadow).some(k=>k!=='diffusers'&&(!keys.includes(k)||typeof h.shadow[k]!=='boolean')))bad('shadow','Unreviewed Shadow capability');
 if((h.selectable===true||h.automaticCombatReady===true)&&!((reviewedShadowPatrolProfile(h)||reviewedShadowDestroyerProfile(h)||reviewedShadowCapitalProfile(h)||reviewedShadowOutpostProfile(h))&&h.importContractVersion===2&&h.activationEvidence?.approvalMode==='source-reviewed'&&!activationEvidenceProblems(reviewedShadowOutpostProfile(h)&&outpostScenarioValuation(h.id)!==null?{...h,id:OUTPOST_ID,combatPoints:null}:h).length))bad('shadow','Shadow activation requires the exact accepted source profile and normal import evidence');
 if(hasShadowLayout(h)){
  if(Object.keys(h.hitCharts??{}).length!==1||!Array.isArray(h.hitCharts?.primary)||systems(h).some(s=>s.section!=='primary')||systems(h).filter(s=>s.kind==='structure').length!==1)bad('shadow.primaryOnly','Requires one primary damage section and printed primary chart');
  for(const row of h.hitCharts?.primary??[]){
   if(row[2]==='primary'||row[2]==='shadow_reroll'){if(row[0]!==19||row[1]!==20||!hasIntegratedPilot(h)||h.shadowEquipment&&row[2]!=='shadow_reroll')bad('hitCharts.primary','Shadow pilot reroll must be printed 19–20');continue;}
   const ids=h.hitLocationOverrides?.primary?.[row[2]];
   if(!Array.isArray(ids)||!ids.length||ids.some(id=>!systems(h).some(s=>s.id===id)))bad('hitLocationOverrides.primary.'+row[2],'Exact physical source mapping required');
  }
 }
 if(hasBioDrives(h)){
  const drives=systems(h).filter(s=>s.kind==='thruster');
  if(!drives.length||drives.some(s=>!integer(s.iconValue)||!s.iconValue)||systems(h).some(s=>['engine','drive'].includes(s.kind)))bad('shadow.bioDrive','Physical rated Bio-Drives, no conventional engine');
  if(h.engineEfficiency!==null)bad('engineEfficiency','Published Shadow SCS N/A must be null; thrust purchase is not reviewed');
 }
 if(hasIntegratedPilot(h)){
  const pilot=systems(h).filter(s=>s.kind==='pilot');
  if(pilot.length!==1||systems(h).some(s=>s.kind==='command'))bad('shadow.integratedPilot','Exactly one Pilot system, no conventional C&C');
  if((h.crewQuality??h.customRefit?.crew??'standard')!=='standard'||(h.officers??h.customRefit?.officers??[]).length>1)bad('shadow.integratedPilot','No elite crew; at most one elite officer');
 }
 return issues;
}
export function shadowPiercingClass(h){return hasShadowLayout(h)?'medium':h?.class??null;}
export function shadowPilotDestroyed(h,damage){
 const p=systems(h).find(s=>s.kind==='pilot');
 return hasIntegratedPilot(h)&&!!p&&(damage?.tracks?.[p.id]?.marked??0)>=p.boxes;
}
export function shadowRepairForbidden(h,s){
 return hasShadowRepair(h)&&['structure','pilot','tendril'].includes(s?.kind);
}
// One snapshot at turn start, before any damage; close after criticals, before repair.
// Stage 2 will record lost tendril capacity here rather than counting absorbed energy.
export function beginShadowPilotTurn(h,condition,turn){
 if(!hasIntegratedPilot(h))return condition;
 if(!integer(turn)||turn===0)fail('Invalid pilot turn');
 const old=condition.shadowPilot;
 if(old?.turn===turn)return condition;
 if(old?.turn>turn)fail('Cannot rewind pilot ledger');
 const marked=Object.fromEntries(systems(h).filter(s=>s.kind!=='tendril').map(s=>[s.id,condition.damage.tracks[s.id]?.marked??0]));
 if(Object.values(marked).some(n=>!integer(n)))fail('Invalid pilot damage tracks');
 return {...condition,shadowPilot:{turn,marked,tendrilLoss:0,penaltyTurn:old?.penaltyTurn??0,pain:old?.pain??0,closed:false}};
}
export function recordShadowTendrilLoss(h,condition,turn,capacity){
 if(!hasIntegratedPilot(h)||!integer(capacity)||condition.shadowPilot?.turn!==turn||condition.shadowPilot.closed)fail('Invalid tendril pain event');
 return {...condition,shadowPilot:{...condition.shadowPilot,tendrilLoss:condition.shadowPilot.tendrilLoss+capacity}};
}
export function finishShadowPilotTurn(h,condition,turn){
 if(!hasIntegratedPilot(h))return condition;
 const p=condition.shadowPilot;
 if(p?.turn!==turn)fail('Missing start-of-turn pilot damage snapshot');
 if(p.closed)return condition;
 const damage=Object.entries(p.marked).reduce((n,[id,start])=>n+Math.max(0,(condition.damage.tracks[id]?.marked??0)-start),0);
 return {...condition,shadowPilot:{...p,closed:true,penetratingDamage:damage,penaltyTurn:turn+1,pain:shadowPain(h,damage,p.tendrilLoss)}};
}
export function shadowPilotEffects(h,condition,turn){
 if(!hasIntegratedPilot(h))return {pain:0,wounds:0,penalty:0,destroyed:false};
 const p=systems(h).find(s=>s.kind==='pilot');
 const wounds=condition.damage.tracks[p?.id]?.marked??0;
 const pain=condition.shadowPilot?.penaltyTurn===turn?condition.shadowPilot.pain:0;
 return {pain,wounds,penalty:pain+wounds,destroyed:shadowPilotDestroyed(h,condition.damage)};
}
// Ratings already incorporate ordinary thruster criticals, destruction and terrain.
// Nominal aggregate thrust is the staged interpretation of the engine-less SCS.
// No purchased thrust until printed N/A vs rulebook efficiency is resolved.
export function bioFreeThrust(ratings,penalty=0){
 if(!integer(penalty)||Object.values(ratings).some(n=>!integer(n)))fail('Invalid Bio-Drive ratings');
 return Math.max(0,Object.values(ratings).reduce((a,b)=>a+b,0)-penalty);
}
// Direction is selected on first actual use, then immutable for the turn.
// Physical overthrust/cumulative capacity still uses the existing thruster ledger.
export function assignBioDirections({ratings,prior={},requested={},allocation={}}){
 if(!requested||typeof requested!=='object'||Array.isArray(requested))fail('Invalid Bio-Drive directions');
 const next={...prior};
 for(const [id,direction] of Object.entries(requested)){
  if(!Object.hasOwn(ratings,id)||ratings[id]<=0||!dirs.includes(direction)||!integer(allocation[id])||allocation[id]===0||next[id]&&next[id]!==direction)fail('Invalid or changed Bio-Drive direction: '+id);
  next[id]=direction;
 }
 for(const [id,n] of Object.entries(allocation)){
  if(!Object.hasOwn(ratings,id)||!integer(n)||n>0&&(ratings[id]<=0||!dirs.includes(next[id])))fail('Assign each used Bio-Drive a direction');
 }
 return next;
}
export function bioDirectionGroups(assignments){
 return Object.fromEntries(dirs.map(d=>[d,Object.keys(assignments).filter(id=>assignments[id]===d)]));
}
// Printed Shadow chart 19–20: roll again; another 19–20 hits Pilot.
export function shadowPrimaryToken(chart,roll,second=null){
 const valid=n=>integer(n)&&n>=1&&n<=20;
 if(!valid(roll))fail('Invalid primary d20');
 const token=n=>chart.find(row=>n>=row[0]&&n<=row[1])?.[2];
 const first=token(roll);
 if(!first)fail('Incomplete primary chart');
 if(!['primary','shadow_reroll'].includes(first))return {token:first};
 if(second===null)return {requiresChoice:true,choiceType:'primaryRoll',section:'primary'};
 if(!valid(second))fail('Invalid Shadow pilot d20');
 const result=token(second);
 if(!result)fail('Incomplete primary chart');
 return {token:['primary','shadow_reroll'].includes(result)?'pilot':result};
}
