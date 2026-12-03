import {prepareAdvancedWeapon} from './advanced-weapon-profiles.mjs';
import {IMPORTED_WEAPONS} from './imported-weapons.mjs';
import {composeWeaponBehaviours} from './weapon-behaviours.mjs';
import {executableShipMode} from './weapon-modes.mjs';
import {weaponTypeForRecord,weaponTypeBehaviour} from './weapon-types.mjs';
// Migrated from existing ship and fighter SCS records; no statistics changed.
const weapon=(id,name,cls,count,bonus,perHex,rangePenaltyPerHex,rangeHexesPerStep,fireControl,powerRequired,turns,mode='Standard',intercept=null)=>({id,name,class:cls,damage:`${count}d10+${bonus}${perHex?' − Range':''}`,rangePenaltyPerHex,rangeHexesPerStep,fireControl,powerRequired,armingTurns:turns,intercept,modes:[mode],firingOptions:[{turns,shots:1,damageDice:{count,sides:10,bonus,perHex}}]});
const shipRecords=[{id:'ballistic-torpedo',name:'Ballistic Torpedo',class:'Ballistic',modes:['Standard'],powerRequired:6,maximumRange:25,rangePenaltyPerHex:0,damage:'2d10',damageDice:{count:2,sides:10,bonus:0,perHex:0},fireControl:[4,3,0],intercept:null,rateOfFire:'1 per turn; stores 6',capacity:6,maximumLaunchRange:25,maximumTravelRange:25,firingOptions:[{shots:1,turns:1,damageDice:{count:2,sides:10,bonus:0,perHex:0}}]},...[
  {id:'plasma-accelerator',name:'Plasma Accelerator',class:'Plasma',modes:['Standard'],
   powerRequired:5,maximumRange:null,rangePenaltyPerHex:-1,damageRangePenaltyPerHex:-1,
   damage:'4d10+12 minus 1 per hex',damageDice:{count:4,sides:10,bonus:12,perHex:-1},
   rangePenalty:'-1 per hex',fireControl:[3,1,-4],intercept:null,rateOfFire:'1 per 3 turns',
   firingOptions:[
    {shots:1,turns:3,damageDice:{count:4,sides:10,bonus:12,perHex:-1}},
    {shots:1,turns:1,damageDice:{count:1,sides:10,bonus:4,perHex:-1}},
    {shots:1,turns:2,damageDice:{count:2,sides:10,bonus:8,perHex:-1}}
   ],
   alternates:[{rateOfFire:'1 per turn',damage:'1d10+4 minus 1 per hex'},{rateOfFire:'1 per 2 turns',damage:'2d10+8 minus 1 per hex'}]},
  {id:'heavy-array',name:'Heavy Array',class:'Particle',modes:['Standard'],
   powerRequired:4,maximumRange:null,rangePenaltyPerHex:-1,damageRangePenaltyPerHex:0,
   damage:'2d10+6',damageDice:{count:2,sides:10,bonus:6,perHex:0},
   rangePenalty:'-1 per hex',fireControl:[4,3,2],intercept:-2,rateOfFire:'2 per turn',armingTurns:1,
   firingOptions:[{shots:2,turns:1,damageDice:{count:2,sides:10,bonus:6,perHex:0}}],
   source:{publication:'Centauri Secundus Assault Cruiser — Ships of the Fleet',revision:'Version 2: 2E/SF',page:1,archiveMember:'Ships of the Fleet/centauri secundus war cruiser.pdf',sha256:'50a96c9da9a01c19d5fd12e60e8931a8d320a435b264be30005cadd29f5b5f31',reference:'Weapon Data; 2E Rules Compendium Twin Array and Heavy Array'}},
  {id:'twin-array',name:'Twin Array',class:'Particle',modes:['Standard'],
   powerRequired:2,maximumRange:null,rangePenaltyPerHex:-2,damageRangePenaltyPerHex:0,
   damage:'1d10+4',damageDice:{count:1,sides:10,bonus:4,perHex:0},
   rangePenalty:'-2 per hex',fireControl:[4,5,6],intercept:-2,rateOfFire:'2 per turn',
   firingOptions:[{shots:2,turns:1,damageDice:{count:1,sides:10,bonus:4,perHex:0}}]}
 ],{id:'battle-laser',name:'Battle Laser',class:'Laser',powerRequired:6,modes:['Raking','Piercing'],damage:'4d10+12',rangePenaltyPerHex:-1,rangeHexesPerStep:4,fireControl:[4,3,-3],intercept:null,armingTurns:3,firingOptions:[{turns:3,shots:1,damageDice:{count:4,sides:10,bonus:12,perHex:0}}]},
 weapon('plasma-stream','Plasma Stream','Plasma',3,4,-1,-1,1,[2,2,-4],7,2,'Raking (5)'),
 weapon('matter-cannon','Matter Cannon','Matter',2,2,0,-1,2,[3,3,-2],4,2),
 weapon('standard-particle-beam','Standard Particle Beam','Particle',1,6,0,-1,1,[4,4,4],1,1,'Standard',-2),
 weapon('guardian-array','Guardian Array','Particle',1,5,0,-3,1,[null,null,8],2,1,'Standard',-3)];
const fighterRecords=[{id:'light-particle-gun',name:'Light Particle Gun',interceptable:true,damage:'1d6+2',rangePenaltyPerHex:-2,fireControl:null,rateOfFire:'once per turn'},
{id:'ultralight-particle-beam',name:'Ultralight Particle Beam',interceptable:true,damage:'1d6+1',rangePenaltyPerHex:-2,fireControl:null,rateOfFire:'once per turn'},
{id:'ion-bolt',name:'Ion Bolt',weaponClass:'ionic',damageMode:'standard',interceptable:true,damage:'3d6',rangePenaltyPerHex:-1,fireControl:[0,0,-4],rateOfFire:'once per two turns',rechargeTurns:2,interceptRating:null}];
function freeze(value){if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}
// Behaviour metadata mirrors the existing damage engine; not a new rules audit.
const behaviourAssignments={
 'twin-array':['independent-array'],
 'heavy-array':['independent-array'],
 'plasma-accelerator':['variable-charge'],
 'plasma-stream':['armour-erosion'],
 'guardian-array':['guardian-interception']
};
const modeOverrides={'plasma-stream':{rakingVolleySize:5},'battle-laser':{rakingVolleySize:10},'improved-neutron-laser':{rakingVolleySize:10}};
// Explicitly reviewed source cards, not a blanket activation of imported weapons.
const promotedIds=new Set(['improved-neutron-laser','molecular-pulsar']);
const promoted=IMPORTED_WEAPONS.filter(w=>promotedIds.has(w.id)).map(w=>{
 if(w.verification?.sourceReviewed!==true)throw new RangeError('Advanced weapon source not reviewed: '+w.id);
 prepareAdvancedWeapon(w);
 return {...structuredClone(w),verification:{...w.verification,registeredForShipFire:true,readyForCombat:false}};
});
shipRecords.push(...promoted);
for(const w of shipRecords)for(const m of w.modes)executableShipMode(m);
export const WEAPON_CATALOG=freeze(Object.fromEntries([...shipRecords,...fighterRecords].map(w=>[w.id,{...w,behaviour:{...weaponTypeBehaviour(weaponTypeForRecord(w).id),...composeWeaponBehaviours(behaviourAssignments[w.id]),...modeOverrides[w.id]}}])));
export function weaponBehaviour(id){return weaponRecord(id).behaviour;}
export function weaponRecord(id){if(!Object.hasOwn(WEAPON_CATALOG,id))throw new RangeError('Unknown weapon '+id);return WEAPON_CATALOG[id];}
export function shipWeapon(id,mounts,installation={}){return {...structuredClone(weaponRecord(id)),...(mounts===undefined?{}:{mounts}),...installation};}
export function fighterWeapon(id,guns,linked,installation={}){const {id:catalogueId,...record}=structuredClone(weaponRecord(id));return {...record,guns,linked,...installation};}

// Immutable source records remain available for comparison, including the two
// explicitly promoted cards. All other imported weapons remain non-executable.
export const STAGED_WEAPON_CATALOG=freeze(Object.fromEntries(IMPORTED_WEAPONS.map(w=>[w.id,structuredClone(w)])));
