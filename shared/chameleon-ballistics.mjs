// Existing ship rack and warhead rules remain authoritative. These are
// the reviewed ship-target combinations, including specialist reducers.
import {shipBallisticProfile,fighterBallisticProfile} from './ballistic-profiles.mjs';
import {podFireBlock} from './breaching-pod-rules.mjs';
import {missileRack,publicShipMissileSalvo,missileTargetAllowed} from './ship-missile-technology.mjs';
export const cssTorpedoIds=Object.freeze(['ballistic-torpedo','ion-torpedo']);
export const cssDirectMissileTypes=Object.freeze(['B','H','A','L']);
export const cssShipMissileTypes=Object.freeze([...cssDirectMissileTypes,'X','C','P','F']);
export const cssMissileRackSupported=id=>!!shipBallisticProfile(id)?.magazine;
export const cssBallisticLauncherSupported=id=>cssTorpedoIds.includes(id)||cssMissileRackSupported(id);
export const cssMissileTypes=Object.freeze([...cssShipMissileTypes,'M']);
export const cssFighterBallisticSupported=id=>['basic-fighter-missile','light-ballistic-torpedo','light-ion-torpedo'].includes(id)&&!!fighterBallisticProfile(id);
const targetKinds=['ship','fighter-flight','shuttle','combat-flyer'];
export function cssBallisticOrderSupported(id,order,targetKind=order.targetKind??'ship'){
 if(!targetKinds.includes(targetKind))return false;
 if(cssFighterBallisticSupported(id))return order.missileType==null&&Number.isSafeInteger(order.count)&&order.count>0&&order.mode==='normal';
 if(cssTorpedoIds.includes(id))return order.missileType==null;
 if(!cssMissileRackSupported(id))return false;
 const rack=missileRack(id),type=order.missileType??rack.defaultType;
 return cssMissileTypes.includes(type)&&missileTargetAllowed(type,targetKind)&&(!rack.onlyType||rack.onlyType===type)&&order.count===1&&order.mode==='normal';
}
export const cssTorpedoSupported=s=>!s.proximity&&cssBallisticOrderSupported(s.weaponId,s,s.targetKind);
export const cssPublicBallisticSupported=s=>!s.proximity&&targetKinds.includes(s.targetKind)&&(cssBallisticLauncherSupported(s.weaponId)||cssFighterBallisticSupported(s.weaponId));
export function cssBallisticPublicId(salvo,index){return salvo.publicCSSId??'salvo-'+salvo.turn+'-'+(index+1);}
export function cssBallisticSalvoView(salvo,index,{owner=false,scenarioOver=false}={}){
 // Use the ordinary missile visibility policy, with missileRevealed set
 // from the *apparent* impact. Never serialize the actual internal rack ID.
 const shown=publicShipMissileSalvo(salvo,{owner,scenarioOver});
 return {id:cssBallisticPublicId(salvo,index),turn:salvo.turn,sourceId:salvo.sourceId,ownerId:salvo.ownerId,targetId:salvo.targetId,targetKind:salvo.targetKind,weaponId:salvo.weaponId,mode:salvo.mode,count:salvo.count,origin:{q:salvo.origin.q,r:salvo.origin.r},launchFacing:salvo.launchFacing??0,resolved:salvo.resolved===true,cancelled:salvo.cancelled===true,...(shown.missileType==='M'&&Number.isInteger(salvo.submunitionCount)?{submunitionCount:salvo.submunitionCount}:{}),...(cssMissileTypes.includes(shown.missileType)?{missileType:shown.missileType,...(salvo.missileRevealed===true?{missileRevealed:true}:{})}:{})};
}
export function cssBallisticAliasMap(s){
 return new Map((s.ballisticSalvos??[]).map((a,i)=>[cssBallisticPublicId(a,i),a.id]));
}

// Child identities derive only from the public parent alias and public ordinal.
export function cssImpactAlias(salvo){return salvo.submunition?salvo.publicCSSId+'-sub-'+salvo.submunition:salvo.spreadIndex?salvo.publicCSSId+'-spread-'+salvo.spreadIndex:salvo.publicCSSId;}

// Ordinary ballistic pod collateral uses the shared automatic host hit. Flash
// with an attached pod is still outside the reviewed collateral policy.
export function cssBallisticTargetSupported(source,target,order={}){
 if(!source||!target||target.owner_id===source.owner_id)return false;
 if(target.podAttachment&&order.missileType==='F')return false;
 return !podFireBlock(source,target,{collateralSupported:true});
}
