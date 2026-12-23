import {isInterceptor,interceptorPowerMode,interceptorAllowsRole} from './interceptor-rules.mjs';
import {defensiveOnly} from './interception-policy.mjs';
import {hasWeaponBehaviour} from './weapon-behaviours.mjs';
import {hullWeapon,hullProfile} from './vorchar.mjs';
import {hexDistance} from './phases.mjs';
import {facingDirections,checkMountArc,targetFireControlIndex} from './weapon-targeting.mjs';
// Guardian arrays follow Interceptor mode-switch timing, without an energy web.
export const isGuardianArray=weapon=>hasWeaponBehaviour(weapon,'guardianInterception');
export function guardianMounts(hull){
 return (hull?.weaponMounts??[]).filter(m=>isGuardianArray(hull.weapons?.find(w=>w.id===m.weaponId)));
}
// Guardian mode storage remains compatible with saved games; interceptor
// mounts share the lifecycle but never inherit friendly protection.
export const modeSwitchingWeapon=weapon=>isGuardianArray(weapon)||isInterceptor(weapon);
export function modeSwitchingMounts(hull){return (hull?.weaponMounts??[]).filter(m=>modeSwitchingWeapon(hull.weapons?.find(w=>w.id===m.weaponId)));}
export function guardianAllowsRole({weapon,trial,mountId,role,target}){
 if(weapon?.id==='flak-cannon')return role==='defensive'||role==='offensive'&&['fighter','fighter-flight'].includes(target?.kind);
 if(defensiveOnly(weapon))return role==='defensive';
 if(isInterceptor(weapon)){
  const mode=guardianModeForMount(trial,mountId).mode;
  if(weapon.confederationInterceptor===true&&role==='offensive'){
   const kind=target?.kind,cls=['fighter','fighter-flight','shuttle','combat-flyer'].includes(kind)?'fighter':hullProfile(target?.public_state?.libraryId??target?.private_state?.trial?.libraryId)?.class;
   if(!cls||mode!=='offensive')return false;
   return Number.isInteger(weapon.fireControl[targetFireControlIndex(cls)]);
  }
  return interceptorAllowsRole({mode,role,targetKind:target?.kind});
 }
 if(!isGuardianArray(weapon))return true;
 const mode=guardianModeForMount(trial,mountId).mode;
 if(role==='defensive')return mode==='defensive';
 return role==='offensive'&&mode==='offensive'&&['shuttle','fighter-flight'].includes(target?.kind);
}
export function guardianModeForMount(trial,mountId='guardian'){
 return trial?.guardianModes?.[mountId]??(mountId==='guardian'?trial?.guardianMode:undefined)??{mode:'defensive'};
}
export function guardianPowerMode(trial,turn,requested,mountId='guardian',weapon=null){
 const old=guardianModeForMount(trial,mountId);
 if(isInterceptor(weapon))return interceptorPowerMode(old,turn,requested,{heavyBattery:weapon.id==='heavy-interceptor-battery'||weapon.heavyInterceptor===true});
 const current=old.mode==='switching'&&old.readyTurn<=turn?{mode:old.pendingMode}:old;
 const desired=requested??(current.mode==='switching'?current.pendingMode:current.mode);
 if(!['offensive','defensive'].includes(desired))throw new RangeError('Choose a Guardian Array mode');
 if(current.mode==='switching'){
  if(desired!==current.pendingMode)throw new RangeError('Guardian Array mode change is already in progress');
  return current;
 }
 if(turn===1||current.mode===desired)return {mode:desired};
 return {mode:'switching',pendingMode:desired,readyTurn:turn+1};
}
export const canProtectFriendly=weapon=>isGuardianArray(weapon)||weapon?.id==='flak-cannon'||weapon?.specialRules?.protectFriendlyUnits===true;
export function guardianCanProtect({defender,source,target,mount,direction=null}){
 return defensiveProtectionGeometry({defender,source,target,mount,direction,weapon:defender&&mount?hullWeapon(defender.public_state?.libraryId,mount.id):null});
}
export function defensiveProtectionGeometry({defender,source,target,mount,direction=null,weapon}){
 if(!defender||!source||!target||!mount?.arc||defender.owner_id!==target.owner_id)return false;
 let reconstructed=false;
 // If all three share a hex, reconstruct the latest entry from the recorded
 // pair approaches; rewind that unit once, rather than every pair independently.
 if(defender.id!==target.id&&source.q===target.q&&source.r===target.r&&defender.q===target.q&&defender.r===target.r){
  const units=[source,defender,target],later=new Map();
  for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){
   const a=units[i],b=units[j],p=a.sameHexPrevious?.[b.id]||(b.sameHexPrevious?.[a.id]?{shooter:b.sameHexPrevious[a.id].target,target:b.sameHexPrevious[a.id].shooter}:null);
   if(!p)continue;const moved=p.shooter.q!==a.q||p.shooter.r!==a.r?a:p.target.q!==b.q||p.target.r!==b.r?b:null;
   if(moved){const entry=later.get(moved.id)||{count:0,position:moved.id===a.id?p.shooter:p.target};entry.count++;later.set(moved.id,entry);}
  }
  const last=[...later].find(([,entry])=>entry.count===2);if(!last)return false;
  const reposition=u=>u.id===last[0]?{...u,...last[1].position}:u;
  source=reposition(source);defender=reposition(defender);target=reposition(target);reconstructed=true;
 }

 if(!checkMountArc({shooter:defender,target:source,arc:mount.arc,sameHexPrevious:defender.sameHexPrevious?.[source.id]??null}).allowed)return false;
 if(defender.id===target.id)return true;
 if(!canProtectFriendly(weapon))return false;
 if(weapon?.id==='flak-cannon')return hexDistance(defender,target)<=5&&checkMountArc({shooter:defender,target,arc:mount.arc,sameHexPrevious:defender.sameHexPrevious?.[target.id]??null}).allowed;
 const shot=facingDirections(source,target),guard=facingDirections(defender,target);
 const aspects=x=>x.requiresChoice?x.choices||[]:[x.direction];
 if(!aspects(guard).some(x=>(direction?[direction]:aspects(shot)).includes(x)))return false;
 const range=(a,b)=>{if(reconstructed||a.q!==b.q||a.r!==b.r)return hexDistance(a,b);const prev=a.sameHexPrevious?.[b.id];return prev?hexDistance(prev.shooter,prev.target):0;};
 return range(source,defender)<range(source,target);
}
