import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareWeapon} from '../shared/weapon-validation.mjs';
import {WEAPON_CATALOG,STAGED_WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
const fixture=()=>({id:'test-plasma',name:'Test Plasma',class:'Plasma',modes:['Raking (5)'],powerRequired:3,maximumRange:null,rangePenaltyPerHex:-1,rangeHexesPerStep:1,fireControl:[2,1,-2],intercept:null,armingTurns:2,firingOptions:[{turns:2,shots:1,damageDice:{count:2,sides:10,bonus:3,perHex:-1}}],behaviours:[],source:{publication:'Synthetic test fixture',reference:'Not official'}});
test('valid weapon derives type and mode metadata without modifying input',()=>{
 const w=fixture(),before=structuredClone(w),r=prepareWeapon(w,WEAPON_CATALOG);
 assert.deepEqual(w,before);assert.deepEqual(r.behaviour,{armourMode:'half',rakingVolleySize:5});assert.equal(r.verification.readyForCombat,false);
});
test('duplicate and unsupported rules rejected',()=>{
 for(const patch of [{id:'twin-array'},{class:'Antimatter'},{class:'Gravitic'},{modes:['Pulse']},{modes:['Defensive']},{behaviours:['overheat']},{behaviours:['variable-charge']}])assert.throws(()=>prepareWeapon({...fixture(),...patch},WEAPON_CATALOG));
});
test('malformed statistics and missing provenance rejected',()=>{
 for(const patch of [{powerRequired:-1},{fireControl:[1,2]},{intercept:1},{source:null},{maximumRange:0},{firingOptions:[]},{modes:['Raking (0)']},{behaviour:{armourMode:'ignore'}}])assert.throws(()=>prepareWeapon({...fixture(),...patch}));
});
test('only individually reviewed source cards are promoted',()=>{
 for(const id of Object.keys(STAGED_WEAPON_CATALOG))assert.equal(Object.hasOwn(WEAPON_CATALOG,id),["mass-driver","improved-neutron-laser","molecular-pulsar","particle-projector","light-particle-beam","tactical-laser","assault-laser","medium-plasma-cannon","sentinel-point-defence","neutron-laser","fusion-cannon","electro-pulse-gun","molecular-disruptor","antimatter-converter","gravity-net","shock-cannon","light-pulse-cannon","medium-pulse-cannon","heavy-pulse-cannon","light-plasma-cannon","heavy-plasma-cannon","medium-laser-cannon","heavy-laser-cannon","ion-torpedo","class-s-missile-rack","mag-gun","energy-mine","burst-beam","pulsar-mine","imperial-laser","heavy-particle-beam","light-particle-cannon","particle-cannon","railgun","light-laser-cannon","interceptor-mk-i","interceptor-prototype","interceptor-mk-ii","heavy-interceptor-battery","class-l-missile-rack","class-b-missile-rack","class-a-missile-rack","class-r-missile-rack","class-so-missile-rack","class-lh-missile-rack","quad-particle-array","laser-pulse-array","heavy-laser-pulse-array","heavy-bolter","medium-bolter","light-bolter","heavy-particle-cannon","lightning-cannon","discharge-gun","discharge-cannon","lightning-gun","discharge-pulsar","light-molecular-slicer-beam","heavy-phasing-pulse-cannon","medium-phasing-pulse-cannon","multiphased-cutter","light-multiphased-cutter","molecular-slicer-beam","heavy-molecular-slicer-beam","vortex-disruptor"].includes(id));
 assert.throws(()=>prepareWeapon({...fixture(),modes:['Sustained']},WEAPON_CATALOG),/Advanced mode imports/);
});

test('reviewed Vorlon base cards remain dynamic-combat only',()=>{
 for(const id of ['lightning-cannon','discharge-gun','discharge-cannon','lightning-gun','discharge-pulsar']){
  assert.equal(WEAPON_CATALOG[id].verification.registeredForShipFire,false,id);
  assert.equal(WEAPON_CATALOG[id].vorlonDynamicOnly,true,id);
 }
});

test('reviewed Mass Driver card is internal-only, not a promoted ship-fire capability',()=>{
 const w=WEAPON_CATALOG['mass-driver'];
 assert.equal(w.verification.sourceReviewed,true);
 assert.equal(w.verification.registeredForShipFire,false);
 assert.equal(w.verification.readyForCombat,false);
});
