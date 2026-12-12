import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPON_TYPES,weaponType,weaponTypeBehaviour,weaponTypeForRecord} from '../shared/weapon-types.mjs';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
test('all ten types are recognised and immutable',()=>{
 assert.equal(Object.keys(WEAPON_TYPES).length,10);
 assert.equal(weaponType('Plasma'),WEAPON_TYPES.plasma);
 assert.ok(Object.values(WEAPON_TYPES).every(Object.isFrozen));
 assert.throws(()=>weaponType('unknown'),/Unknown/);
});
test('existing catalogue armour metadata is unchanged',()=>{
 for(const w of Object.values(WEAPON_CATALOG)){
  const expected=w.class==='Plasma'?'half':w.class==='Matter'||['light-molecular-slicer-beam','molecular-slicer-beam','heavy-molecular-slicer-beam'].includes(w.id)?'ignore':'normal';
  assert.equal(w.behaviour.armourMode,expected,w.id);
  assert.equal(weaponTypeForRecord(w).armourMode,expected,w.id);
 }
 assert.equal(weaponTypeForRecord(WEAPON_CATALOG['light-particle-gun']).id,'particle');
 assert.equal(weaponTypeForRecord(WEAPON_CATALOG['ion-bolt']).id,'ionic');
});
test('unsupported types cannot supply executable armour defaults',()=>{
 for(const t of Object.values(WEAPON_TYPES).filter(t=>t.status==='unsupported'))assert.throws(()=>weaponTypeBehaviour(t.id),/Unsupported/);
 assert.throws(()=>weaponTypeForRecord({id:'unclassified'}),/Unknown/);
});
test('type metadata distinguishes armour, overkill and interception',()=>{
 assert.equal(WEAPON_TYPES.matter.overkill,'discard');
 assert.equal(WEAPON_TYPES.laser.interceptable,false);
 assert.deepEqual(weaponTypeBehaviour('plasma'),{armourMode:'half'});
});

test('all existing ship cards retain interception and overkill eligibility',()=>{
 for(const w of Object.values(WEAPON_CATALOG).filter(w=>w.firingOptions)){
  const t=weaponTypeForRecord(w);
  assert.equal(t.interceptable,w.class!=='Laser'&&!['gravity-net','light-molecular-slicer-beam','molecular-slicer-beam','heavy-molecular-slicer-beam'].includes(w.id),w.id);
  assert.equal(t.overkill==='discard',w.class==='Matter',w.id);
 }
});
