// Compendium Mass Driver, Kitchen Sink §8.7.1 and the original Tavor WCR card.
// This is the canonical damage adapter, not a weapon registration. The mount
// arc and firing pipeline must be accepted before an actual shot can invoke it.
import {hullProfile,hullSystems} from './hull-registry.mjs';
import {facingDirections,physicalMountArc,lineOfSight} from './weapon-targeting.mjs';
import {isStarbase,chooseBaseSection,systemDamageCapacity} from './starbase-rules.mjs';
import {applyVorchanStandardVolley} from './vorchan-damage.mjs';
import {massDriverDamage,massDriverResearchMount,massDriverResearchTarget,massDriverResearchTerrain,massDriverDarkMatterHexes} from './specialist-warfare.mjs';
import {primaryOnlyShadow} from './specialist-combat-state.mjs';
import {adaptiveProtection} from './adaptive-armour.mjs';
import {conventionalInterception} from './interception-policy.mjs';
const profile=u=>hullProfile(u.private_state?.trial?.libraryId??u.public_state?.libraryId??u.libraryId);
const structureFor=(h,section)=>hullSystems(h.id).find(s=>s.kind==='structure'&&s.section===section);
// A future mounted weapon must prove its bearing and ordinary LOS before fire.
export function massDriverFireAdmission({shooter,target,mount,blockingHexes=[],units=[],verifiedTerrain=false,terrain='clear-space',terrainHazards=[]}){
 const hull=profile(target),eligible=massDriverResearchTarget(shooter,target,hull,isStarbase(hull));
 if(!eligible.allowed)return eligible;
 const source=profile(shooter),installed=source?.weaponMounts?.find(m=>m.id===mount?.id&&m.weaponId==='mass-driver');
 if(!massDriverResearchMount(source,installed))return {allowed:false,reason:'No reviewed research Mass Driver mount'};
 const arc=physicalMountArc({shooter,target,arc:installed.arc,sameHexPrevious:shooter.sameHexPrevious?.[target.id]??null});if(!arc.allowed)return arc;
 if(!verifiedTerrain)return {allowed:false,reason:'Terrain and line of sight not verified'};
 if(!massDriverResearchTerrain(terrain,terrainHazards,shooter,target))return {allowed:false,reason:'Mass Driver requires a reviewed single-map environment without dark matter at either endpoint'};
 const los=lineOfSight({shooter,target,blockingHexes:[...blockingHexes,...massDriverDarkMatterHexes(terrainHazards)],units});return los.clear?{allowed:true}:{allowed:false,reason:los.reason??'Line of sight blocked by terrain or dark matter'};
}
export const massDriverInterception=contributions=>conventionalInterception(contributions,{noDegradation:true});
// Called only for an already confirmed hit; no hit-location die is requested.
// Base choices share the normal attacker/target/turn ledger. Boundary and
// HCV side choices remain defender decisions, never a random default.
export function resolveMassDriverHit({shooter,target,state,dice,turn,ledger={},direction,sectionChoice,resolvedDamage,diffuserJournal=[]}){
 const hull=profile(target);if(!hull||state?.libraryId!==hull.id||state.shipDestroyed||!Number.isSafeInteger(turn)||turn<1)throw new RangeError('Invalid Mass Driver target state');
 const eligible=massDriverResearchTarget(shooter,target,hull,isStarbase(hull));if(!eligible.allowed)throw new RangeError(eligible.reason);
 const printedDamage=massDriverDamage(dice),damage=resolvedDamage??printedDamage,bearing=facingDirections(shooter,target,{sameHexPrevious:shooter.sameHexPrevious?.[target.id]??null});
 if(!Number.isSafeInteger(damage)||damage<0)throw new RangeError('Invalid resolved Mass Driver damage');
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
   if(!sides.length||primaryOnlyShadow(hull))section='primary';
   else if(['port','starboard'].includes(section)&&sides.includes('forward')&&sides.includes('aft')){const choices=['forward','aft'],beam=Math.abs(bearing.relative-90)<1e-8||Math.abs(bearing.relative-270)<1e-8;
    // Compendium Determining What Was Hit: HCV charts represent the forward and rear halves.
    if(beam){if(sectionChoice===undefined)return {requiresChoice:true,choiceType:'hitChart',choices};if(!choices.includes(sectionChoice))throw new RangeError('Invalid structure section');section=sectionChoice;}
    else{section=bearing.relative<90||bearing.relative>270?'forward':'aft';if(sectionChoice!==undefined&&sectionChoice!==section)throw new RangeError('Invalid structure section');}}
   else throw new RangeError('Unreviewed facing structure layout');
  }
 }
 const system=structureFor(hull,section);if(!system)throw new RangeError('No reviewed facing structure');
 const capacity=systemDamageCapacity(hull,system),marked=state.tracks[system.id]?.marked;if(!Number.isSafeInteger(marked)||marked<0||marked>capacity)throw new RangeError('Invalid facing structure track');
 if(marked===capacity||(state.sectionsLost?.includes(section)||state.destroyedSections?.includes(section)))return {requiresChoice:false,state:structuredClone(state),damage,applied:0,permanentAbsorbed:0,adaptiveAbsorbed:0,diffuserAbsorbed:0,discarded:damage,trace:[],section,ledger};
 const adaptiveArmour=adaptiveProtection(target.private_state?.trial?.advancedSystems?.adaptiveArmour,'matter');
 const result=applyVorchanStandardVolley({state,damage,incoming,linkedLocation:{section,token:system.id,candidates:[system.id],systemId:system.id},forcedChart:section,matter:true,noOverkill:true,adaptiveArmour,diffuserJournal,attacker:shooter,target,turn,attackerId:shooter.id,weaponCategory:'matter',weaponOrigin:'younger-race'});
 if(result.requiresChoice)return result;
 const applied=result.state.tracks[system.id].marked-marked;
 // Canonical advanced/hardened armour still applies to younger-race matter weapons.
 const permanentAbsorbed=Math.min(damage,result.trace[0]?.armour??0),adaptiveAbsorbed=Math.min(damage-permanentAbsorbed,result.trace[0]?.adaptiveArmour??0);
 const diffuserAbsorbed=result.trace.reduce((sum,t)=>sum+(t.diffuserAbsorbed??0),0);
 return {...result,damage,applied,permanentAbsorbed,adaptiveAbsorbed,diffuserAbsorbed,discarded:damage-permanentAbsorbed-adaptiveAbsorbed-diffuserAbsorbed-applied,section,ledger};
}
