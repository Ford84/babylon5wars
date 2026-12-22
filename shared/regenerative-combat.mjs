import {absorbShieldVolleys} from './shields.mjs';
import {hasConfederationRules,isFighterAttack} from './confederation-rules.mjs';
import {regenerativeConfig,absorbRegenerativeVolleys} from './regenerative-shields.mjs';
import {facingDirections} from './weapon-targeting.mjs';
import {hexDistance} from './phases.mjs';
// Four equal projections use the ship-relative bearing, including rolled hulls.
// The defender must adjudicate an exact boundary. Never silently pick a side.
export function regenerativeFacingChoices(relative,{allowUnknown=false}={}){
 if(allowUnknown&&!Number.isFinite(relative))return ['forward','starboard','aft','port'];
 if(!Number.isFinite(relative))throw new RangeError('Verified shield bearing required');
 const angle=((relative%360)+360)%360,faces=['forward','starboard','aft','port'];
 const index=Math.floor((angle+45)/90)%4;
 const boundary=[45,135,225,315].findIndex(n=>Math.abs(angle-n)<1e-8);
 return boundary>=0?[faces[boundary],faces[(boundary+1)%4]]:[faces[index]];
}
// Positive-area intersection of the incoming hex with each quadrant.
export function regenerativeHexFacings(attacker,target,relative){
 if(!Number.isFinite(relative)||hexDistance(attacker,target)===0)return null;
 const q=attacker.q-target.q,r=attacker.r-target.r;
 const x=Math.sqrt(3)*(q+r/2),y=1.5*r;
 const centre=Math.atan2(y,x),rolled=!!(target.private_state?.trial?.movement?.state?.rolled||target.public_state?.rolled);
 const angles=Array.from({length:6},(_,i)=>{const a=(90+i*60)*Math.PI/180;return relative+(rolled?-1:1)*Math.atan2(Math.sin(Math.atan2(y+Math.sin(a),x+Math.cos(a))-centre),Math.cos(Math.atan2(y+Math.sin(a),x+Math.cos(a))-centre))*180/Math.PI;});
 const lo=Math.min(...angles),hi=Math.max(...angles),faces=['forward','starboard','aft','port'];
 return faces.filter((_,i)=>[-360,0,360].some(k=>Math.min(hi,i*90+45+k)-Math.max(lo,i*90-45+k)>1e-8));
}
export function regenerativeFacing(relative,choice,options){
 const choices=options?.hexFacings??regenerativeFacingChoices(relative,options);
 if(choices.length===1)return choices[0];
 if(options?.incoming&&choices.includes(options.incoming))return options.incoming;
 if(options?.incoming&&options?.hexFacings)return regenerativeFacingChoices(relative)[0];
 if(!choices.includes(choice))throw new RangeError('Regenerative shield boundary requires defender choice');
 return choice;
}
// Pulse damage is rolled before facing selection. Apply the conventional
// shield to each remainder only after the projection has spent strength.
export function shieldPulseRemainders(damage,shield,weapon){
 if(!damage.pulse||!shield||weapon?.shieldBypass==='tri-phasic')return damage;
 const result=absorbShieldVolleys({shield},damage.pulseVolleys,{mode:'pulse'});
 return {...damage,pulseVolleys:result.damage,damage:result.damage.reduce((n,v)=>n+v,0),
  shieldAbsorbed:result.absorbed.reduce((n,v)=>n+v,0)};
}
// Called before conventional protection and hit-location splitting.
// Rakes and piercing are one volley; individual pulses remain independent.
export function applyRegenerativeAttack({state,hull,damage,relative,attackerKind,range,weapon,faceChoice,incoming,hexFacings}){
 const config=regenerativeConfig(hull);
 if(!config)return {state,damage};
 if(!state?.regenerativeShields)throw new RangeError('Missing regenerative shield checkpoint');
 const bypass=weapon?.shieldBypass==='tri-phasic'||range===0&&(['shuttle'].includes(attackerKind)||isFighterAttack(attackerKind)&&!hasConfederationRules(hull));
 if(bypass)return {state,damage};
 const directional=hull.id==='federation-constellation-v4-2e-st'||hull.id==='custom-test:federation-constellation';
 const face=regenerativeFacing(relative,faceChoice,{allowUnknown:hasConfederationRules(hull)&&range===0&&isFighterAttack(attackerKind),incoming:directional?incoming:undefined,hexFacings:directional?hexFacings:undefined});
 const volleys=damage.pulse?damage.pulseVolleys:[damage.damage];
 const result=absorbRegenerativeVolleys(state.regenerativeShields,{face,absorption:config.absorption,volleys});
 const next={...state,regenerativeShields:result.state};
 const values=result.volleys.map(v=>v.damage);
 const absorbed=result.volleys.reduce((n,v)=>n+v.absorbed,0);
 return {state:next,damage:{...damage,damage:values.reduce((a,b)=>a+b,0),
  ...(damage.pulse?{pulseVolleys:values}:{}),
  regenerativeAbsorbed:absorbed,regenerativeFacing:face}};
}
// Shared adapter for later fighter and ballistic combat tiers.
export function applyRegenerativeFromGeometry({state,hull,damage,attacker,target,attackerKind=attacker?.kind??'ship',weapon,faceChoice,incoming}){
 if(!hull?.regenerativeShields)return {state,damage};
 const range=hexDistance(attacker,target);
 if(weapon?.shieldBypass==='tri-phasic'||range===0&&(['shuttle'].includes(attackerKind)||isFighterAttack(attackerKind)&&!hasConfederationRules(hull)))return {state,damage};
 const direction=facingDirections(attacker,target,{sameHexPrevious:attacker.sameHexPrevious?.[target.id]});
 return applyRegenerativeAttack({state,hull,damage,relative:direction.relative,attackerKind,range,weapon,faceChoice,incoming:incoming??direction.direction,hexFacings:regenerativeHexFacings(attacker,target,direction.relative)});
}

// Return a decision rather than guessing when a live attack straddles two
// projections. Unknown bearings remain unverified and must be adjudicated by
// the existing geometry path.
export function regenerativeGeometryChoices({hull,attacker,target,attackerKind=attacker?.kind,weapon,choice,incoming}){
 if(!regenerativeConfig(hull)||weapon?.shieldBypass==='tri-phasic')return null;
 if(!attacker||!target)throw new RangeError('Verified shield geometry required');
 const range=hexDistance(attacker,target);
 if(range===0&&(attackerKind==='shuttle'||isFighterAttack(attackerKind)&&!hasConfederationRules(hull)))return null;
 const direction=facingDirections(attacker,target,{sameHexPrevious:attacker.sameHexPrevious?.[target.id]});
 const allowUnknown=hasConfederationRules(hull)&&range===0&&isFighterAttack(attackerKind);
 const directional=hull.id==='federation-constellation-v4-2e-st'||hull.id==='custom-test:federation-constellation';
 const hexFacings=directional?regenerativeHexFacings(attacker,target,direction.relative):null;
 const choices=hexFacings??regenerativeFacingChoices(direction.relative,{allowUnknown});
 if(directional&&(incoming??direction.direction))return null;
 if(choice!==undefined&&choice!==null&&!choices.includes(choice))throw new RangeError('Invalid regenerative facing');
 return choices.length>1&&!choice?choices:null;
}
