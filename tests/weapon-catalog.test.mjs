import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPON_CATALOG,weaponBehaviour,shipWeapon} from '../shared/weapon-catalog.mjs';
test('catalogue preserves existing special damage rules',()=>{
 assert.equal(Object.keys(WEAPON_CATALOG).length,14);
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
