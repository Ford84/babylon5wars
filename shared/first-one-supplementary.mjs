// Agents of Gaming Kitchen Sink Edition §§5.8.1 and 12.6.
import {hasFirstOneCapability,isFirstOneTechnology,weaponTechnologyOrigin} from './first-one-technology.mjs';
import {specialDriveRules} from './special-dimensional-drives.mjs';
const OPTIONS=Object.freeze([
 'automaticBallisticInterception','doubleYoungerRaceInterception',
 'enhancedShipDefence','enhancedFighterDefence',
 'crossDimensionalSensors','concealJumpPointOrigins','simultaneousDimensions',
 'hyperspaceReserves','dimensionalDisengagement','advancedDriveNoScatter'
]);
export const FIRST_ONE_SUPPLEMENTARY_OPTIONS=OPTIONS;
export function firstOneSupplementaryOptions(input={}){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new RangeError('Invalid supplementary First One options');
 if(Object.keys(input).some(k=>!OPTIONS.includes(k)))throw new RangeError('Unknown supplementary First One option');
 return Object.freeze(Object.fromEntries(OPTIONS.map(k=>{const v=input[k]??false;if(typeof v!=='boolean')throw new RangeError('Invalid supplementary First One option '+k);return [k,v];})));
}
export function improvedDefensiveFire({defenderProfile,incomingWeapon,defensiveWeapon,attackerProfile=null,eligibleShots=1,options={}}={}){
 const config=firstOneSupplementaryOptions(options),origin=weaponTechnologyOrigin(incomingWeapon,attackerProfile);
 if(!Number.isSafeInteger(eligibleShots)||eligibleShots<0)throw new RangeError('Invalid defensive-fire count');
 // Optional scenario-wide improvement applies to verified First One technology,
 // but an explicit denial or non-First-One defensive weapon remains authoritative.
 const explicit=defenderProfile?.firstOne?.capabilities?.advancedDefensiveFire??defenderProfile?.advancedDefensiveFire;
 const capable=explicit!==false&&(hasFirstOneCapability(defenderProfile,'advancedDefensiveFire')||isFirstOneTechnology(defenderProfile))&&(defensiveWeapon===undefined||weaponTechnologyOrigin(defensiveWeapon,defenderProfile)==='first-one'),younger=origin==='younger-race';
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
 const normalPair=['normal-space','hyperspace'].includes(sourceDimension)&&['normal-space','hyperspace'].includes(targetDimension);
 return !!(c.crossDimensionalSensors&&hasFirstOneCapability(sourceProfile,'advancedSensors')&&(normalPair||hasFirstOneCapability(sourceProfile,'dimensionalCombat'))&&targetDimension!==sourceDimension&&(friendlyPresent||observedEnemyTransition||beaconPresent));
}
export function jumpPointOriginVisible({observerProfile,creatorProfile,driveType='standard',options={}}={}){
 const c=firstOneSupplementaryOptions(options);
 if(['traveller','phasing','extra-dimensional'].includes(driveType))return false;
 return !(c.concealJumpPointOrigins&&isFirstOneTechnology(creatorProfile)&&(driveType==='advanced'||!hasFirstOneCapability(observerProfile,'advancedSensors')));
}
export function driveAvoidsScatter(driveType,options={}){
 const c=firstOneSupplementaryOptions(options);
 return c.advancedDriveNoScatter&&['traveller','phasing','extra-dimensional'].includes(driveType)&&specialDriveRules(driveType).noScatter;
}
export function canFightAcrossDimensions(options={}){return firstOneSupplementaryOptions(options).simultaneousDimensions;}
export function mayStartInHyperspaceReserve(options={}){return firstOneSupplementaryOptions(options).hyperspaceReserves;}
export function mayDisengageToDimension({options={},driveType,sourceDimension,targetDimension}={}){
 return firstOneSupplementaryOptions(options).dimensionalDisengagement&&['traveller','phasing','extra-dimensional'].includes(driveType)&&typeof targetDimension==='string'&&targetDimension.length>0&&targetDimension!==sourceDimension;
}

 // FO7: only single-map supplementary combat switches are exposed at Start.
 // Dimensional policies are intentionally not live scenario controls.
 export const SUPPLEMENTARY_COMBAT_OPTIONS=Object.freeze(['enhancedShipDefence','enhancedFighterDefence','automaticBallisticInterception','doubleYoungerRaceInterception']);
 export function validateSupplementaryCombatSetup(input={}, {mode='multiplayer',privateFleets=false,environment='normal-space',terrainType='clear-space',hazards=[],planetCracker=false}={}){
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!SUPPLEMENTARY_COMBAT_OPTIONS.includes(k)))throw new RangeError('Invalid supplementary combat options');
  const c=firstOneSupplementaryOptions(input);
  if(SUPPLEMENTARY_COMBAT_OPTIONS.some(k=>c[k])&&(mode!=='multiplayer'||privateFleets||environment!=='normal-space'||terrainType!=='clear-space'||hazards.length||planetCracker))throw new RangeError('Supplementary combat trial requires public human multiplayer in clear normal space without hazards or Planet-Cracker');
  return Object.fromEntries(SUPPLEMENTARY_COMBAT_OPTIONS.map(k=>[k,c[k]]));
 }
 // One eligible automatic defensive shot stops one incoming projectile. A
 // grouped saturation salvo is not a single projectile.
 export function automaticBallisticCount(count,intercepts=[]){
  if(!Number.isSafeInteger(count)||count<1)throw new RangeError('Invalid ballistic count');
  return Math.min(count,intercepts.filter(x=>x.automaticIntercept===true).length);
 }
