// B5W Rules Compendium PDF p232; shared First One armour rules.
// FO2: explicit weapon origin at effect boundaries; legacy two-argument API retained.
import {hasFirstOneCapability,isFirstOneTechnology,isFirstOneWeapon} from './first-one-technology.mjs';
const assert=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
const int=n=>Number.isSafeInteger(n)&&n>=0;

// Kitchen Sink §10.18.1.1. Separate explicit capability; never infer from race.
export const hasHardenedAdvancedArmour=profile=>profile?.hardenedAdvancedArmour===true||profile?.specialRules?.hardenedAdvancedArmour===true;
export function advancedArmourPolicy({advanced=false,firstOneWeapon=false,category,permanent,adaptive=0,ordinaryPermanent=permanent,ignoresArmour=false,erodesArmour=false,hardened=false,flash=false,alreadyPaid=false}){
 assert([permanent,adaptive,ordinaryPermanent].every(int),'Invalid armour values');
 const protectedArmour=(advanced||hardened)&&!firstOneWeapon;
 let p=ordinaryPermanent;
 if(protectedArmour){if(category==='plasma'||erodesArmour)p=permanent;
  if(category==='matter')p=Math.max(0,permanent-2);
  if(category==='electromagnetic'&&ignoresArmour)p=Math.ceil(permanent/2);}
 // Hardened armour is a minimum protection against normally bypassed armour,
 // not a penalty to an otherwise better defence. Plasma and Flash are explicit
 // exceptions; apply Flash doubling to permanent and assigned adaptive armour.
 if(hardened){
  if(flash){p=2*permanent;adaptive*=2;}
  else if(category==='plasma')p=permanent;
  else if(alreadyPaid||ignoresArmour||firstOneWeapon)p=Math.max(alreadyPaid?0:p,Math.floor(permanent/2));
 }
 return {effective:p+adaptive+(protectedArmour&&category==='ballistic'?2:0),allowEM:!protectedArmour,allowErosion:!protectedArmour&&erodesArmour,allowAttachment:!protectedArmour};
}

export function attachmentBlocked(targetProfile,sourceProfile){
 return hasFirstOneCapability(targetProfile,'advancedArmour')&&!isFirstOneTechnology(sourceProfile);
}

export function advancedTrackArmour({advanced,firstOneWeapon,category,permanent,ordinaryPermanent,adaptive=0,alreadyPaid,erodesArmour,ignoresArmour,hardened=false,flash=false,rakingSubVolley=false}){
 if(alreadyPaid&&!(hardened&&rakingSubVolley))return {armour:0,adaptive:0,allowErosion:!((advanced||hardened)&&!firstOneWeapon)&&erodesArmour};
 const paidAdaptive=alreadyPaid?0:adaptive,result=advancedArmourPolicy({advanced,firstOneWeapon,category,permanent,ordinaryPermanent,adaptive:paidAdaptive,erodesArmour,ignoresArmour,hardened,flash,alreadyPaid});
 const appliedAdaptive=hardened&&flash?2*paidAdaptive:paidAdaptive;
 return {armour:result.effective-appliedAdaptive,adaptive:appliedAdaptive,allowErosion:result.allowErosion};
}

export function advancedEMImmune(targetProfile,sourceProfile,weapon=null){
 // An actual weapon record (including an explicit hybrid/younger origin) takes
 // precedence over the platform. Omitted card preserves historical callers.
 const firstOne=weapon===null?isFirstOneTechnology(sourceProfile):isFirstOneWeapon(weapon,sourceProfile);
 return hasFirstOneCapability(targetProfile,'advancedArmour')&&!firstOne;
}
