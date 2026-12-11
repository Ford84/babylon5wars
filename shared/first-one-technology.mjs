import {isSlicer} from './shadow-stage6-weapons.mjs';
import {isPhasingPulse,isMultiphasedCutter} from './shadow-phased-weapons.mjs';
// Shared technology descriptors. Race/faction identity is deliberately separate
// from capabilities, and weapon origin is resolved per weapon when supplied.
export const FIRST_ONE_CAPABILITIES=Object.freeze([
 'advancedArmour','advancedSensors','selfRepair','environmentalResistance',
 'hyperspaceResistance','advancedDefensiveFire','dimensionalCombat'
]);
export const WEAPON_TECHNOLOGY_ORIGINS=Object.freeze(['first-one','younger-race','hybrid']);

export function isFirstOneTechnology(profile){
 return typeof profile?.firstOne?.technology==='boolean'?profile.firstOne.technology:profile?.firstOneTechnology===true;
}

const LEGACY_CAPABILITY_FIELDS=Object.freeze({
 advancedArmour:['advancedArmour','specialRules.advancedArmour','specialRules.advancedArmor','traits.advanced-armour'],
 advancedSensors:['advancedSensors','specialRules.advancedSensors'],
 selfRepair:['selfRepair'],
 environmentalResistance:['environmentalResistance'],
 hyperspaceResistance:['hyperspaceResistance'],
 advancedDefensiveFire:['advancedDefensiveFire'],
 dimensionalCombat:['dimensionalCombat']
});
export function hasFirstOneCapability(profile,capability){
 if(!FIRST_ONE_CAPABILITIES.includes(capability))throw new RangeError('Unknown First One capability');
 // A canonical capability map is authoritative; legacy aliases apply only to
 // pre-framework records so disabled canonical capabilities stay disabled.
 if(profile?.firstOne?.capabilities&&typeof profile.firstOne.capabilities==='object')return profile.firstOne.capabilities[capability]===true||capability==='advancedArmour'&&!Object.hasOwn(profile.firstOne.capabilities,'advancedArmour')&&profile.firstOne.capabilities.advancedArmor===true;
 if(capability==='advancedArmour'&&profile?.firstOne?.capabilities?.advancedArmor===true)return true;
 if(capability==='advancedArmour'&&profile?.traits?.includes('advanced-armour'))return true;
 return (LEGACY_CAPABILITY_FIELDS[capability]??[]).some(path=>{
  const value=path.split('.').reduce((v,k)=>v==null?undefined:v[k],profile);
  return value===true||path===capability&&value!==null&&typeof value==='object'&&!Array.isArray(value);
 });
}

export function weaponTechnologyOrigin(weapon,platform=null){
 const explicit=weapon?.technologyOrigin??weapon?.weaponOrigin??weapon?.technology?.origin;
 if(explicit!==undefined){
  if(!WEAPON_TECHNOLOGY_ORIGINS.includes(explicit))throw new RangeError('Invalid weapon technology origin');
  return explicit;
 }
 // Legacy records identify a First One weapon on the firing platform. This
 // fallback is only used when the individual weapon has no reviewed origin.
 if(weapon?.firstOneTechnology===true)return 'first-one';
 // Same printed Shadow weapon cards can be installed on younger hybrid ships.
 if(isPhasingPulse(weapon)||isMultiphasedCutter(weapon)||isSlicer(weapon)||weapon?.id==='light-multiphased-cutter')return isFirstOneTechnology(platform)?'first-one':platform?.hybridTechnology===true||platform?.technologyOrigin==='hybrid'?'hybrid':'younger-race';
 // Canonical profiles require weapon origin to be explicit; legacy ship records
 // retain their previous platform-wide First One fallback during migration.
 if(!platform?.firstOne&&isFirstOneTechnology(platform))return 'first-one';
 if(platform?.hybridTechnology===true||platform?.technologyOrigin==='hybrid')return 'hybrid';
 return 'younger-race';
}
export function isFirstOneWeapon(weapon,platform=null){
 return weaponTechnologyOrigin(weapon,platform)==='first-one';
}

export function firstOneTechnologyProfile(profile){
 return {
  race:profile?.race??profile?.faction??null,
  technology:isFirstOneTechnology(profile),
  capabilities:Object.fromEntries(FIRST_ONE_CAPABILITIES.map(capability=>[capability,hasFirstOneCapability(profile,capability)]))
 };
}
