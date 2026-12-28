import {hullProfile} from './hull-registry.mjs';
import {isLightCombatVessel} from './lcv-rules.mjs';
import {isCapacitorHull} from './vorlon-power.mjs';
import {isFirstOneTechnology} from './first-one-technology.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {effectiveCondition} from './ship-condition.mjs';

// Tactical preferences, not rules or changes to ship data. Capability takes
// precedence over the descriptive role printed on a hull record.
export function shipAIRole(hull,trial=null){
 const name=hull?.name??'';
 if(!hull)return 'general';
 if((isStarbase(hull)||isOrbitalSatellite(hull))&&(hull.weaponMounts??[]).length>0)return 'stationary-combat';
 // Freedom Station retains its civilian role when its weapons are absent,
 // even when the scenario assigns it to the Tirrith faction.
 if(isStarbase(hull)&&/^civilian-freedom-station(?:-2258)?$/.test(hull.id??''))return 'civilian';
 if(isCapacitorHull(hull))return 'capacitor';
 if(hull.elint)return 'scout';
 if(/\b(carrier|battle carrier|fleet carrier)\b/i.test(name)&&(hull.hangar?.fighters??0)>0)return 'carrier';
 if(hull.faction==='Civilian'||/\b(freighter|passenger liner|civilian transport|merchant|cargo transport)\b/i.test(name))return 'civilian';
 if(isLightCombatVessel(hull))return 'lcv';
 if(isFirstOneTechnology(hull)&&hull.graviticDrive)return 'first-one-mobile';
 if(/\b(battleship|dreadnought)\b/i.test(name))return 'battleship';
 if(/\bbattlecruiser\b/i.test(name))return 'battlecruiser';
 if(/\b(destroyer|attack boat)\b/i.test(name))return 'destroyer';
 return 'general';
}
const P=Object.freeze({
 'stationary-combat':{rangeFactor:1,speedCap:0,offensiveFraction:.5,handling:1,damage:1},
 general:{rangeFactor:1,speedCap:16,offensiveFraction:.75,handling:1,damage:1},
 battleship:{rangeFactor:1.2,speedCap:5,offensiveFraction:.65,handling:1.3,damage:1},
 battlecruiser:{rangeFactor:.9,speedCap:9,offensiveFraction:.8,handling:1,damage:1.2},
 destroyer:{rangeFactor:.85,speedCap:10,offensiveFraction:.75,handling:1.15,damage:1.1},
 lcv:{rangeFactor:.75,speedCap:8,offensiveFraction:.75,handling:1.2,damage:1.1},
 scout:{rangeFactor:1.8,speedCap:5,offensiveFraction:.35,handling:1.4,damage:.65},
 carrier:{rangeFactor:1.7,speedCap:5,offensiveFraction:.4,handling:1.5,damage:.65},
 civilian:{rangeFactor:2,speedCap:5,offensiveFraction:0,handling:1.5,damage:.2},
 capacitor:{rangeFactor:1,speedCap:8,offensiveFraction:.7,handling:1.1,damage:1.1},
 'first-one-mobile':{rangeFactor:1,speedCap:12,offensiveFraction:.75,handling:1.2,damage:1.15}
});
export function aiRolePreferences(ship,turn){
 const t=ship.private_state.trial,h=hullProfile(t.libraryId),e=effectiveCondition(t,turn),role=shipAIRole(h,t);
 // A carrier with a destroyed hangar retains defensive movement but no launch.
 return {role,...P[role],hangarAvailable:!e.destroyedSystems.includes('hangar')&&!e.powerOff};
}
