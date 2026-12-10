// Agents of Gaming Kitchen Sink Edition §§5.8.1 and 12.6.
import {hasFirstOneCapability,isFirstOneTechnology,weaponTechnologyOrigin} from './first-one-technology.mjs';
const OPTIONS=Object.freeze([
 'automaticBallisticInterception','doubleYoungerRaceInterception',
 'crossDimensionalSensors','concealJumpPointOrigins','simultaneousDimensions',
 'hyperspaceReserves','dimensionalDisengagement','advancedDriveNoScatter'
]);
export const FIRST_ONE_SUPPLEMENTARY_OPTIONS=OPTIONS;
export function firstOneSupplementaryOptions(input={}){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new RangeError('Invalid supplementary First One options');
 if(Object.keys(input).some(k=>!OPTIONS.includes(k)))throw new RangeError('Unknown supplementary First One option');
 return Object.freeze(Object.fromEntries(OPTIONS.map(k=>{const v=input[k]??false;if(typeof v!=='boolean')throw new RangeError('Invalid supplementary First One option '+k);return [k,v];})));
}
export function improvedDefensiveFire({defenderProfile,incomingWeapon,attackerProfile=null,eligibleShots=1,options={}}={}){
 const config=firstOneSupplementaryOptions(options),origin=weaponTechnologyOrigin(incomingWeapon,attackerProfile);
 if(!Number.isSafeInteger(eligibleShots)||eligibleShots<0)throw new RangeError('Invalid defensive-fire count');
 const capable=hasFirstOneCapability(defenderProfile,'advancedDefensiveFire'),younger=origin!=='first-one';
 const category=String(incomingWeapon?.weaponCategory??incomingWeapon?.category??incomingWeapon?.class??'').toLowerCase();
 const ballistic=category==='ballistic'||incomingWeapon?.ballistic===true;
 return {origin,automaticIntercept:!!(config.automaticBallisticInterception&&capable&&ballistic&&younger&&eligibleShots>0),
  ratingMultiplier:config.doubleYoungerRaceInterception&&capable&&younger?2:1};
}
export function interceptWithYoungerDoubledRating({base,defenderProfile,incomingWeapon,attackerProfile=null,options={}}={}){
 if(!Number.isSafeInteger(base)||base>=0)throw new RangeError('Invalid interception rating');
 const policy=improvedDefensiveFire({defenderProfile,incomingWeapon,attackerProfile,options});
 return base*policy.ratingMultiplier;
}
export function canScanDimension({sourceProfile,options={},targetDimension,sourceDimension,friendlyPresent=false,observedEnemyTransition=false,beaconPresent=false}={}){
 const c=firstOneSupplementaryOptions(options);
 return !!(c.crossDimensionalSensors&&hasFirstOneCapability(sourceProfile,'dimensionalCombat')&&targetDimension!==sourceDimension&&(friendlyPresent||observedEnemyTransition||beaconPresent));
}
export function jumpPointOriginVisible({observerProfile,creatorProfile,driveType='standard',options={}}={}){
 const c=firstOneSupplementaryOptions(options);
 if(['traveller','phasing','extra-dimensional'].includes(driveType))return false;
 return !(c.concealJumpPointOrigins&&isFirstOneTechnology(creatorProfile)&&!hasFirstOneCapability(observerProfile,'advancedSensors'));
}
export function driveAvoidsScatter(driveType,options={}){
 const c=firstOneSupplementaryOptions(options);
 return c.advancedDriveNoScatter&&['traveller','phasing','extra-dimensional'].includes(driveType);
}
export function canFightAcrossDimensions(options={}){return firstOneSupplementaryOptions(options).simultaneousDimensions;}
export function mayStartInHyperspaceReserve(options={}){return firstOneSupplementaryOptions(options).hyperspaceReserves;}
export function mayDisengageToDimension({options={},driveType,sourceDimension,targetDimension}={}){
 return firstOneSupplementaryOptions(options).dimensionalDisengagement&&['traveller','phasing','extra-dimensional'].includes(driveType)&&typeof targetDimension==='string'&&targetDimension.length>0&&targetDimension!==sourceDimension;
}
