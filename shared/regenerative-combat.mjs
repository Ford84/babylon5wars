import {regenerativeConfig,absorbRegenerativeVolleys} from './regenerative-shields.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {hexDistance} from './phases.mjs';
// Four equal projections use the ship-relative bearing, including rolled hulls.
// The defender must adjudicate an exact boundary. Never silently pick a side.
export function regenerativeFacing(relative,choice){
 if(!Number.isFinite(relative))throw new RangeError('Verified shield bearing required');
 const angle=((relative%360)+360)%360;
 const faces=['forward','starboard','aft','port'];
 const index=Math.floor((angle+45)/90)%4;
 const boundary=Math.abs((angle+45)%90)<1e-8;
 if(boundary){
  const choices=[faces[(index+3)%4],faces[index]];
  if(!choices.includes(choice))throw new RangeError('Regenerative shield boundary requires defender choice');
  return choice;
 }
 return faces[index];
}
// Called after conventional protection and before hit-location splitting.
// Rakes and piercing are one volley; individual pulses remain independent.
export function applyRegenerativeAttack({state,hull,damage,relative,attackerKind,range,weapon,faceChoice}){
 const config=regenerativeConfig(hull);
 if(!config)return {state,damage};
 if(!state?.regenerativeShields)throw new RangeError('Missing regenerative shield checkpoint');
 const bypass=weapon?.shieldBypass==='tri-phasic'||range===0&&['fighter-flight','fighter','shuttle'].includes(attackerKind);
 if(bypass)return {state,damage};
 const face=regenerativeFacing(relative,faceChoice);
 const volleys=damage.pulse?damage.pulseVolleys:[damage.damage];
 const result=absorbRegenerativeVolleys(state.regenerativeShields,{face,absorption:config.absorption,volleys});
 const next={...state,regenerativeShields:result.state};
 const values=result.volleys.map(v=>v.damage);
 const absorbed=result.volleys.reduce((n,v)=>n+v.absorbed+v.spent,0);
 return {state:next,damage:{...damage,damage:values.reduce((a,b)=>a+b,0),
  ...(damage.pulse?{pulseVolleys:values}:{}),
  regenerativeAbsorbed:absorbed,regenerativeFacing:face}};
}
// Shared adapter for later fighter and ballistic combat tiers.
export function applyRegenerativeFromGeometry({state,hull,damage,attacker,target,attackerKind=attacker?.kind??'ship',weapon,faceChoice}){
 if(!hull?.regenerativeShields)return {state,damage};
 const range=hexDistance(attacker,target);
 if(weapon?.shieldBypass==='tri-phasic'||range===0&&['fighter-flight','fighter','shuttle'].includes(attackerKind))return {state,damage};
 const direction=facingDirections(attacker,target,{sameHexPrevious:attacker.sameHexPrevious?.[target.id]});
 return applyRegenerativeAttack({state,hull,damage,relative:direction.relative,attackerKind,range,weapon,faceChoice});
}
