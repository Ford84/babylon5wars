import {hasBioDrives} from './shadow-stage1.mjs';
import {isOrbitalSatellite} from './orbital-satellite.mjs';
import {engineSystem} from './lcv-rules.mjs';
import {crewFor} from './crew-rules.mjs';
import {reactorDestroysHull} from './reactor-survival.mjs';
import {fixedSystemPower,calculateReactorBudget} from './advanced-ship-state.mjs';
import {hullProfile} from './vorchar.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from './vorchan-trial-library.mjs';
import {VORCHAN_SCS_IDENTIFICATION} from './vorchan-scs-identification.mjs';
// Only verified power diamonds on the three actual Vorchan weapon mounts.
// Destroyed systems never release power; hangars and thrusters cannot be switched off.
export const VORCHAN_SWITCHABLE_POWER=Object.freeze({...Object.fromEntries(LIB.weaponMounts.map(m=>[m.id,LIB.weapons.find(w=>w.id===m.weaponId).powerRequired])),...Object.fromEntries(VORCHAN_SCS_IDENTIFICATION.systems.filter(s=>Number.isInteger(s.powerRequired)).map(s=>[s.id,s.powerRequired]))});
const nonnegative=n=>Number.isInteger(n)&&n>=0;
export function vorchanPowerBudget({trial,turn,deactivated=[],purchasedThrust=0,extraEWPower=0}){
 const hull=hullProfile(trial?.libraryId);
 if(!hull||!nonnegative(turn)||turn<1||!Array.isArray(deactivated)||!nonnegative(purchasedThrust)||!nonnegative(extraEWPower))throw new RangeError('Invalid power state');
 const switchable=fixedSystemPower(hull);
 if(new Set(deactivated).size!==deactivated.length||deactivated.some(id=>!Object.hasOwn(switchable,id)))throw new RangeError('Only verified power-using Vorchan mounts can be deactivated');
 const destroyed=trial.destroyedSystems??[];
 if(!Array.isArray(destroyed))throw new RangeError('Invalid destroyed systems');
 if(deactivated.some(id=>destroyed.includes(id)))throw new RangeError('Destroyed systems cannot release power');
 const engine=engineSystem(hull);
 const engineDestroyed=isOrbitalSatellite(hull)||destroyed.includes(engine?.id??'engine')||trial.engineDestroyed===true;
 const reactorDestroyed=destroyed.includes('reactor')||trial.reactorDestroyed===true;
 if(reactorDestroyed&&reactorDestroysHull(hull))throw new RangeError('Reactor destroyed: ship is destroyed');
 // Critical effects must be derived from verified rules, not guessed from damage boxes.
 const reactorLoss=trial.verifiedReactorPowerLoss??0;
 const engineLoss=trial.verifiedEngineThrustLoss??0;
 if(!nonnegative(reactorLoss)||!nonnegative(engineLoss))throw new RangeError('Unverified reactor/engine critical');
 if(Object.keys(trial.systemDamage??{}).some(id=>id===(engine?.id??'engine')||id==='reactor')&&trial.criticalDamageAdjudicated!==true)throw new RangeError('Engine/reactor damage requires critical adjudication');
 const shutdown=reactorDestroyed||!!(trial.condition&&trial.powerAllocation?.turn===turn&&trial.powerAllocation.reactorShutdown);
 const reserved=trial.powerAllocation?.turn===turn?trial.powerAllocation.advancedPower??{}:{};
 const {freedPower,availablePower,thrustPower,requiredPower}=calculateReactorBudget({hull,deactivated,destroyedSystems:destroyed,reactorLoss,purchasedThrust,ewPower:extraEWPower,sustainedPower:reserved.sustained??0,tractorPower:reserved.tractor??0,shutdown,maintainingJump:!!trial.jump?.maintaining});
 if(engineDestroyed&&purchasedThrust>0)throw new RangeError('Destroyed engine cannot purchase thrust');
 if(hasBioDrives(hull)&&(!nonnegative(trial.shadowFreeThrust)||purchasedThrust))throw new RangeError('Bio-Drive movement requires server-projected thrust; N/A engine efficiency does not permit purchased thrust');
 const freeThrust=engineDestroyed||shutdown?0:hasBioDrives(hull)?trial.shadowFreeThrust:Math.max(0,(engine?.iconValue??10)+crewFor(hull).freeThrust-engineLoss);
 return {turn,deactivated:[...deactivated],freedPower,reactorLoss,availablePower,requiredPower,unusedPower:availablePower-requiredPower,purchasedThrust,thrustPower,extraEWPower,freeThrust,availableThrust:engineDestroyed?0:freeThrust+purchasedThrust,engineDestroyed};
}
