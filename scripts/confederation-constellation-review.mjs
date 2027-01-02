// Capability checks use the registered source-backed hull as their reference.
// Activation still requires the separate source-review evidence and flags.
import {isDeepStrictEqual} from 'node:util';
import registered from '../shared/ships/confederation/confederation-constellation-v1-2e-st.mjs';

const sourceSha256='b9958f0776d7d14538b4cc243fee7d5a0f0008a7bae47b1925e4e3195c5818be';
const mechanicalFields=[
 'schemaVersion','id','faction','class','dataRevision','sensorStrength','serviceYear',
 'combatPoints','rammingFactor','jumpDelay','defence','initiativeBonus','extraPower',
 'engineEfficiency','accelerationCost','decelerationCost','turnCostDivisor','turnDelayDivisor',
 'pivotCost','rollCost','turnCost','turnDelay','hangar','shuttles','hangarRate','fighterComplement',
 'graviticDrive','impulseDrive','warpDrive','confederationRules','regenerativeShields',
 'scs','scsImage','weaponMounts','hitCharts','hitLocationOverrides'
];

// Reports receive either source weapon references or resolved catalogue cards.
// The importer separately validates the permitted reference fields.
const weaponInstallations=weapons=>Array.isArray(weapons)
 ?weapons.map(({id,mounts,technologyOrigin})=>({id,mounts,...(technologyOrigin?{technologyOrigin}:{})}))
 :null;

export function matchesRegisteredConfederationConstellation(hull){
 if(hull?.id!==registered.id||registered.source?.sha256!==sourceSha256||
    hull.source?.sha256!==sourceSha256)return false;
 return mechanicalFields.every(key=>isDeepStrictEqual(hull[key],registered[key]))&&
  isDeepStrictEqual(weaponInstallations(hull.weapons),weaponInstallations(registered.weapons));
}
