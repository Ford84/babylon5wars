import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import base from '../shared/weapons/heavy-particle-cannon.mjs';
import twin from '../shared/weapons/twin-linked-heavy-particle-cannon.mjs';

const cat = new URL('../assets/scs-catalogue/', import.meta.url);
const read = path => readFileSync(new URL(path, cat), 'utf8');
const sha = value => createHash('sha256').update(value).digest('hex');

test('custom linked profile preserves the parent statistics and separates volleys', () => {
  assert.equal(twin.linkedGuns, 2);
  assert.equal(twin.linkedFire.hitRolls, 1);
  assert.equal(twin.linkedFire.sharedLocation, true);
  assert.equal(twin.linkedFire.separateVolleys, true);
  assert.deepEqual(twin.firingOptions[0].damageDice, base.firingOptions[0].damageDice);
  for (const field of ['fireControl', 'rangePenaltyPerHex', 'rangeHexesPerStep', 'armingTurns'])
    assert.deepEqual(twin[field], base[field]);
  assert.equal(twin.powerRequired, 2 * base.powerRequired);
  assert.equal(twin.verification.registeredForShipFire, false);
  assert.deepEqual(JSON.parse(read('weapon-records.json'))[twin.id], twin);
  const critical = JSON.parse(read('critical-links.json')).byWeapon;
  assert.equal(critical[twin.id], critical[base.id]);
});

test('linked icon and card are bound to vector artwork in the catalogue', () => {
  const custom = JSON.parse(read('custom-artwork.json'));
  const icon = custom.icons[twin.artwork.iconId];
  const card = custom.entries.find(entry => entry.id === twin.artwork.cardId);
  assert.equal(card.weaponId, twin.id);
  assert.equal(card.iconId, twin.artwork.iconId);
  for (const item of [icon, card]) {
    const svg = read(item.file);
    assert.equal(sha(svg), item.sha256);
    assert.match(svg, /<path\b/);
    assert.doesNotMatch(svg, /<(?:image|script|foreignObject)\b/);
  }
  const paths = [...read(icon.file).matchAll(/\bd="([^"]+)"/g)].map(m => m[1]);
  assert.ok(paths.some((d, i) => paths.indexOf(d) !== i), 'both guns reuse the same source paths');
});
