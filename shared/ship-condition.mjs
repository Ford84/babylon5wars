import {isBlastWeapon} from './freedom-refit-weapon-rules.mjs';
import {blastCriticalLoss,removeBlastAmmo,destroyBlast} from './freedom-refit-weapon-rules.mjs';
import {reconcileBattleWarpDamage} from './battle-warp.mjs';
import {applyReactorCritical} from './reactor-critical-effects.mjs';
import {elintPodCapacity} from './confederation-sensors.mjs';
import {readinessEffects,surpriseThrust,surpriseRestricted} from './campaign-readiness.mjs';
import {isFirstOneTechnology} from './first-one-technology.mjs';
import {specialCondition} from './shadow-special-scenarios.mjs';
import {phaseRestrictions} from './shadow-phasing.mjs';
import {hasBioDrives,bioFreeThrust} from './shadow-stage1.mjs';
import {diffuserCritical,recordIntegratedPilotDamage} from './shadow-equipment.mjs';
import {specialistCondition,reconcileSpecialistDamage} from './specialist-combat-state.mjs';
import {captureStructureRepairLoss} from './structure-self-repair.mjs';
import {planetCrackerSystem} from './planet-cracker-beam.mjs';
import {isCapacitorHull,vorlonAutonomous,reconcileCapacitors,vorlonCapacitorCritical} from './vorlon-power.mjs';
import {aegisCritical} from './aegis-sensor-pods.mjs';
import {isStarbase,systemDamageCapacity,baseReactorCritical,baseSensorStrength} from './starbase-rules.mjs';
import {isOrbitalSatellite,satelliteWeaponsLocked} from './orbital-satellite.mjs';
import {harmLossForTurn} from './ship-missile-technology.mjs';
import {SHIP_MISSILE_RACKS,magazineExplosionPlan} from './ship-missile-technology.mjs';
import {hasMultipleSensors,sensorArrayStates,sensorPool} from './sensor-arrays.mjs';
import {applyDeferredStructureArmourLoss} from './deferred-structure-armour.mjs';
import {hasBackupCommand,commandEffects,applyCommandCritical} from './command-systems.mjs';
import {hasIndependentBays,hangarBayStates} from './hangar-bays.mjs';
import {officerRoster} from './officer-rules.mjs';
import {havocEffects,satelliteOffline} from './marine-mission-effects.mjs';
import {crewFor,crewQuality,crewJumpDelay} from './crew-rules.mjs';
import {enhancementCriticalModifier,criticalBonusBreakdown} from './ship-enhancement-rules.mjs';
import {arrayBarrelCritical,loseArrayBarrel} from './independent-guns.mjs';
import {rollDie} from './dice.mjs';
import {engineCriticalOutcome,sensorCriticalLoss,commandCriticalOutcome} from './system-critical-outcomes.mjs';
import {unreliableTurnEffects} from './unreliable-systems.mjs';
import {selfRepairCritical,selfRepairLockedSystems} from './self-repair.mjs';
import {recordRepairableCritical,recordSpecialistDiffuserCritical} from './critical-repair.mjs';
export {rollDie} from './dice.mjs';
import {reactorDestroysHull,reactorOverloadAllowed,isLightCombatVessel} from './reactor-survival.mjs';
import {engineSystem,sensorSystem} from './lcv-rules.mjs';
import {thrusterCriticalEffects} from './thruster-criticals.mjs';
import {orientationEffects} from './advanced-movement.mjs';
import {applyDefensiveCritical} from './advanced-defences.mjs';
import {fixedSystemPower,shockReactorCapacityForHull} from './advanced-ship-state.mjs';
import {hullProfile,hullSystems,hullThrusters,hullWeapon} from './vorchar.mjs';
import {VORCHAN_SCS_IDENTIFICATION as SCS,VORCHAN_THRUSTER_RATINGS} from './vorchan-scs-identification.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from './vorchan-trial-library.mjs';
import {initialVorchanDamage,vorchanPostTurnStructureLoss} from './vorchan-damage.mjs';
import {weaponCritical} from './vorchan-criticals.mjs';
import {replayMagazineExplosion} from './missile-magazine.mjs';
import {burstPowerConstraints,burstCriticalModifier,ionicCriticalModifier} from './burst-beam-rules.mjs';
import {effectiveThrusterRating} from './thruster-criticals.mjs';
import {currentThrusterRating} from './hyperspace-currents.mjs';
import {regenerativeProjectorCritical,adjustRegenerativeCoverage,regenerativeConfig} from './regenerative-shields.mjs';
import {impulseEmergency} from './impulse-drive.mjs';
export const SYSTEMS=new Map(SCS.systems.map(s=>[s.id,s]));
export const SYSTEM_POWER=Object.freeze({...Object.fromEntries(LIB.weaponMounts.map(m=>[m.id,LIB.weapons.find(w=>w.id===m.weaponId).powerRequired])),sensors:4,jump_aft_centre:3});
export function systemPowerForHull(id){
 const hull=hullProfile(id);
 if(!hull)return SYSTEM_POWER;
 return fixedSystemPower(hull);
}
export const labelSystem=(id,libraryId)=> (typeof libraryId==='string'?hullProfile(libraryId)?.scs?.systems.find(x=>x.id===id)?.displayName:null)||(/^laser_\d+$/.test(id)?'Battle Laser · Mount '+id.split('_')[1]:/^twin_\d+$/.test(id)?'Twin Array · Mount '+id.split('_')[1]:null)||({twin_primary:'Twin Array · Mount 6 (Primary)',plasma_stream:'Plasma Stream · Mount 1',matter_port:'Matter Cannon · Mount 2 (Port)',matter_starboard:'Matter Cannon · Mount 3 (Starboard)',twin_port:'Twin Array · Mount 4 (Port)',twin_starboard:'Twin Array · Mount 5 (Starboard)',guardian:'Guardian Array · Mount 6',twin_nose_centre:'Twin Array · Mount 1 (Nose)'}[id]||SYSTEMS.get(id)?.displayName)||id.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
export function newCondition(libraryId){return {damage:initialVorchanDamage(libraryId),effects:{weapons:{},thrusters:{},engineLoss:0,sensorLoss:0,reactorLoss:0,initiativeLoss:0,fireControlLoss:0,offensiveLimited:false,hangarSlow:0,hangarCollapse:0},lastCriticalTurn:0};}
export function effectiveCondition(trial,turn){
 const c=trial.condition||newCondition(trial.libraryId),e=c.effects,d=c.damage,temporary=unreliableTurnEffects(trial,turn);
 const hull=hullProfile(trial.libraryId)||LIB,systems=hullSystems(trial.libraryId),crew=crewFor(hull),havoc=havocEffects(trial,turn),engine=engineSystem(hull),sensor=sensorSystem(hull);
 const locked=new Set(selfRepairLockedSystems(c));
 const destroyed=systems.filter(s=>(d.tracks[s.id]?.marked||0)>=systemDamageCapacity(hull,s)||locked.has(s.id)).map(s=>s.id);
 const dead=id=>destroyed.includes(id);
 // Enormous bases have independent section reactors; only the primary reactor governs global power.
 const reactorId=(isStarbase(hull)?systems.find(s=>s.kind==='reactor'&&s.section==='primary'):systems.find(s=>s.kind==='reactor'))?.id??'reactor';
 const specialist=specialistCondition(hull,d,turn);
 const shipDestroyed=specialist.shipDestroyed||!!d.shipDestroyed||dead('primary_structure')||dead('primary-structure')||dead(reactorId)&&reactorDestroysHull(hullProfile(trial.libraryId));
 const command=commandEffects(hullProfile(trial.libraryId),trial,turn);
 const autonomous=vorlonAutonomous(hull,trial);
 const emOff=id=>(d.emMissileShutdown?.[id]?.turn??Infinity)<=turn;
 const commandDisabled=temporary.commandDisabled||(!hasBackupCommand(hull)&&systems.some(s=>s.kind==='command'&&emOff(s.id)))||(command?command.disabled:(!autonomous&&dead('command'))||e.disabledTurn===turn)||satelliteOffline(trial,turn)||(isOrbitalSatellite(hull)&&(trial.osatControlLost||trial.osatStabiliseThrough>=turn));
 const hazardEffects=trial.terrainHazardEffects?.turn===turn?trial.terrainHazardEffects:{},burst=burstPowerConstraints(trial,turn,destroyed),specialLoss=(d.shockPowerLoss??0)+burst.permanentLoss+(d.permanentPowerLoss??0),shockPowerLoss=d.shockPowerLoss??0,capacity=specialLoss?shockReactorCapacityForHull(hullProfile(trial.libraryId)||LIB):null;
 const baseLoss=specialLoss?Math.min(capacity,e.reactorLoss+specialLoss):e.reactorLoss,reactorLoss=baseLoss+burst.brownout+(hazardEffects.powerLoss??0),shockReactorDrained=specialLoss>0&&baseLoss>=capacity;
 const powerOff=!isCapacitorHull(hull)&&(shockReactorDrained||dead(reactorId)||emOff(reactorId)||trial.powerAllocation?.turn===turn&&trial.powerAllocation.reactorShutdown===true);
 const permanentShort=e.engineShort?.turn===turn?e.engineShort.mode:null;
 const engineShort=permanentShort==='off'||temporary.engineShort==='off'?'off':permanentShort??temporary.engineShort;
 const inactiveSystems=[...new Set([...(trial.powerAllocation?.turn===turn?trial.powerAllocation.deactivated??[]:[]),...burst.forced])];
 const multi=hasMultipleSensors(hull),sensorArrays=multi?sensorArrayStates(hull,trial,{destroyedSystems:destroyed,deactivated:inactiveSystems,crewBonus:crew.sensorStrength}):null;
 const sensorGlobalLoss=e.sensorLoss+temporary.sensorLoss+(command?.sensorLoss??0)+havoc.sensors+harmLossForTurn(trial,turn)+(autonomous?2:0)+(hazardEffects.sensorLoss??0);
 const phasing=phaseRestrictions(d,turn),thrusterRatings=Object.fromEntries(Object.entries(hullThrusters(trial.libraryId)).map(([id,r])=>[id,dead(id)||inactiveSystems.includes(id)||phasing.reserved.includes(id)?0:currentThrusterRating(effectiveThrusterRating(r,e.thrusters[id]),trial,turn)]));
 const elintSensorStrength=commandDisabled||powerOff?0:elintPodCapacity(hull,trial,{destroyedSystems:destroyed,deactivated:inactiveSystems});
 const base={...(hull.confederationSensors?.verified?{elintSensorStrength}:{}),destroyedSystems:destroyed,shipDestroyed,...(phasing.mode||phasing.fireBlocked?{shadowPhase:phasing}:{}),...(hull.shadowEquipment?{shadowPilot:{pain:specialist.pain,wounds:specialist.wounds,penalty:-specialist.fireModifier,destroyed:specialist.shipDestroyed}}:{}),commandDisabled,powerOff,...(autonomous?{autonomous:true}:{}),...(trial.marineHavoc?.turn===turn?{marineHavoc:havoc}:{}),...(trial.capturedWeaponsLocked?{capturedWeaponsLocked:true}:{}) ,
 freeThrust:hasBioDrives(hull)&&hull.shadowEquipment?(shipDestroyed||powerOff||commandDisabled?0:bioFreeThrust(thrusterRatings,specialist.freeThrustLoss+havoc.thrust)):isStarbase(hull)||isOrbitalSatellite(hull)||dead(engine?.id??'engine')||inactiveSystems.includes(engine?.id??'engine')||commandDisabled||powerOff||engineShort==='off'?0:Math.max(0,(autonomous?Math.floor(((engine?.iconValue??10)+crew.freeThrust)*.75):(engine?.iconValue??10)+crew.freeThrust)-e.engineLoss-temporary.engineLoss-havoc.thrust-specialist.freeThrustLoss),
 engineShort,
 sensorStrength:isStarbase(hull)?commandDisabled||powerOff?0:Math.max(0,baseSensorStrength(hull,trial,destroyed,inactiveSystems)+crew.sensorStrength-(command?.sensorLoss??0)-havoc.sensors-harmLossForTurn(trial,turn)):commandDisabled||powerOff?0:multi?sensorPool(sensorArrays,sensorGlobalLoss):dead(sensor?.id??'sensors')||inactiveSystems.includes(sensor?.id??'sensors')?0:Math.max(0,hull.sensorStrength+crew.sensorStrength-sensorGlobalLoss),
 ...(multi?{sensorArrays,sensorGlobalLoss}:{}),
 reactorLoss,...(burst.permanentLoss||burst.brownout||burst.forced.length?{burstPower:burst}:{}),...(shockPowerLoss?{shockPowerLoss,shockReactorDrained}:{}),initiativeModifier:specialist.initiativeModifier-(impulseEmergency(hull,trial)?10:0)-(trial.dimensionalArrivalPenalty?.turn===turn?trial.dimensionalArrivalPenalty.penalty:0)-(autonomous?2:0)-e.initiativeLoss-temporary.initiativeLoss-(e.majorInitiativeTurn===turn?2:0)-(command?.initiativeLoss??0)-(command?.majorPenalty??0)-havoc.initiative-(hazardEffects.initiativeLoss??0),
 ...(isOrbitalSatellite(hull)?{satelliteWeaponsLocked:satelliteWeaponsLocked(trial,turn),satelliteControlLost:!!trial.osatControlLost,satelliteControl:trial.satelliteControl??'open-space'}:{}),
 fireModifier:specialist.fireModifier+phasing.fireModifier-(isOrbitalSatellite(hull)&&trial.osatPivotTurn===turn?1:0)-e.fireControlLoss-temporary.fireControlLoss-(command?.fireControlLoss??0)+orientationEffects(trial.movement?.state??{},turn).fireModifier,
 offensiveLimited:e.offensiveLimited||!!command?.offensiveLimited||temporary.offensiveLimited,ewLock:(command?command.ewLock:e.ewLock?.turn===turn?e.ewLock:null)??(temporary.ewLock?trial.unreliableTurn?.ewLock??null:null),
 thrusterRatings,
 hangarCapacity:hull.shadow?.regenerationOutpost===true?systems.filter(s=>s.kind==='hangar'&&!destroyed.includes(s.id)).reduce((n,s)=>n+s.boxes,0):hasIndependentBays(hullProfile(trial.libraryId))?hangarBayStates(hullProfile(trial.libraryId),trial,{destroyedSystems:destroyed}).reduce((n,b)=>n+b.capacity,0):dead('hangar')?0:Math.max(0,(systems.find(system=>system.id==='hangar')?.boxes??0)-(d.tracks.hangar?.marked||0)),weapons:e.weapons};
 const result=specialCondition(trial,turn,base,isFirstOneTechnology(hull));
 if(trial.campaignEndurancePenalty){const n=trial.campaignEndurancePenalty;result.freeThrust=Math.max(0,result.freeThrust-n);result.sensorStrength=Math.max(0,result.sensorStrength-n);result.initiativeModifier-=n;}
 if(trial.campaignReadiness){
  const mode=trial.campaignReadiness.mode;
  result.initiativeModifier+=readinessEffects(mode,turn).initiative;
  result.freeThrust=surpriseThrust(result.freeThrust,mode,turn);
  if(surpriseRestricted(trial,turn))result.sensorStrength=0;
 }
 return result;
}
// Compatibility projection is derived exclusively from the canonical condition.
// The existing movement reducer consumes this projection, never editable fields.
export function projectTrial(trial,turn){
 const n=reconcileBattleWarpDamage(structuredClone(trial),turn),h=hullProfile(n.libraryId);
 // Any authoritative repair path may restore the damaged track. Do not tie
 // ionic recovery exclusively to a hull's automatic self-repair system.
 for(const id of Object.keys(n.condition.damage.ionicShutdown??{})){
  if(n.condition.damage.tracks[id]?.marked===0)delete n.condition.damage.ionicShutdown[id];
 }
 const resetTurn=n.condition.damage.ionicJumpResetTurn;
 if(Number.isSafeInteger(resetTurn)&&resetTurn<=turn&&resetTurn!==(n.ionicJumpResetAppliedTurn??0)&&Number.isSafeInteger(h?.jumpDelay)&&h.jumpDelay>0){
  n.jump??={readyTurn:1};
  n.jump.readyTurn=Math.max(n.jump.readyTurn??1,resetTurn+crewJumpDelay(h.jumpDelay,crewQuality(h)));
  delete n.jump.extraRechargePoints;delete n.jump.extraRechargeTurn;
  n.ionicJumpResetAppliedTurn=resetTurn;
 }
 for(const [id,hit] of [...Object.entries(n.condition.damage.ionicShutdown??{}),...Object.entries(n.condition.damage.emMissileShutdown??{})]){
  if(hit.turn>turn||(n.ionicChargeReset?.[id]??0)>=hit.turn)continue;
  for(const gun of Object.values(n.weaponReadiness?.[id]??{})){gun.lastActivatedTurn=hit.turn+1;gun.lastFiredTurn=hit.turn;}
  n.ionicChargeReset??={};n.ionicChargeReset[id]=hit.turn;
 }
 if(impulseEmergency(h,n))n.condition.effects.impulseEmergency=true;
 if(h?.shadowEquipment){
  reconcileSpecialistDamage(h,n.condition.damage,turn);
  const locked=new Set(selfRepairLockedSystems(n.condition));
  for(const d of n.condition.damage.specialist.diffusers.systems){if(locked.has(d.id))d.repairLocked=true;else delete d.repairLocked;}
 }
 if(isCapacitorHull(h)&&n.vorlonPower)n.vorlonPower=reconcileCapacitors(h,n.vorlonPower,n.condition);
 const c=effectiveCondition(n,turn);
 for(const id of c.destroyedSystems){if(isBlastWeapon(hullWeapon(n.libraryId,id)?.id))for(const gun of Object.values(n.weaponReadiness?.[id]??{}))if(gun.ammo)gun.ammo=destroyBlast(gun).ammo;}
 n.destroyedSystems=c.destroyedSystems;
 n.systemDamage=Object.fromEntries(Object.entries(n.condition.damage.tracks).filter(([,v])=>v.marked).map(([id,v])=>[id,v.marked]));
 n.thrusterDamageBoxes=Object.fromEntries(Object.keys(hullThrusters(trial.libraryId)).map(id=>[id,selfRepairLockedSystems(n.condition).includes(id)?systemDamageCapacity(h,hullSystems(trial.libraryId).find(s=>s.id===id)):n.condition.damage.tracks[id].marked]));
 n.thrusterCriticalEffects=n.condition.effects.thrusters;
 if(hasBioDrives(h)&&h.shadowEquipment)n.shadowFreeThrust=c.freeThrust;
 n.verifiedEngineThrustLoss=hasBioDrives(h)&&h.shadowEquipment?0:(isStarbase(hullProfile(n.libraryId))||isOrbitalSatellite(hullProfile(n.libraryId)))?0:(engineSystem(hullProfile(n.libraryId)||LIB)?.iconValue??10)+crewFor(hullProfile(n.libraryId)||LIB).freeThrust-c.freeThrust;n.verifiedReactorPowerLoss=c.reactorLoss;n.criticalDamageAdjudicated=true;
 return n;
}
// Compendium, External Fighter Rail Criticals. One installation per external bay.
export function attachedRails(trial,systemId){
 const hull=hullProfile(trial.libraryId),sys=hullSystems(trial.libraryId).find(x=>x.id===systemId);
 const marked=trial.condition.damage.tracks[systemId]?.marked;
 if(sys?.kind!=='structure'||!marked||marked>=systemDamageCapacity(hull,sys)||!hull?.hangar?.bays?.some(b=>b.section===sys.section&&b.fighterInstallation?.startsWith('external-')))return [];
 return hangarBayStates(hull,trial).filter(b=>b.section===sys.section&&b.fighterInstallation?.startsWith('external-')&&b.fighters>0&&b.capacity>0);
}
function resolveRailCritical(trial,turn,check,roll,selection){
 const rails=attachedRails(trial,check.systemId),n=structuredClone(trial);
 const result={systemId:check.systemId,kind:check.kind,roll,modifier:0,total:roll,modifierBreakdown:{},effects:[]};
 const outcome={trial:n,result,requiresSecondary:false};
 if(roll<16||!rails.length)return outcome;
 if(rails.length>1&&selection===null){
  result.effects.push('Owner chooses one attached rail to destroy');
  return {...outcome,railPending:rails.map(b=>b.systemId)};
 }
 const rail=selection===null?rails[0]:rails.find(b=>b.systemId===selection);
 if(!rail)throw new RangeError('Choose an attached external rail');
 const id=rail.systemId,c=n.condition;
 c.effects.hangarBays??={};
 (c.effects.hangarBays[id]??={slow:0,collapse:0}).railDestroyed=true;
 // Prior damage already consumed positions. Preserve any separate shuttle space.
 c.damage.tracks[id].marked=Math.max(rail.marked,rail.fighters);
 result.destroyedRail=id;
 result.effects.push('External fighter rail destroyed · '+labelSystem(id,n.libraryId));
 return {...outcome,trial:projectTrial(n,turn)};
}
export function criticalChecksForShip(trial,turn){
 const c=trial.condition;if(c.lastCriticalTurn===turn||effectiveCondition(trial,turn).shipDestroyed)return [];
 const checks=[];
 const systems=new Map(hullSystems(trial.libraryId).map(system=>[system.id,system]));
 for(const systemId of new Set(c.damage.criticalCandidates||[])){const sys=systems.get(systemId);
  if(sys?.kind==='structure'){
   if(attachedRails(trial,systemId).length)checks.push({id:systemId+':external-rail',systemId,kind:'external-rail',excess:0});
   continue;
  }
  if(sys?.kind==='warp-engine')continue;if(planetCrackerSystem(hullProfile(trial.libraryId),systemId)||hullProfile(trial.libraryId)?.shadowEquipment&&['pilot','hangar','phasing-drive'].includes(sys?.kind))continue;if(isOrbitalSatellite(hullProfile(trial.libraryId))&&sys?.kind==='thruster')continue;if(sys?.kind==='control'&&c.damage.tracks[systemId].marked>=sys.boxes)checks.push({id:systemId+':control-destroyed',systemId,kind:'control-destroyed',excess:0});else if((sys?.kind==='reload-rack'||sys?.kind==='weapon'&&SHIP_MISSILE_RACKS[hullWeapon(trial.libraryId,systemId)?.id]?.criticalMin!=null)&&trial.ballisticLaunchers?.[systemId]&&!trial.ballisticLaunchers[systemId].magazineDestroyed)checks.push({id:systemId+':magazine',systemId,kind:'magazine',excess:0});else if(sys?.kind==='command'&&c.damage.tracks[systemId].marked>=sys.boxes&&officerRoster(hullProfile(trial.libraryId)).some(id=>!(trial.disabledOfficers??[]).includes(id)))checks.push({id:systemId+':officers',systemId,kind:'officers',excess:0});else if(sys&&sys.kind!=='structure'&&sys.kind!=='cargo'&&sys.kind!=='passengers'&&sys.kind!=='quarters'&&sys.kind!=='jump-engine'&&sys.kind!=='tractor'&&sys.kind!=='grappling-claw'&&c.damage.tracks[systemId].marked<sys.boxes)checks.push({id:systemId+':damage',systemId,kind:'damage',excess:0});}
 for(const [systemId,l] of Object.entries(!isLightCombatVessel(hullProfile(trial.libraryId))&&trial.movement?.turn===turn?trial.movement.thrusterLedger||{}:{}))if(l.used>l.rating&&c.damage.tracks[systemId].marked<systems.get(systemId).boxes)checks.push({id:systemId+':overthrust',systemId,kind:'overthrust',excess:l.used-l.rating});
 const regen=c.damage.regenerativeShields;
 if(regen?.plan&&regen.turn===turn)for(const id of Object.keys(regen.plan.criticalModifiers))if(systems.has(id)&&c.damage.tracks[id].marked<systems.get(id).boxes)checks.push({id:id+':regenerative-overcharge',systemId:id,kind:'regenerative-overcharge',excess:0});
 return checks;
}
export function resolveShipCritical(trial,turn,check,roll,secondaryRoll=null,diffuserSegments=null,blastSelection=null,railSelection=null){
 if(!Number.isInteger(roll)||roll<(check.kind==='ionic-rocket'?2:1)||roll>20||secondaryRoll!==null&&(!Number.isInteger(secondaryRoll)||secondaryRoll<1||secondaryRoll>20))throw new RangeError('Invalid critical die');
 if(check.kind==='external-rail')return resolveRailCritical(trial,turn,check,roll,railSelection);
 const n=structuredClone(trial),c=n.condition,e=c.effects,id=check.systemId,sys=hullSystems(trial.libraryId).find(system=>system.id===id),marked=c.damage.tracks[id].marked,rocket=check.kind==='ionic-rocket',burst=check.kind==='overthrust'?0:burstCriticalModifier(trial,turn,id),ionic=check.kind==='overthrust'?0:ionicCriticalModifier(trial,turn,id),regenModifier=c.damage.regenerativeShields?.turn===turn?c.damage.regenerativeShields.plan?.criticalModifiers?.[id]??0:0,enhancement=(rocket?2-marked:0)+enhancementCriticalModifier(hullProfile(trial.libraryId)||LIB,trial,id)+burst+ionic+regenModifier,m=roll+marked+enhancement,overthrust=check.kind==='overthrust'?{excess:check.excess}:null;
 const entry={systemId:id,roll,modifier:marked+enhancement,total:m,kind:check.kind,effects:[],modifierBreakdown:{...(rocket?{ionicRocket:2}:{marked,excess:sys.kind==='thruster'?(overthrust?.excess||0):0}),...criticalBonusBreakdown(hullProfile(trial.libraryId)||LIB,trial,id),...(burst?{burst}: {}),...(ionic?{ionic}: {})}};
  if(planetCrackerSystem(hullProfile(trial.libraryId),id))return {trial:projectTrial(n,turn),result:{...entry,effects:[]},requiresSecondary:false};
  if(sys.kind==='energy-diffuser'&&hullProfile(n.libraryId)?.shadowEquipment){
   const specialist=c.damage.specialist,choices=specialist.diffusers.segments.filter(t=>t.systemId===id&&!t.destroyed).map(t=>t.id),required=Math.min(choices.length,m<=10?0:m>=25?2:1);
   if(required&&diffuserSegments===null)return {trial:n,result:{...entry,effects:[`Select ${required} attached tendril(s) to destroy`]},requiresSecondary:false,diffuserPending:{choices,required}};
   const critical=diffuserCritical(specialist.diffusers,{systemId:id,roll:m,destroySegments:diffuserSegments??[]});
   specialist.diffusers=critical.state;
   specialist.pilot=recordIntegratedPilotDamage(specialist.pilot,{turn,destroyedSegmentCapacity:critical.painDamage});
   recordSpecialistDiffuserCritical(trial,n,hullProfile(n.libraryId),sys,turn);
   entry.effects=[...(diffuserSegments??[]).map(x=>'Destroyed '+x),...(critical.dischargeLoss?['Discharge Rating Reduced By '+critical.dischargeLoss]:[]),...(critical.capacityLoss?['Remaining Tendril Capacity Reduced By '+critical.capacityLoss]:[])];
   return {trial:projectTrial(n,turn),result:entry,requiresSecondary:false};
  }
  const magazineRackId=sys.kind==='reload-rack'?'reload-rack':hullWeapon(trial.libraryId,id)?.id;
  if(check.kind==='magazine'&&roll>=SHIP_MISSILE_RACKS[magazineRackId]?.criticalMin){
   const plan=magazineExplosionPlan(magazineRackId,n.ballisticLaunchers[id],roll,sys.section);
   n.ballisticLaunchers[id]=plan.state;c.damage.tracks[id].marked=sys.boxes;entry.effects.push('Missile Rack And Magazine Destroyed');entry.magazineExplosion=plan.explosion;
   return {trial:projectTrial(n,turn),result:entry,requiresSecondary:false};
  }
  if(sys.kind==='reload-rack'||check.kind==='magazine'&&marked>=sys.boxes)return {trial:projectTrial(n,turn),result:entry,requiresSecondary:false};
  if(sys.kind==='command'&&officerRoster(hullProfile(n.libraryId)).length){const officers=officerRoster(hullProfile(n.libraryId)).filter(id=>!(n.disabledOfficers??[]).includes(id));if(officers.length&&(m>=20||check.kind==='officers')){n.disabledOfficers=[...new Set([...(n.disabledOfficers??[]),...officers])];if(m>=20)n.killedOfficers=[...new Set([...(n.killedOfficers??[]),...officers])];entry.effects.push(...officers.map(id=>id+(m>=20?' Killed':' Disabled')));}if(check.kind==='officers')return {trial:projectTrial(n,turn),result:entry,requiresSecondary:false};}
  if(sys.kind==='thruster'){
   // Ordinary damage checks and overthrust checks are independent.
   const total=m+(overthrust?.excess||0);
   const critical=thrusterCriticalEffects({total,effects:e.thrusters[id]||{},graviticDrive:hullProfile(trial.libraryId)?.graviticDrive===true});
   const {outlet,efficiency,ignored}=critical;
   e.thrusters[id]=critical.effects;
   if(effectiveThrusterRating(hullThrusters(trial.libraryId)[id],e.thrusters[id])===0)c.damage.tracks[id].marked=sys.boxes;
   entry.modifier+=overthrust?.excess||0;entry.total=total;entry.effects=[...(outlet?['Outlet Failure']:[]),...(efficiency?['Reduced Efficiency']:[]),...(ignored?['First Gravitic Efficiency Critical Ignored']:[])];
  }else if(sys.kind==='weapon'){
   if(isBlastWeapon(hullWeapon(n.libraryId,id)?.id)){
    const gun=n.weaponReadiness?.[id]?.[1],ammo=gun?.ammo;if(!ammo)throw new RangeError('Missing blast ammunition history');
    const required=blastCriticalLoss(ammo,m);
    if(required&&blastSelection===null)return {trial:n,result:{...entry,effects:[`Select ${required} ammunition round(s) to destroy`]},requiresSecondary:false,blastPending:{ammo:{...ammo},required}};
    if(required){gun.ammo=removeBlastAmmo(ammo,blastSelection,required);entry.effects.push(`${required} ammunition round(s) destroyed`);}
    return {trial:projectTrial(n,turn),result:entry,requiresSecondary:false};
   }
   const crit=weaponCritical({systemId:id,roll,marked,modifier:enhancement,libraryId:trial.libraryId});
   const w=e.weapons[id]||{rangeLoss:0,damageLoss:0},card=hullWeapon(trial.libraryId,id),barrelCritical=arrayBarrelCritical(card,m);
   if(!(barrelCritical)&&crit.effects.includes('range_penalty_worsened'))w.rangeLoss++;
   if(!(barrelCritical)&&crit.effects.includes('damage_minus_2_per_die_minimum_1'))w.damageLoss+=2;
   const newEffects=crit.effects.filter(effect=>!(effect==='antimatter_range_plus_3'&&w.antimatterRangeReduced)&&!(effect==='antimatter_x_minus_2'&&w.antimatterDamageReduced));
   if(newEffects.includes('antimatter_range_plus_3'))w.antimatterRangeReduced=true;
   if(newEffects.includes('antimatter_x_minus_2'))w.antimatterDamageReduced=true;
   e.weapons[id]=w;entry.effects=newEffects;
   if(barrelCritical){const loss=loseArrayBarrel(card,w.destroyedGuns||[]);w.destroyedGuns=loss.destroyedGuns;entry.effects=['Gun '+loss.gun+' Destroyed'];if(loss.mountDestroyed){c.damage.tracks[id].marked=sys.boxes;entry.effects.push(card.name+' Destroyed');}}
   if(crit.requiresRuleClarification)entry.clarification='Printed weapon chart omits 13. This scenario treats 13 as no additional effect.';
  }else if(sys.kind==='capacitor'){
   const hull=hullProfile(n.libraryId);n.vorlonPower=reconcileCapacitors(hull,n.vorlonPower,n.condition);
   const previous=n.vorlonPower.capacitors[id];n.vorlonPower=vorlonCapacitorCritical(n.vorlonPower,id,m);const current=n.vorlonPower.capacitors[id];
   if(current.penalty>previous.penalty)entry.effects.push('Capacitor Recharge Reduced By '+(current.penalty-previous.penalty));
   if(current.charge<previous.charge)entry.effects.push('Stored Power Lost: '+(previous.charge-current.charge));
  }else if(sys.kind==='aegis-sensor-pod'){
   if(aegisCritical(m)){e.aegisPods??={};e.aegisPods[id]={disabled:true};entry.effects.push('Aegis Sensor Pod Disabled');}
  }else if(sys.kind==='self-repair'){
   if(selfRepairCritical(m)){e.selfRepair??={};const previous=e.selfRepair[id]?.halvings??0;e.selfRepair[id]={halvings:previous+1};entry.effects.push('Self-Repair Rate Halved');}
  }else if(sys.kind==='regenerative-projector'){
   const critical=regenerativeProjectorCritical(c.damage.regenerativeShields,id,m);
   c.damage.regenerativeShields=critical.state;
   if(critical.destroyed){c.damage.tracks[id].marked=sys.boxes;entry.effects.push('Regenerative Projector Destroyed');}
   else if(m>=16)entry.effects.push('Regeneration Reduced By '+(m>=20?2:1));
  }else if(['shield','jammer','shield-generator','shield-projector'].includes(sys.kind)){
   entry.effects=applyDefensiveCritical(n.advancedSystems,id,sys.kind,m);
  }else if(sys.kind==='engine'||sys.kind==='drive'){
   if(m>=15&&hullProfile(trial.libraryId)?.advancedEngineModule&&!n.advancedEngineModuleDestroyed){n.advancedEngineModuleDestroyed=true;entry.effects.push('Advanced Engine Module Destroyed (Cannot Be Repaired)');}
   const outcome=engineCriticalOutcome(m);
   if(outcome.engineLoss){e.engineLoss+=outcome.engineLoss;entry.effects.push('Free Thrust Reduced By 2');}
   if(outcome.requiresSecondary){if(secondaryRoll===null){entry.effects.push('Engine Short · Secondary Roll Required');return {trial:n,result:entry,requiresSecondary:true};}const extra=secondaryRoll;e.engineShort={turn:turn+1,mode:extra<15?'off':'runaway'};entry.secondaryRoll=extra;entry.effects.push(extra<15?'Engine Offline Next Turn':'Forced Acceleration Next Turn');}
  }else if(sys.kind==='sensor'||sys.kind==='control'&&check.kind!=='control-destroyed'){
   const loss=sensorCriticalLoss(m);if(loss)e.qualifyingSensorCriticalLoss=(e.qualifyingSensorCriticalLoss??0)+loss;if(isStarbase(hullProfile(trial.libraryId))){e.baseSensorLoss??={};e.baseSensorLoss[id]=(e.baseSensorLoss[id]??0)+loss;}else if(hasMultipleSensors(hullProfile(trial.libraryId))){e.sensorArrayLoss??={};e.sensorArrayLoss[id]=(e.sensorArrayLoss[id]??0)+loss;}else e.sensorLoss+=loss;if(loss)entry.effects.push('Sensor Output Reduced By '+loss);
  }else if(sys.kind==='reactor'&&isStarbase(hullProfile(trial.libraryId))){
   e.baseReactors??={};const crit=baseReactorCritical({hull:hullProfile(trial.libraryId),systemId:id,roll,marked,modifier:enhancement,previous:e.baseReactors[id]});e.baseReactors[id]=crit;entry.modifier=crit.damageModifier+enhancement;entry.total=crit.total;entry.modifierBreakdown.marked=crit.damageModifier;entry.effects=[...(crit.loss?['Section Reactor Power Reduced By '+crit.loss]:[]),...(roll===20?['Reactor Isolated']:[]),...(crit.containmentBreach?['Section Containment Breach']:[])];
  }else if(sys.kind==='reactor'){
   const outcome=applyReactorCritical(c,hullProfile(trial.libraryId),m);
   Object.assign(c,outcome.condition);
   if(outcome.loss)entry.effects.push('Reactor Power Reduced By '+outcome.loss);
   if(outcome.breach)entry.effects.push('Containment Breach');
   if(outcome.destroyed)entry.effects.push('Ship Destroyed');
  }else if(sys.kind==='command'&&hasBackupCommand(hullProfile(trial.libraryId))){
   entry.effects=applyCommandCritical(e,id,m,turn,n.ewAllocation);
  }else if(sys.kind==='command'||sys.kind==='control'&&check.kind==='control-destroyed'){
   const sensors=()=>{e.sensorLoss+=2;e.offensiveLimited=true;entry.effects.push('Sensor Controls Damaged');};
   const major=()=>{e.initiativeLoss+=2;e.majorInitiativeTurn=turn+1;entry.effects.push('Major Communications Disruption');};
   const outcome=commandCriticalOutcome(m);
   if(outcome.ewLock){e.ewLock={turn:turn+1,defensive:n.ewAllocation?.defensive||0,offensive:n.ewAllocation?.offensive||{},elint:n.ewAllocation?.elint||{}};entry.effects.push('EW Fixed Next Turn');}
   if(outcome.disabled){e.disabledTurn=turn+1;e.fireControlLoss+=outcome.fireControlLoss;}
   else if(outcome.fireControlLoss){e.fireControlLoss+=outcome.fireControlLoss;entry.effects.push('Fire Control Reduced By 1');}
   if(outcome.initiativeLoss===1){e.initiativeLoss++;entry.effects.push('Initiative Reduced By 1');}
   if(outcome.sensorLoss)sensors();
   if(outcome.majorCommunications)major();
   if(outcome.disabled)entry.effects.push('Systems Disabled Next Turn');
  }else if(sys.kind==='hangar'){
   if(hasIndependentBays(hullProfile(trial.libraryId))){
    e.hangarBays??={};const bay=e.hangarBays[id]??={slow:0,collapse:0};
    if(m>=13&&m<=18||m>=25){bay.slow++;entry.effects.push('Docking Links Damaged');}
    if(m>=19){bay.collapse++;entry.effects.push('Partial Bay Collapse');if(bay.collapse>=3)c.damage.tracks[id].marked=sys.boxes;}
   }else{
    if(m>=13&&m<=18||m>=25){e.hangarSlow++;entry.effects.push('Docking Links Damaged');}
    if(m>=19){e.hangarCollapse++;entry.effects.push('Partial Bay Collapse');if(e.hangarCollapse>=3)c.damage.tracks[id].marked=sys.boxes;}
   }
  }
 recordRepairableCritical(trial,n,hullProfile(trial.libraryId),sys,turn,entry);
 return {trial:projectTrial(n,turn),result:entry,requiresSecondary:false};
}
export function finishCriticalUpkeep(trial,turn){
 const n=structuredClone(trial),c=n.condition;
 if(c.lastCriticalTurn===turn)return n;
 c.damage=applyDeferredStructureArmourLoss(c.damage,hullProfile(n.libraryId)).state;
 const beforeSectionLoss=c.damage;c.damage=vorchanPostTurnStructureLoss(c.damage);
 const regen=regenerativeConfig(hullProfile(n.libraryId));
 if(regen&&c.damage.regenerativeShields?.plan&&c.damage.regenerativeShields.turn===turn){
  const condition=effectiveCondition(n,turn),dead=new Set(condition.destroyedSystems);
  const off=new Set([...(n.powerAllocation?.turn===turn?n.powerAllocation.deactivated??[]:[]),...(condition.burstPower?.forced??[])]);
  const plan=c.damage.regenerativeShields.plan;
  const coverage=Object.fromEntries(['forward','port','aft','starboard'].map(f=>[f,Object.entries(plan.projectors).some(([id,p])=>!dead.has(id)&&!off.has(id)&&p.coverage.includes(f))]));
  c.damage.regenerativeShields=adjustRegenerativeCoverage(c.damage.regenerativeShields,{generatorOnline:!dead.has(regen.generatorId)&&!off.has(regen.generatorId)&&!condition.powerOff,coverage});
 }
 if(c.structureRepair?.turn===turn)c.structureRepair=captureStructureRepairLoss(hullProfile(n.libraryId),c.structureRepair,beforeSectionLoss,c.damage,turn);
 c.damage.sectionsLost=[...c.damage.destroyedSections];
 c.damage.criticalCandidates=[];c.lastCriticalTurn=turn;
 return projectTrial(n,turn+1);
}
export function finishShipTurn(trial,turn,die=rollDie,chooseRail=ids=>ids[0]){
 if(trial.condition.lastCriticalTurn===turn)return {trial:structuredClone(trial),results:[]};
 let n=structuredClone(trial);const results=[];
 for(const check of criticalChecksForShip(n,turn)){
  if(check.kind==='external-rail'&&!attachedRails(n,check.systemId).length)continue;
  if(!['officers','magazine','control-destroyed','external-rail'].includes(check.kind)&&n.condition.damage.tracks[check.systemId].marked>=hullSystems(n.libraryId).find(system=>system.id===check.systemId).boxes)continue;
  const roll=die(20);let resolved=resolveShipCritical(n,turn,check,roll);
  if(resolved.requiresSecondary)resolved=resolveShipCritical(n,turn,check,roll,die(20));
  if(resolved.railPending)resolved=resolveShipCritical(n,turn,check,roll,null,null,null,chooseRail(resolved.railPending));
  if(resolved.blastPending){const selection={};let left=resolved.blastPending.required;for(const type of ['basic','cluster','penetrating']){selection[type]=Math.min(left,resolved.blastPending.ammo[type]);left-=selection[type];}resolved=resolveShipCritical(n,turn,check,roll,null,null,selection);}
  if(resolved.diffuserPending)throw new RangeError('Diffuser critical requires a guided defender decision');
  n=resolved.trial;
  if(resolved.result.magazineExplosion){const journal=[];for(;;){const replay=replayMagazineExplosion({state:n.condition.damage,explosion:resolved.result.magazineExplosion,journal});if(replay.complete){n.condition.damage=replay.state;resolved.result.magazineTrace=replay.trace;break;}const p=replay.pending;journal.push({kind:p.kind,volley:p.volley,value:p.kind==='system'?p.choices[0]:die(20)});}}
  results.push(resolved.result);
 }
 return {trial:finishCriticalUpkeep(n,turn),results};
}
