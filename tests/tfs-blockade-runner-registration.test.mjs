import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile,hullWeapon} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {IMPORTED_SHIP_DEFINITIONS} from '../shared/imported-ships.mjs';
import {activationManifest} from '../shared/ship-activation-registry.mjs';
const id='tfs-blockade-runner-v1-2e-rpp';
test('permanent Blockade Runner resolves without experimental registration or activation',()=>{
 const h=hullProfile(id);assert.ok(h);assert.equal(h.class,'heavy_combat');assert.equal(h.combatPoints,320);assert.equal(h.serviceYear,2249);assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);assert.ok(!activationManifest.enabled.includes(id));assert.equal(IMPORTED_SHIP_DEFINITIONS.filter(x=>x.id===id).length,1);
 assert.equal(Object.keys(newCondition(id).damage.tracks).length,17);assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),277);
 for(const m of h.weaponMounts)assert.equal(hullWeapon(id,m.id).id,'standard-particle-beam');
});
