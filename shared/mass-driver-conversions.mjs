// Rules Compendium PDF p91: Mass Drivers on Centauri Ships; Kitchen Sink §8.7.1.1.
// A conversion plan records source-defined consequences. It is NOT a registered
// hull or a claim about unprinted module geometry, damage track or hit chart.
import {hullProfile} from './hull-registry.mjs';
import {MASS_DRIVER_SOURCE} from './specialist-warfare.mjs';
import {physicalMountArc} from './weapon-targeting.mjs';
const PRIMUS='centauri-primus-v3-2e-sf',CENTURION='centauri-centurion-v2-2e-sf',OCTURION='centauri-octurion-v2-2e-sf';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const block={start:300,end:60,coverageDegrees:120,verified:true,orientation:'forward',source:'Compendium PDF p91: forward 120 degrees obstructed by module'};
export function massDriverConversionOptions(libraryId){
 const h=hullProfile(libraryId);
 if(!h||h.faction!=='Centauri Republic'||h.class!=='capital'||h.id.startsWith('custom-test:'))return null;
 const family=h.id===CENTURION?'centurion':h.id===OCTURION?'octurion':h.id===PRIMUS||h.variantOf===PRIMUS?'primus':null;
 if(!family)return null;
 const candidateMounts=h.weaponMounts.filter(m=>m.weaponId==='twin-array'&&(family==='primus'?m.section==='forward':family==='octurion'?['port','starboard'].includes(m.section):false)).map(m=>({id:m.id,mountNumber:m.mountNumber,section:m.section,arcVerified:m.arc?.verified===true}));
 const remove=family==='centurion'?h.weaponMounts.filter(m=>m.weaponId==='battle-laser'&&m.section==='forward'): [];
 if(family==='centurion'&&remove.length!==1)return null;
 return {libraryId,family,moduleCount:family==='octurion'?2:1,moduleCost:75,combatPoints:h.combatPoints,sourceSha256:h.source?.sha256??null,candidateMounts,removedMountIds:remove.map(m=>m.id),requiresUndersideIdentification:family==='primus',installation:{facility:'Kraken-class starbase',duration:'weeks',exactWeeks:null}};
}
export function massDriverConversionPlan({libraryId,moduleCount,undersideMountIds=[]}){
 const opts=massDriverConversionOptions(libraryId);
 check(opts,'No reviewed Centauri Mass Driver conversion for this hull');
 check(moduleCount===opts.moduleCount,'Illegal module count: Octurion requires a balanced pair; cruisers permit one only');
 check(Array.isArray(undersideMountIds)&&new Set(undersideMountIds).size===undersideMountIds.length,'Invalid underside mount selection');
 const h=hullProfile(libraryId),validIds=new Set(opts.candidateMounts.map(m=>m.id));
 let blockedMountIds=[];
 if(opts.family==='primus'){
  // No SCS labels which two are underside mounts. Accept an explicit
  // scenario-adjudicated pair for calculation only, never promote the plan.
  check(undersideMountIds.length===2&&undersideMountIds.every(id=>validIds.has(id)),'Identify two forward Twin Arrays as the underside pair');
  blockedMountIds=[...undersideMountIds].sort();
 }else{
  check(undersideMountIds.length===0,'This conversion does not take a discretionary underside pair');
  if(opts.family==='octurion')blockedMountIds=[...validIds].sort();
 }
 check(blockedMountIds.every(id=>h.weaponMounts.find(m=>m.id===id)?.arc?.verified===true),'Affected conventional weapon arc is unverified');
 const removed=h.weaponMounts.filter(m=>opts.removedMountIds.includes(m.id));
 const lostCouplings=removed.reduce((sum,m)=>{const w=h.weapons.find(w=>w.id===m.weaponId);check(Number.isSafeInteger(w?.powerRequired)&&w.powerRequired>=0,'Unreviewed removed weapon power');return sum+w.powerRequired;},0);
 const weapons=h.weaponMounts.filter(m=>!opts.removedMountIds.includes(m.id)).map(m=>({...structuredClone(m),...(blockedMountIds.includes(m.id)?{moduleObstruction:structuredClone(block)}:{})}));
 return {status:'research-plan',registrationAllowed:false,selectable:false,automaticCombatReady:false,libraryId,family:opts.family,moduleCount,addedCombatPoints:moduleCount*75,combatPoints:h.combatPoints+moduleCount*75,addedPowerRequired:moduleCount*MASS_DRIVER_SOURCE.powerRequired,removedPowerCouplings:lostCouplings,extraPower:h.extraPower,netAvailablePowerChange:-moduleCount*MASS_DRIVER_SOURCE.powerRequired,removedMountIds:opts.removedMountIds,removedSystemIds:opts.removedMountIds,blockedMountIds,weaponMounts:weapons,modules:Array.from({length:moduleCount},(_,i)=>({id:'mass_driver_module_'+(i+1),weaponId:'mass-driver',powerRequired:MASS_DRIVER_SOURCE.powerRequired,position:moduleCount===2?(i===0?'underside-port':'underside-starboard'):'underside',arc:null,damageTrack:null,hitChart:null})),installation:opts.installation,unresolved:['module-firing-arc','module-damage-track','module-hit-chart',...(opts.requiresUndersideIdentification?['underside-mount-source-identification']:[]),...(opts.family==='centurion'?['removed-laser-hit-chart-routing']:[])]};
}
// The existing authoritative arc checker owns boundary and same-hex geometry.
// Source obstruction is an additional exclusion, not a newly invented arc.
export function convertedConventionalMountAdmission({plan,mountId,shooter,target,sameHexPrevious=null}){
 check(plan?.status==='research-plan'&&plan.registrationAllowed===false,'Expected a staged conversion plan');
 const m=plan.weaponMounts.find(m=>m.id===mountId);
 if(!m)return {allowed:false,reason:'Weapon removed by conversion or module arc unresolved'};
 const ordinary=physicalMountArc({shooter,target,arc:m.arc,sameHexPrevious});
 if(!ordinary.allowed)return ordinary;
 if(m.moduleObstruction){
  const obstruction=physicalMountArc({shooter,target,arc:m.moduleObstruction,sameHexPrevious});
  if(obstruction.allowed||obstruction.requiresChoice)return {allowed:false,reason:'Forward 120 degrees obstructed by Mass Driver module'};
 }
 return ordinary;
}
