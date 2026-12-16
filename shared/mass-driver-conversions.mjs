// Rules Compendium PDF p91: Mass Drivers on Centauri Ships; Kitchen Sink §8.7.1.1.
// A conversion plan records source-defined consequences. It is NOT a registered
// hull or a claim about unprinted module geometry, damage track or hit chart.
import {hullProfile} from './hull-registry.mjs';
import {shipWeapon} from './weapon-catalog.mjs';
import {MASS_DRIVER_SOURCE} from './specialist-warfare.mjs';
import {physicalMountArc} from './weapon-targeting.mjs';
import {MASS_DRIVER_ADJUDICATION,approvedMassDriverArc} from './mass-driver-conventions.mjs';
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
 check(['research-plan','approved-convention-plan'].includes(plan?.status)&&plan.registrationAllowed===false,'Expected a staged conversion plan');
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

// Project owner's approval resolves numerical and chart conventions, not a
// source review or registration receipt. Keep the printed parent immutable.
// Use the final two structure results of the facing and side charts, except
// Centurion's replaced forward laser result. One module is selected from the
// facing pair; side hits address only the appropriate Octurion module.
export function approvedMassDriverConversion(libraryId){
 const opts=massDriverConversionOptions(libraryId);
 check(opts,'No reviewed Centauri Mass Driver conversion for this hull');
 const h=hullProfile(libraryId);
 const undersideMountIds=opts.family==='primus'?MASS_DRIVER_ADJUDICATION.primusUndersideMountNumbers.map(n=>{
  const m=opts.candidateMounts.find(m=>m.mountNumber===n);
  check(m,'Approved underside mount number is not a forward Twin Array on this variant');return m.id;
 }):[];
 const plan=massDriverConversionPlan({libraryId,moduleCount:opts.moduleCount,undersideMountIds});
 const usedNumbers=h.weaponMounts.map(m=>m.mountNumber);
 const nextNumber=Math.max(...usedNumbers)+1;
 const modules=plan.modules.map((m,i)=>({...m,mountNumber:opts.family==='centurion'?h.weaponMounts.find(w=>w.id===plan.removedMountIds[0]).mountNumber:nextNumber+i,section:opts.family==='octurion'?(i===0?'port':'starboard'):'forward',armour:MASS_DRIVER_ADJUDICATION.moduleArmour,damageBoxes:MASS_DRIVER_ADJUDICATION.moduleBoxes,arc:approvedMassDriverArc(),damageTrack:{boxes:MASS_DRIVER_ADJUDICATION.moduleBoxes,armour:MASS_DRIVER_ADJUDICATION.moduleArmour,rows:[2,2,2,4,4,4],geometry:null},hitChart:opts.family==='octurion'?['forward',i===0?'port':'starboard']:['forward','port','starboard']}));
 const hitCharts=structuredClone(h.hitCharts),hitLocationOverrides=structuredClone(h.hitLocationOverrides??{});
 for(const section of ['forward','port','starboard']){
  const original=hitCharts[section]??hitCharts.side;
  check(Array.isArray(original),'Missing printed conversion hit chart');
  const moduleIds=modules.filter(m=>m.hitChart.includes(section)).map(m=>m.id);
  const chart=structuredClone(original),at=chart.findIndex(row=>row[2]===(opts.family==='centurion'&&section==='forward'?'battle_laser':section==='forward'?'forward_structure':'side_structure'));
  check(at>=0,'Missing printed chart result to adapt');
  const [lo,hi,token]=chart[at];
  if(opts.family==='centurion'&&section==='forward')chart[at]=[lo,hi,'mass_driver_module'];
  else {check(hi-lo>=2,'Not enough structure entries to adapt');chart.splice(at,1,[lo,hi-2,token],[hi-1,hi,'mass_driver_module']);}
  hitCharts[section]=chart;
  const overrides=hitLocationOverrides[section]??(hitLocationOverrides[section]={});
  if(opts.family==='centurion'&&section==='forward')delete overrides.battle_laser;
  overrides.mass_driver_module=moduleIds;
 }
 // Explicit power shortage: source generation is reduced by the removed
 // laser's power couplings as well as the extra module load.
 const availableExtraPower=h.extraPower-plan.addedPowerRequired;
 const weaponMounts=[...plan.weaponMounts,...modules.map(({id,mountNumber,section,armour,damageBoxes,arc})=>({id,mountNumber,section,armour,damageBoxes,arc,weaponId:'mass-driver'}))];
 return {...plan,status:'approved-convention-plan',adjudication:MASS_DRIVER_ADJUDICATION.id,modules,hitCharts,hitLocationOverrides,weaponMounts,availableExtraPower,nominalGenerationChange:0-plan.removedPowerCouplings,unresolved:['module-damage-track-artwork','revised-scs-typography-and-geometry','registration-and-acceptance']};
}

// Complete mechanical draft for a reviewed addendum layout. The artwork
// preparer supplies one explicit 612x792 origin per added module; the
// original damage rectangles are retained, removed laser cells are retired.
// No source registration or artwork acceptance is inferred from a valid draft.
export function buildApprovedMassDriverDraft(libraryId,{moduleTrackOrigins}={}){
 const plan=approvedMassDriverConversion(libraryId),parent=hullProfile(libraryId);
 check(Array.isArray(moduleTrackOrigins)&&moduleTrackOrigins.length===plan.moduleCount,'Supply one reviewed module track origin per module');
 const systems=structuredClone(parent.scs.systems).filter(s=>!plan.removedSystemIds.includes(s.id));
 const occupied=systems.flatMap(s=>s.damageBoxes.map(b=>b.rect));
 const intersects=(a,b)=>Math.min(a[2],b[2])-Math.max(a[0],b[0])>0.001&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>0.001;
 for(let i=0;i<plan.modules.length;i++){
  const m=plan.modules[i],origin=moduleTrackOrigins[i];check(Array.isArray(origin)&&origin.length===2&&origin.every(Number.isFinite),'Invalid module origin');
  let n=0;const rows=m.damageTrack.rows,damageBoxes=rows.flatMap((count,row)=>Array.from({length:count},(_,col)=>{
   const x=origin[0]+(col+(count===2?1:0))*6.75,y=origin[1]+row*6.75,rect=[x,y,x+6.75,y+6.75];
   check(rect[0]>=0&&rect[1]>=0&&rect[2]<=612&&rect[3]<=792&&!occupied.some(b=>intersects(b,rect)),'Overlapping or out-of-bounds module track');
   occupied.push(rect);return{id:m.id+':'+(++n),rect};
  }));
  systems.push({id:m.id,kind:'weapon',section:m.section,armour:m.armour,boxes:m.damageBoxes,rows:[...rows],damageBoxes,verified:true,weaponCardId:'mass-driver',mountNumber:m.mountNumber,powerRequired:m.powerRequired,displayName:'Mass Driver · Mount '+m.mountNumber,geometrySource:'Owner-approved simulator addendum; not original SCS'});
 }
 const weaponMounts=plan.weaponMounts.map(m=>{
  const a=structuredClone(m);
  if(a.moduleObstruction)a.arc={...a.arc,excludedSector:structuredClone(a.moduleObstruction)};
  return a;
 });
 const weapons=[...new Set(weaponMounts.map(m=>m.weaponId))].map(id=>{
  const existing=parent.weapons.find(w=>w.id===id),mounts=weaponMounts.filter(m=>m.weaponId===id).length;
  return existing?{...structuredClone(existing),mounts}:shipWeapon(id,mounts);
 });
 const h=structuredClone(parent);
 // Retain the parent as historical evidence; this is a distinct simulator
 // variant, not a new published SCS or a forged source-review approval.
 for(const k of ['activationEvidence','importContractVersion','verification','scsImage','scsLiveImage','scsLiveUrl','completeForAutomaticCombat'])delete h[k];
 return {...h,id:libraryId+'-mass-driver-adjudicated',name:parent.name+' (Mass Driver Conversion)',dataRevision:1,combatPoints:plan.combatPoints,extraPower:plan.availableExtraPower,powerShortage:Math.max(0,-plan.availableExtraPower),weapons,weaponMounts,scs:{...h.scs,systems},hitCharts:plan.hitCharts,hitLocationOverrides:plan.hitLocationOverrides,damageDiagram:{status:'simulator-addendum-draft',verifiedIndividualBoxes:true,verifiedArmour:true,totalBoxes:systems.reduce((n,s)=>n+s.boxes,0)},massDriverAdjudication:plan.adjudication,derivedFrom:libraryId,selectable:false,automaticCombatReady:false};
}
