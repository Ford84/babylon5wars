import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPON_CATALOG,weaponBehaviour,shipWeapon} from '../shared/weapon-catalog.mjs';
test('catalogue preserves existing special damage rules',()=>{
 assert.equal(Object.keys(WEAPON_CATALOG).length,93);
 assert.ok(WEAPON_CATALOG['light-blast-cannon']);
 assert.equal(WEAPON_CATALOG['mass-driver'].verification.registeredForShipFire,false);
 assert.equal(WEAPON_CATALOG['mass-driver'].verification.readyForCombat,false);
 for(const id of ['heavy-bolter','medium-bolter','light-bolter','heavy-particle-cannon','class-lh-missile-rack'])assert.ok(WEAPON_CATALOG[id],id);
 for(const id of ['lightning-cannon','discharge-cannon','lightning-gun','discharge-pulsar'])assert.equal(WEAPON_CATALOG[id].vorlonDynamicOnly,true,id);
 assert.equal(WEAPON_CATALOG['discharge-gun'].verification.registeredForShipFire,false);
 assert.equal(weaponBehaviour('heavy-array').armourMode,'normal');
 assert.equal(weaponBehaviour('plasma-accelerator').variableCharge,true);
 assert.equal(weaponBehaviour('plasma-stream').rakingVolleySize,5);
 assert.equal(weaponBehaviour('plasma-stream').armourErosion,true);
 assert.equal(weaponBehaviour('matter-cannon').armourMode,'ignore');
 assert.equal(weaponBehaviour('battle-laser').rakingVolleySize,10);
});
test('ship installations cannot mutate catalogue',()=>{
 const a=shipWeapon('twin-array',2);
 a.fireControl[0]=99;
 assert.equal(shipWeapon('twin-array',8).fireControl[0],4);
 assert.equal(Object.isFrozen(WEAPON_CATALOG['twin-array'].fireControl),true);
});

import {NIAL_FLIGHT_DATA,TISHAT_FLIGHT_DATA} from '../shared/fighter-catalog.mjs';
import {COMBAT_FLYER} from '../shared/combat-flyers.mjs';
test('Shared light fusion weapon preserves Nial, Tishat and Combat Flyer printed combat values',()=>{const w=WEAPON_CATALOG['light-fusion-cannon'];assert.equal(w.damage,'1d6+4');assert.equal(w.rangePenaltyPerHex,-2);assert.equal(w.fireControl,null);for(const f of [NIAL_FLIGHT_DATA,TISHAT_FLIGHT_DATA]){assert.equal(f.weapon.damage,w.damage);assert.equal(f.weapon.rangePenaltyPerHex,w.rangePenaltyPerHex);assert.equal(f.weapon.linked,true);assert.equal(f.weapon.weaponClass,'molecular');}assert.equal(NIAL_FLIGHT_DATA.weapon.guns,3);assert.equal(TISHAT_FLIGHT_DATA.weapon.guns,2);assert.equal(COMBAT_FLYER.weapon.damage,w.damage);assert.equal(COMBAT_FLYER.weapon.rangePenaltyPerHex,w.rangePenaltyPerHex);assert.deepEqual(COMBAT_FLYER.weapon.gunIds,[1,2]);});

// Centaurum v2 2E/WCR p1, corroborated by eight other Centauri SCS cards.
test('Imperial Laser uses the printed five-point power demand without changing its firing profile',()=>{
 const w=WEAPON_CATALOG['imperial-laser'];
 assert.equal(w.powerRequired,5);
 assert.equal(shipWeapon('imperial-laser',6).powerRequired,5);
 assert.equal(shipWeapon('imperial-laser',6).mounts,6);
 assert.equal(w.damage,'4d10+8');
 assert.deepEqual(w.fireControl,[3,2,-5]);
 assert.equal(w.rangePenaltyPerHex,-1);
 assert.equal(w.rangeHexesPerStep,3);
 assert.equal(w.armingTurns,4);
 assert.deepEqual(w.modes,['Raking']);
 assert.equal(weaponBehaviour('imperial-laser').rakingVolleySize,10);
});

test('eight reviewed Shadow development cards retain explicit origin but remain unapproved for live ship fire',()=>{
 for(const id of ["light-molecular-slicer-beam","heavy-phasing-pulse-cannon","medium-phasing-pulse-cannon","multiphased-cutter","light-multiphased-cutter","molecular-slicer-beam","heavy-molecular-slicer-beam","vortex-disruptor"]){const w=WEAPON_CATALOG[id];assert.equal(w.technologyOrigin,'first-one',id);assert.equal(w.verification.sourceReviewed,true,id);assert.equal(w.verification.registeredForShipFire,false,id);assert.equal(w.verification.readyForCombat,false,id);}
});

test('Freedom refit adds exactly the reviewed Flak and Medium Blast Cannon cards',()=>{
 for(const [id,mode] of [['flak-cannon','Flash'],['medium-blast-cannon','Pulse']]){
  const w=WEAPON_CATALOG[id];
  assert.equal(w.verification.sourceReviewed,true);
  assert.equal(w.verification.registeredForShipFire,true);
  assert.equal(w.class,'Matter');
  assert.deepEqual(w.modes,[mode]);
  assert.equal(weaponBehaviour(id).armourMode,'ignore');
 }
});
