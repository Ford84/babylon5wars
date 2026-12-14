// Compendium Mass Driver, Kitchen Sink §8.7.1 and the original Tavor WCR card.
// Canonical facing-structure damage adapter. A registered weapon card is
// not permission to invent a physical mount or a firing arc.
import {hullProfile,hullSystems} from './hull-registry.mjs';
import {facingDirections,physicalMountArc,lineOfSight} from './weapon-targeting.mjs';
import {isStarbase,chooseBaseSection,systemDamageCapacity} from './starbase-rules.mjs';
import {applyVorchanStandardVolley} from './vorchan-damage.mjs';
import {massDriverEligibility,massDriverDamage} from './specialist-warfare.mjs';
import {conventionalInterception} from './interception-policy.mjs';
const profile=u=>hullProfile(u?.private_state?.trial?.libraryId??u?.public_state?.libraryId??u?.libraryId);
const structureFor=(h,section)=>hullSystems(h.id).find(s=>s.kind==='structure'&&s.section===section);
// A future mounted weapon must prove its bearing and ordinary LOS before fire.
export function massDriverFireAdmission({shooter,target,mount,blockingHexes=[],units=[],verifiedTerrain=false}){
 const hull=profile(target),eligible=massDriverEligibility(shooter,{...target,class:hull?.class,isBase:isStarbase(hull)});
 if(!eligible.allowed)return eligible;
 const source=profile(shooter),installed=source?.weaponMounts?.find(m=>m.id===mount?.id&&m.weaponId==='mass-driver');
 if(!installed)return {allowed:false,reason:'No reviewed Mass Driver mount'};
 const arc=physicalMountArc({shooter,target,arc:installed.arc,sameHexPrevious:shooter.sameHexPrevious?.[target.id]??null});if(!arc.allowed)return arc;
 if(!verifiedTerrain)return {allowed:false,reason:'Terrain and line of sight not verified'};
 const los=lineOfSight({shooter,target,blockingHexes,units});return los.clear?{allowed:true}:{allowed:false,reason:los.reason};
}
export const massDriverInterception=contributions=>conventionalInterception(contributions,{noDegradation:true});
// Called only for an already confirmed hit; no hit-location die is requested.
// Base choices share the normal attacker/target/turn ledger. Boundary and
// HCV side choices remain defender decisions, never a random default.
export function resolveMassDriverHit({shooter,target,state,dice,turn,ledger={},direction,sectionChoice,damageLoss=0}){
 const hull=profile(target);if(!hull||state?.libraryId!==hull.id||state.shipDestroyed||!Number.isSafeInteger(turn)||turn<1)throw new RangeError('Invalid Mass Driver target state');
 const eligible=massDriverEligibility(shooter,{...target,class:hull.class,isBase:isStarbase(hull)});if(!eligible.allowed)throw new RangeError(eligible.reason);
 if(!Number.isSafeInteger(damageLoss)||damageLoss<0)throw new RangeError('Invalid Mass Driver damage loss');
 const damage=Math.max(0,massDriverDamage(dice)-damageLoss),bearing=facingDirections(shooter,target,{sameHexPrevious:shooter.sameHexPrevious?.[target.id]??null});
 if(!Number.isFinite(bearing.relative))return {requiresChoice:true,choiceType:'sameHexBearing',reason:bearing.reason};
 let incoming=bearing.direction,section;
 if(isStarbase(hull)){
  const result=chooseBaseSection({hull,bearing:bearing.relative,attackerId:shooter.id,targetId:target.id,turn,ledger,selection:sectionChoice,allowDifferentBearing:true});
  if(result.requiresChoice)return {...result,choiceType:'baseSection'};
  section=result.section;ledger=result.ledger;incoming??=bearing.choices?.[0];
 }else{
  if(bearing.requiresChoice){if(direction===undefined)return {...bearing,choiceType:'direction'};if(!bearing.choices.includes(direction))throw new RangeError('Invalid incoming direction');incoming=direction;}
  if(direction!==undefined&&direction!==incoming)throw new RangeError('Invalid incoming direction');
  section=incoming;
  if(!structureFor(hull,section)){
   const sides=hullSystems(hull.id).filter(s=>s.kind==='structure'&&s.section!=='primary').map(s=>s.section);
   if(!sides.length)section='primary';
   else if(['port','starboard'].includes(section)&&sides.includes('forward')&&sides.includes('aft')){const choices=['forward','aft'];if(sectionChoice===undefined)return {requiresChoice:true,choiceType:'hitChart',choices};if(!choices.includes(sectionChoice))throw new RangeError('Invalid structure section');section=sectionChoice;}
   else throw new RangeError('Unreviewed facing structure layout');
  }
 }
 const system=structureFor(hull,section);if(!system)throw new RangeError('No reviewed facing structure');
 const capacity=systemDamageCapacity(hull,system),marked=state.tracks[system.id]?.marked;if(!Number.isSafeInteger(marked)||marked<0||marked>capacity)throw new RangeError('Invalid facing structure track');
 if(marked===capacity||state.sectionsLost?.includes(section))return {requiresChoice:false,state:structuredClone(state),damage,applied:0,discarded:damage,trace:[],section,ledger};
 if(!damage)return {requiresChoice:false,state:structuredClone(state),damage,applied:0,discarded:0,trace:[],section,ledger};
 const result=applyVorchanStandardVolley({state,damage,incoming,linkedLocation:{section,token:system.id,candidates:[system.id],systemId:system.id},forcedChart:section,matter:true,noOverkill:true,armourBypass:true,attacker:shooter,target,turn,attackerId:shooter.id,weaponCategory:'matter',weaponOrigin:'younger-race'});
 if(result.requiresChoice)return result;
 const applied=result.state.tracks[system.id].marked-marked;
 return {...result,damage,applied,discarded:damage-applied,section,ledger};
}
