import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPON_BEHAVIOURS,composeWeaponBehaviours,hasWeaponBehaviour} from '../shared/weapon-behaviours.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
test('nineteen special behaviours registered',()=>{
 assert.equal(Object.keys(WEAPON_BEHAVIOURS).length,19);
 assert.ok(Object.values(WEAPON_BEHAVIOURS).every(Object.isFrozen));
});
test('behaviours compose independently of weapon identity',()=>{
 assert.deepEqual(composeWeaponBehaviours(['variable-charge','armour-erosion']),{variableCharge:true,armourErosion:true});
 assert.deepEqual(composeWeaponBehaviours(['deferred-structure-armour-reduction']),{deferredStructureArmourReduction:true});
 assert.deepEqual(composeWeaponBehaviours(),{});
});
test('unsupported and invalid behaviour assignments fail closed',()=>{
 for(const b of Object.values(WEAPON_BEHAVIOURS).filter(b=>b.status==='unsupported'))assert.throws(()=>composeWeaponBehaviours([b.id]),/Unsupported/);
 assert.throws(()=>composeWeaponBehaviours(['unknown']),/Unknown/);
 assert.throws(()=>composeWeaponBehaviours(['variable-charge','variable-charge']),/Invalid/);
});
test('existing catalogue behaviour assignments retained',()=>{
 assert.ok(hasWeaponBehaviour(weaponRecord('plasma-accelerator'),'variableCharge'));
 assert.ok(hasWeaponBehaviour(weaponRecord('plasma-stream'),'armourErosion'));
 assert.ok(hasWeaponBehaviour(weaponRecord('guardian-array'),'guardianInterception'));
 assert.equal(hasWeaponBehaviour(weaponRecord('twin-array'),'guardianInterception'),false);
 assert.equal(weaponRecord('plasma-stream').behaviour.rakingVolleySize,5);
 assert.equal(weaponRecord('battle-laser').behaviour.rakingVolleySize,10);
});
