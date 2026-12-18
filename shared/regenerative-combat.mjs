import {regenerativeConfig,absorbRegenerativeVolleys} from './regenerative-shields.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {hexDistance} from './phases.mjs';
// Four equal projections use the ship-relative bearing, including rolled hulls.
// The defender must adjudicate an exact boundary. Never silently pick a side.
export function regenerativeFacingChoices(relative){
 if(!Number.isFinite(relative))throw new RangeError('Verified shield bearing required');
 const angle=((relative%360)+360)%360,faces=['forward','starboard','aft','port'];
 const index=Math.floor((angle+45)/90)%4;
 const boundary=[45,135,225,315].findIndex(n=>Math.abs(angle-n)<1e-8);
 return boundary>=0?[faces[boundary],faces[(boundary+1)%4]]:[faces[index]];
}
export function regenerativeFacing(relative,choice){
 const choices=regenerativeFacingChoices(relative);
 if(choices.length===1)return choices[0];
 if(!choices.includes(choice))throw new RangeError('Regenerative shield boundary requires defender choice');
 return choice;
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

// Return a decision rather than guessing when a live attack straddles two
// projections. Unknown bearings remain unverified and must be adjudicated by
// the existing geometry path.
export function regenerativeGeometryChoices({hull,attacker,target,attackerKind=attacker?.kind,weapon,choice}){
 if(!regenerativeConfig(hull)||weapon?.shieldBypass==='tri-phasic')return null;
 if(!attacker||!target)throw new RangeError('Verified shield geometry required');
 if(hexDistance(attacker,target)===0&&['fighter-flight','fighter','shuttle'].includes(attackerKind))return null;
 const direction=facingDirections(attacker,target,{sameHexPrevious:attacker.sameHexPrevious?.[target.id]});
 if(!Number.isFinite(direction.relative))throw new RangeError('Shield bearing requires source adjudication');
 const choices=regenerativeFacingChoices(direction.relative);
 if(choice!==undefined&&choice!==null&&!choices.includes(choice))throw new RangeError('Invalid regenerative facing');
 return choices.length>1&&!choice?choices:null;
}
