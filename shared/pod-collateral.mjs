// Compendium, Attaching a Pod: a shot at an attached hostile pod also
// automatically damages the friendly host, whether or not the pod is hit.
import {isBreachingPod} from './breaching-pod-rules.mjs';
export function podCollateralHost(shooter,pod,units,{alreadyLaunched=false}={}){
 const a=pod?.podAttachment;if(!isBreachingPod(pod)||!a||!shooter||shooter.owner_id!==a.targetOwnerId||!alreadyLaunched&&shooter.id===a.targetId)return null;
 return units.find(x=>x.id===a.targetId&&x.owner_id===shooter.owner_id&&!x.withdrawn)??null;
}
export function podCollateralAspect(pod){
 const a=pod.podAttachment,valid=['forward','aft','port','starboard'],d=((a.relativeFacing??0)+3)%6;
 const side=valid.includes(a.section)?a.section:valid.includes(a.side)?a.side:d===0?'forward':d===3?'aft':d<3?'starboard':'port';
 return {direction:side,relative:{forward:0,starboard:90,aft:180,port:270}[side],requiresChoice:false};
}
export const collateralAttackId=id=>id+':pod-collateral';
export function conventionalCollateralSupported(mode){return !['Pulse','Piercing','Sustained'].includes(mode);}
export function collateralShot(shot,units){
 if(shot.role!=='offensive'||!conventionalCollateralSupported(shot.mode))return null;
 const source=units.find(x=>x.id===shot.shipId),pod=units.find(x=>x.id===shot.targetId),host=podCollateralHost(source,pod,units);
 if(!host)return null;
 return {...shot,targetId:host.id,collateralFor:pod.id,collateralAspect:podCollateralAspect(pod)};
}
export function shipFireQueue(declarations,units){
 return declarations.flatMap(d=>d.fire.shots.filter(x=>x.role==='offensive').flatMap(x=>{const a={...x,playerId:d.playerId},b=collateralShot(a,units);return b?[a,b]:[a];}));
}
export function ballisticCollateralAttack(entry,units,shield){
 const {salvo,source,target}=entry,host=podCollateralHost(source,target,units,{alreadyLaunched:true});
 if(!host)return null;
 const incoming=podCollateralAspect(target);
 return {salvo:{...salvo,id:collateralAttackId(salvo.id),targetId:host.id,targetKind:'ship',collateralFor:target.id},preview:{ready:true,automaticHit:true,direction:incoming.direction,incoming,defenderId:host.owner_id,shield,targetNumber:null},result:{roll:null,hits:salvo.count},volleys:[]};
}
