import {federationConstellationPhaserCards} from './federation-constellation-weapon-profiles.mjs';
import {confederationConstellationCards,constellationPhotonCard} from './confederation-weapon-profiles.mjs';
import {prepareAdvancedWeapon} from './advanced-weapon-profiles.mjs';
import {IMPORTED_WEAPONS,IMPORTED_WEAPON_DEFINITIONS} from './imported-weapons.mjs';
import {BUILTIN_WEAPON_DEFINITIONS} from './weapons/index.mjs';
import {composeWeaponBehaviours,delegatedWeaponBehaviours} from './weapon-behaviours.mjs';
import {executableShipMode} from './weapon-modes.mjs';
import {weaponTypeForRecord,weaponTypeBehaviour} from './weapon-types.mjs';
function freeze(value){if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}
// Explicit source-reviewed promotion; do not enable staged weapons automatically.
const promotedIds=new Set(["mass-driver","improved-neutron-laser","molecular-pulsar","particle-projector","light-particle-beam","tactical-laser","assault-laser","medium-plasma-cannon","sentinel-point-defence","neutron-laser","fusion-cannon","electro-pulse-gun","molecular-disruptor","antimatter-converter","gravity-net","shock-cannon","light-pulse-cannon","medium-pulse-cannon","heavy-pulse-cannon","light-plasma-cannon","heavy-plasma-cannon","medium-laser-cannon","heavy-laser-cannon","ion-torpedo","class-s-missile-rack","mag-gun","energy-mine","burst-beam","pulsar-mine","imperial-laser","heavy-particle-beam","light-particle-cannon","particle-cannon","railgun","light-laser-cannon","interceptor-mk-i","interceptor-prototype","interceptor-mk-ii","heavy-interceptor-battery","class-l-missile-rack","class-b-missile-rack","class-a-missile-rack","class-r-missile-rack","class-so-missile-rack","class-lh-missile-rack","quad-particle-array","laser-pulse-array","heavy-laser-pulse-array","heavy-bolter","medium-bolter","light-bolter","heavy-particle-cannon","lightning-cannon","discharge-gun","discharge-cannon","lightning-gun","discharge-pulsar","light-molecular-slicer-beam","heavy-phasing-pulse-cannon","medium-phasing-pulse-cannon","multiphased-cutter","light-multiphased-cutter","molecular-slicer-beam","heavy-molecular-slicer-beam","vortex-disruptor"]);
// Reviewed source cards available to the consolidated test engine only.
const shadowDevelopmentIds=new Set(["mass-driver","light-molecular-slicer-beam","heavy-phasing-pulse-cannon","medium-phasing-pulse-cannon","multiphased-cutter","light-multiphased-cutter","molecular-slicer-beam","heavy-molecular-slicer-beam","vortex-disruptor"]);
const promoted=IMPORTED_WEAPON_DEFINITIONS.filter(({record:w})=>promotedIds.has(w.id)).map(def=>{
 const w=def.record;
 if(w.verification?.sourceReviewed!==true||w.verification?.blockedBy?.length)throw new RangeError('Weapon source or mechanics not reviewed: '+w.id);
 if(w.modes.includes('Pulse')||w.modes.includes('Sustained'))prepareAdvancedWeapon(w);
 return {...def,record:{...structuredClone(w),verification:{...w.verification,registeredForShipFire:!shadowDevelopmentIds.has(w.id)&&w.vorlonDynamicOnly!==true&&w.weaponMovement!==true&&w.movementOnly!==true,...(w.movementOnly?{registeredForCraftMovement:true}:{}),...(w.weaponMovement?{registeredForWeaponMovement:true}:{}),readyForCombat:false}}};
});
const constellationCards=[...Object.values(confederationConstellationCards()),constellationPhotonCard()].map(record=>{
 if(record.modes.some(m=>m==='Sustained'||m==='Pulse'))prepareAdvancedWeapon(record);
 return {record:{...record,verification:{...record.verification,registeredForShipFire:record.id!=='confederation-photon-torpedo'}},behaviours:[]};
});
const federationMediumPhaser={record:{...federationConstellationPhaserCards()[0],verification:{readyForCombat:false,registeredForShipFire:true}},behaviours:[]};
const federationLightPhaser={record:{...federationConstellationPhaserCards()[1],verification:{readyForCombat:false,registeredForShipFire:true}},behaviours:[]};
const definitions=[federationMediumPhaser,federationLightPhaser,...constellationCards,...BUILTIN_WEAPON_DEFINITIONS.filter(x=>x.record.firingOptions),...promoted,...BUILTIN_WEAPON_DEFINITIONS.filter(x=>!x.record.firingOptions)];
if(new Set([...BUILTIN_WEAPON_DEFINITIONS,...IMPORTED_WEAPON_DEFINITIONS].map(x=>x.record.id)).size!==BUILTIN_WEAPON_DEFINITIONS.length+IMPORTED_WEAPON_DEFINITIONS.length)throw new Error('Duplicate weapon module ID');
for(const {record:w} of definitions)if(w.firingOptions)for(const m of w.modes){executableShipMode(m);if(w.class==='Gravitic'&&w.id!=='gravity-net')throw new RangeError('Unreviewed gravitic weapon '+w.id);if((m==='Special'||w.class==='Electromagnetic')&&!['electro-pulse-gun','gravity-net','shock-cannon','burst-beam','lightning-cannon','discharge-gun','discharge-cannon','lightning-gun','discharge-pulsar','vortex-disruptor'].includes(w.id))throw new RangeError('Unreviewed special weapon '+w.id);}
export const WEAPON_CATALOG=freeze(Object.fromEntries(definitions.map(({record:w,behaviours,modeOverrides})=>[w.id,{...w,behaviour:{...weaponTypeBehaviour(weaponTypeForRecord(w).id),...composeWeaponBehaviours(behaviours),...modeOverrides}}])));
export function weaponBehaviour(id){return weaponRecord(id).behaviour;}
// Coverage is queried separately so saved cards and reviewed hull fingerprints remain unchanged.
export const weaponSpecialistCoverage=(id,domain='ship')=>delegatedWeaponBehaviours(id,domain);
export const PLANET_CRACKER_CARD=freeze({id:"planet-cracker-beam",name:"Planet-Cracker Beam",class:"Electromagnetic",modes:["Special"],powerRequired:0,printedPower:96,maximumRange:4,fireControl:[null,null,null],armingTurns:1000,firingOptions:[],intercept:null,damage:"Destroys all physical targets in forward row",scenarioOnly:true,behaviour:{},verification:{sourceReviewed:true,registeredForShipFire:false}});
export function weaponRecord(id){if(id===PLANET_CRACKER_CARD.id)return PLANET_CRACKER_CARD;if(!Object.hasOwn(WEAPON_CATALOG,id))throw new RangeError('Unknown weapon '+id);return WEAPON_CATALOG[id];}
export function shipWeapon(id,mounts,installation={}){return {...structuredClone(weaponRecord(id)),...(mounts===undefined?{}:{mounts}),...installation};}
// Hull views share the immutable card's nested data. Mount counts and
// technology origin belong to the hull; battle state is stored separately.
export function shipWeaponForHull(id,mounts,installation={}){
 return {...weaponRecord(id),...(mounts===undefined?{}:{mounts}),...installation};
}
export function fighterWeapon(id,guns,linked,installation={}){const {id:catalogueId,...record}=structuredClone(weaponRecord(id));return {...record,guns,linked,...installation};}

// Immutable source records remain available for comparison, including the two
// explicitly promoted cards. All other imported weapons remain non-executable.
export const STAGED_WEAPON_CATALOG=freeze(Object.fromEntries(IMPORTED_WEAPONS.map(w=>[w.id,structuredClone(w)])));
