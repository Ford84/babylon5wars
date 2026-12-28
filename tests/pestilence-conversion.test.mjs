import test from 'node:test';
import assert from 'node:assert/strict';
import {pestilence, armamentTotals} from '../research/raider-horsemen/pestilence.mjs';
import carrier from '../shared/ships/raider/raider-strike-carrier-v3-2e-sf.mjs';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';

test('Pestilence worksheet preserves the RPG arc counts and flags the space discrepancy', () => {
  assert.deepEqual(armamentTotals(), {mediumBlast: 1, mediumPulse: 2, lightBlast: 5, particle: 9, interceptor: 2});
  const count = Object.values(armamentTotals()).reduce((a,b) => a+b, 0);
  assert.equal(count, 19);
  assert.equal(pestilence.rpg.structuralSpaces.weapons - count, 1);
  const spaces = Object.entries(pestilence.rpg.structuralSpaces).filter(([key]) => key !== 'total').reduce((n,[,v]) => n+v, 0);
  assert.equal(spaces, pestilence.rpg.structuralSpaces.total);
});

test('proposed conversion names the registered parent and exposes unresolved cards', () => {
  assert.equal(pestilence.parentHullId, carrier.id);
  const cards = new Set(Object.keys(WEAPON_CATALOG));
  for (const [type, id] of Object.entries(pestilence.proposedCards)) {
    assert.equal(cards.has(id), type !== 'lightBlast', id);
  }
  assert.equal(pestilence.selectable, false);
  assert.ok(pestilence.unresolved.length > 0);
});

test('parent carrier is unchanged and RPG craft totals are consistent', () => {
  assert.deepEqual(carrier.weapons.map(w => [w.id,w.mounts]), [['medium-pulse-cannon',4],['standard-particle-beam',4]]);
  assert.equal(carrier.hangar.fighters, 24);
  assert.equal(pestilence.rpg.craft.deltaV2 + pestilence.rpg.craft.starfox, 24);
});
