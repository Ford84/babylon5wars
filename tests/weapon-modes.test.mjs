import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPON_MODES,weaponMode,executableShipMode,shipModeOrNull} from '../shared/weapon-modes.mjs';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
test('seven damage modes, special and defensive-only modes are registered and immutable',()=>{
 assert.equal(Object.keys(WEAPON_MODES).length,9);
 assert.ok(Object.values(WEAPON_MODES).every(Object.isFrozen));
});
test('raking variants retain their volley sizes',()=>{
 assert.equal(executableShipMode('Raking').volleySize,10);
 assert.equal(executableShipMode('Raking (5)').volleySize,5);
 assert.equal(executableShipMode('Raking (7)').volleySize,7);
});
test('piercing retains targeting and small hull modifiers',()=>{
 const p=executableShipMode('Piercing');
 assert.equal(p.hitModifier,-4);assert.equal(p.minimumOEW,4);
 assert.deepEqual(p.excludedTargets,['fighter','shuttle']);assert.equal(p.smallHullDiceLoss,2);
});
test('unsupported and unknown ship modes fail closed',()=>{
 for(const m of ['Linked','unknown','Raking (0)']){
  assert.throws(()=>executableShipMode(m));assert.equal(shipModeOrNull(m),null);
 }
 assert.equal(weaponMode('Linked').status,'partial');
 assert.equal(executableShipMode('Flash').resolution,'flash');
});
test('every existing ship card has executable modes',()=>{
 for(const w of Object.values(WEAPON_CATALOG).filter(w=>w.firingOptions))for(const m of w.modes)assert.ok(executableShipMode(m));
});
