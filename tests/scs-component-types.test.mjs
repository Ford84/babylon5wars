import test from 'node:test';
import assert from 'node:assert/strict';
import {componentType, componentTypeIds, resolveComponentType} from '../shared/scs-component-types.mjs';

test('component types resolve shared references', () => {
  assert.equal(componentTypeIds().length,110);
  const engine=resolveComponentType('engine');
  assert.equal(engine.definition.artworkId,'kind:engine');
  assert.equal(engine.criticalProfile.id,'engine');
  assert.ok(engine.artwork.icon);
  const flak=resolveComponentType('weapon:flak-cannon');
  assert.equal(flak.weaponRecord.id,'flak-cannon');
  assert.ok(flak.artwork.card);
  assert.equal(resolveComponentType('weapon:confederation-mk-xviii-phaser').approvedCard.status,'user-approved-custom');
  assert.equal(resolveComponentType('regenerator').artwork,null);
  assert.throws(()=>componentType('missing'),RangeError);
});

test('all definitions resolve their declared references', () => {
  for (const id of componentTypeIds()) {
    const {definition,artwork,criticalProfile,weaponRecord}=resolveComponentType(id);
    assert.equal(criticalProfile.id,definition.criticalProfileId);
    assert.equal(Boolean(artwork),Boolean(definition.artworkId));
    if (weaponRecord) assert.equal(weaponRecord.id,definition.weaponRecordId);
  }
});
