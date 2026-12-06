import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponRecord,weaponBehaviour,shipWeapon} from '../shared/weapon-catalog.mjs';
import {prepareAdvancedWeapon} from '../shared/advanced-weapon-profiles.mjs';
import {shipDamageDice} from '../shared/ship-damage-dice.mjs';
import {ELECTRO_PULSE_GUN,electroPulseTargetEligible,resolveElectroPulseEffect} from '../shared/weapons/electro-pulse-gun.mjs';
test('both standard Minbari ships share the normal neutron laser, distinct from White Star',()=>{
 const w=weaponRecord('neutron-laser'),improved=weaponRecord('improved-neutron-laser');
 assert.deepEqual(w.modes,['Raking','Piercing','Sustained']);
 assert.deepEqual(w.fireControl,[4,4,1]);assert.equal(w.damage,'4d10+15');
 assert.equal(w.rangeHexesPerStep,4);assert.equal(w.intercept,null);
 assert.deepEqual(prepareAdvancedWeapon(w).sustained,{power:6,armingTurns:3,maxTurns:2,damageMode:'raking'});
 assert.equal(prepareAdvancedWeapon(improved).sustained.maxTurns,3);
 assert.equal(weaponBehaviour(w.id).rakingVolleySize,10);
 assert.deepEqual(shipDamageDice(w,{mode:'Raking'},()=>5),{damageDice:[5,5,5,5]});
});
test('fusion cannon is a single-shot molecular weapon with normal armour and interception',()=>{
 const w=shipWeapon('fusion-cannon',4);
 assert.equal(w.mounts,4);assert.equal(w.powerRequired,1);assert.equal(w.armingTurns,1);
 assert.equal(w.damage,'1d10+9');assert.deepEqual(w.fireControl,[3,3,4]);
 assert.equal(w.intercept,-2);assert.equal(w.behaviour.armourMode,'normal');
 assert.deepEqual(shipDamageDice(w,{mode:'Standard'},()=>7),{damageDice:[7]});
});
test('EP gun is held out of generic damage, and only eligible individual craft can be disabled',()=>{
 const ep=weaponRecord(ELECTRO_PULSE_GUN.id);assert.deepEqual(ep.modes,['Special']);assert.equal(ep.firingOptions[0].damageDice,undefined);assert.throws(()=>shipDamageDice(ep,{mode:'Special'},()=>1),/Missing conventional damage/);
 for(const target of [{kind:'capital'},{kind:'fighter',superHeavy:true},{kind:'fighter',status:'destroyed'}]){
  assert.equal(electroPulseTargetEligible(target),false);
  assert.throws(()=>resolveElectroPulseEffect({target,hit:true}),/Ineligible/);
 }
 const target={kind:'fighter'};
 assert.deepEqual(resolveElectroPulseEffect({target,hit:true}),{effect:true,damage:0,dropoutAtEndOfTurn:true});
 assert.deepEqual(resolveElectroPulseEffect({target,hit:false}),{effect:false,damage:0,dropoutAtEndOfTurn:false});
 assert.equal(resolveElectroPulseEffect({target:{kind:'shuttle'},hit:true}).dropoutAtEndOfTurn,true);
});
test('EP damage-reduced criticals require a separate d6 and can negate the effect',()=>{
 const args={target:{kind:'fighter'},hit:true,damageReducedCriticals:1};
 assert.throws(()=>resolveElectroPulseEffect(args),/d6/);
 assert.equal(resolveElectroPulseEffect({...args,criticalRoll:2}).effect,false);
 assert.equal(resolveElectroPulseEffect({...args,criticalRoll:3}).effect,true);
 assert.equal(resolveElectroPulseEffect({...args,damageReducedCriticals:3,criticalRoll:6}).effect,false);
 assert.equal(resolveElectroPulseEffect({...args,hit:false}).effect,false);
});
