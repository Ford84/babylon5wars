import {campaignGunInactive,surpriseRestricted} from './campaign-readiness.mjs';
import {cloudStateAt,cloudModeAllowed} from './shadow-special-scenarios.mjs';
import {phaseRestrictions} from './shadow-phasing.mjs';
import {weaponForMode} from './weapon-mode-profile.mjs';
import {shipBallisticProfile} from './ballistic-profiles.mjs';
import {independentGunCount} from './independent-guns.mjs';
import {rateReadiness,variableRate} from './weapon-rate-of-fire.mjs';
import {hullProfile} from './vorchar.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {guardianModeForMount,modeSwitchingWeapon} from './guardian-array.mjs';
// Vorchan 2E/SF SCS weapon readiness preflight; pure, conservative and non-mutating.
// Do not infer charge/cooldown progress from a missing authoritative weapon history.
import {VORCHAN_LIBRARY_RECORD as LIB} from './vorchan-trial-library.mjs';
import {VORCHAN_SCS_IDENTIFICATION as SCS} from './vorchan-scs-identification.mjs';
import {VORCHAN_SWITCHABLE_POWER} from './vorchan-power-economy.mjs';
export function vorchanWeaponInventory(){
 return LIB.weaponMounts.map(m=>{
  const weapon=LIB.weapons.find(w=>w.id===m.weaponId);
  const system=SCS.systems.find(s=>s.id===m.id);
  return {mountId:m.id,weaponId:weapon.id,name:weapon.name,section:m.section,armour:system?.armour??null,damageBoxes:system?.boxes??null,individualGuns:independentGunCount(weapon),powerRequired:VORCHAN_SWITCHABLE_POWER[m.id],firingArcVerified:!!m.arc?.verified,weapon};
 });
}
export function auditVorchanWeapons(){
 const problems=[];
 const mounts=vorchanWeaponInventory();
 if(mounts.length!==3||mounts.filter(m=>m.weaponId==='twin-array').length!==2||mounts.filter(m=>m.weaponId==='plasma-accelerator').length!==1)problems.push('Weapon count differs from original SCS');
 for(const mount of mounts){
  const system=SCS.systems.find(s=>s.id===mount.mountId);
  if(!system||system.kind!=='weapon'||!system.verified)problems.push(mount.mountId+': SCS track unverified');
  if(system&&(system.boxes!==mount.damageBoxes||system.armour!==mount.armour))problems.push(mount.mountId+': SCS track mismatch');
  if(!mount.firingArcVerified)problems.push(mount.mountId+': firing arc not verified');
 }
 if(mounts.some(m=>!m.firingArcVerified))problems.push('Weapon firing arcs incomplete');
 if(!SCS.completeness.allDamageBoxesCounted)problems.push('Whole-ship SCS damage-box audit incomplete');
 return {inventory:mounts,problems,readyForAutomaticFire:problems.length===0};
}
export function weaponReadiness({mountId,turn,trial,gun=1,chargeTurns=null,rateOfFireTurns=null,mode=null}){
 const hull=hullProfile(trial?.libraryId||LIB.id),profile=hull?.weaponMounts.find(m=>m.id===mountId),mount=profile?{...profile,mountId:profile.id,firingArcVerified:profile.arc.verified,individualGuns:independentGunCount(hull.weapons.find(w=>w.id===profile.weaponId))}:null;
 if(!mount)throw new RangeError('Unknown Vorchan weapon mount');
 if(!Number.isInteger(turn)||turn<1||!Number.isInteger(gun)||gun<1||gun>mount.individualGuns)throw new RangeError('Invalid weapon turn or gun');
 const reasons=[];if(trial&&(campaignGunInactive(trial,mountId)||surpriseRestricted(trial,turn)))reasons.push('Weapon not active at campaign readiness');if(phaseRestrictions(trial?.condition?.damage,turn,mount.weaponId).fireBlocked)reasons.push('Shadow phasing or rescue docking prevents this shot');if(trial?.capturedWeaponsLocked)reasons.push('Captured vessel weapons locked');
 if(trial?.terrainMeteorDefence?.turn===turn&&trial.terrainMeteorDefence.guns?.some(x=>x.mountId===mountId&&x.gun===gun))reasons.push('Gun reserved for meteor defence');
 if(mount.weaponId==='pulsar-mine')return {mountId,gun,turn,ready:false,reasons:['Automatic Fire During Enemy Craft Movement'],individualGuns:1,chargeTurns:null};
 if(shipBallisticProfile(mount.weaponId))return {mountId,gun,turn,ready:false,reasons:['Use the dedicated Ballistic Weapon Launch phase'],individualGuns:1,chargeTurns:null};
 if(trial?.condition){const condition=effectiveCondition(trial,turn);if(condition.shipDestroyed)reasons.push('Ship destroyed');if(condition.satelliteWeaponsLocked)reasons.push('Satellite towed, stabilising or deactivated');if(condition.commandDisabled)reasons.push('Command systems disabled');if(condition.powerOff)reasons.push('Reactor shut down');}

 if(!trial||!hullProfile(trial.libraryId))reasons.push('Authoritative Vorchan SCS state missing');
 if(trial?.condition?.effects.weapons[mountId]?.destroyedGuns?.includes(gun))reasons.push('Gun destroyed by a critical hit');
 if(trial?.destroyedSystems?.includes(mountId))reasons.push('Mount destroyed');
 if(trial?.powerAllocation?.deactivated?.includes(mountId))reasons.push('Mount deactivated');
 if(trial?.condition&&effectiveCondition(trial,turn)?.burstPower?.forced?.includes(mountId))reasons.push('Mount deactivated');
 if(!mount.firingArcVerified)reasons.push('Physical SCS firing arc unverified');
 const printed=hull.weapons.find(w=>w.id===mount.weaponId),cloud=cloudStateAt(trial,turn);
 if(cloud&&(cloud.disabled.includes(mountId)||cloud.exposure.consecutive>=3||mode!=null&&!cloudModeAllowed(printed,mode,cloud.exposure)))reasons.push('Energy Damping Field prevents this shot');
 const weapon=weaponForMode(printed,mode),guardian=guardianModeForMount(trial,mountId);
 if(weapon?.vorlonDynamicOnly)reasons.push('Use modern Vorlon weapon orders');
 if(modeSwitchingWeapon(weapon)&&guardian?.mode==='switching')reasons.push(weapon.name+' changing modes');
 const state=trial?.weaponReadiness?.[mountId]?.[gun];
 if(!state||!Number.isInteger(state.lastFiredTurn)||!Number.isInteger(state.lastActivatedTurn))reasons.push('Authoritative per-gun arming history unavailable');
 if(variableRate(weapon)&&chargeTurns==null&&rateOfFireTurns==null)reasons.push('Choose a charge interval / rate of fire');
 let interval=null;
 const sustained=trial?.advancedSystems?.sustained?.[mountId];
 if(mode==='Sustained'){if(!sustained||sustained.turn!==turn||!sustained.online||sustained.completed||sustained.armed<(weapon.armingTurns??1))reasons.push('Sustained weapon is not double-armed');}
 else {if(sustained?.active)reasons.push('Sustained attack must finish before normal fire');if(sustained?.turn===turn&&(!sustained.online||sustained.cooldownTurn===turn))reasons.push('Sustained weapon offline or cooling down');try{const r=rateReadiness({weapon,history:state,turn,order:{chargeTurns,rateOfFireTurns}});interval=r.turns;if(!r.ready)reasons.push(r.reason);}catch(err){reasons.push(err.message);}}
 return {mountId,gun,turn,ready:reasons.length===0,reasons,individualGuns:mount.individualGuns,chargeTurns:mount.weaponId==='plasma-accelerator'?chargeTurns??rateOfFireTurns:null,...(variableRate(weapon)?{rateOfFireTurns:interval}:{})};
}
