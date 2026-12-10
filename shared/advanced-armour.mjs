// B5W Rules Compendium PDF p232; shared First One armour rules.
// FO2: explicit weapon origin at effect boundaries; legacy two-argument API retained.
import {hasFirstOneCapability,isFirstOneTechnology,isFirstOneWeapon} from './first-one-technology.mjs';
const assert=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
const int=n=>Number.isSafeInteger(n)&&n>=0;

export function advancedArmourPolicy({advanced=false,firstOneWeapon=false,category,permanent,adaptive=0,ordinaryPermanent=permanent,ignoresArmour=false,erodesArmour=false}){
 assert([permanent,adaptive,ordinaryPermanent].every(int),'Invalid armour values');
 if(!advanced||firstOneWeapon)return {effective:ordinaryPermanent+adaptive,allowEM:true,allowErosion:erodesArmour,allowAttachment:true};
 let p=ordinaryPermanent;if(category==='plasma'||erodesArmour)p=permanent;
 if(category==='matter')p=Math.max(0,permanent-2);
 if(category==='electromagnetic'&&ignoresArmour)p=Math.ceil(permanent/2);
 return {effective:p+adaptive+(category==='ballistic'?2:0),allowEM:false,allowErosion:false,allowAttachment:false};
}

export function attachmentBlocked(targetProfile,sourceProfile){
 return hasFirstOneCapability(targetProfile,'advancedArmour')&&!isFirstOneTechnology(sourceProfile);
}

export function advancedTrackArmour({advanced,firstOneWeapon,category,permanent,ordinaryPermanent,adaptive,alreadyPaid,erodesArmour,ignoresArmour}){
 if(alreadyPaid)return {armour:0,adaptive:0,allowErosion:!(advanced&&!firstOneWeapon)&&erodesArmour};
 const result=advancedArmourPolicy({advanced,firstOneWeapon,category,permanent,ordinaryPermanent,adaptive,erodesArmour,ignoresArmour});
 return {armour:result.effective-adaptive,adaptive,allowErosion:result.allowErosion};
}

export function advancedEMImmune(targetProfile,sourceProfile,weapon=null){
 // An actual weapon record (including an explicit hybrid/younger origin) takes
 // precedence over the platform. Omitted card preserves historical callers.
 const firstOne=weapon===null?isFirstOneTechnology(sourceProfile):isFirstOneWeapon(weapon,sourceProfile);
 return hasFirstOneCapability(targetProfile,'advancedArmour')&&!firstOne;
}
