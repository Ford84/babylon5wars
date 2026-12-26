import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, resolve} from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const variants = ['escort', 'matter', 'particle', 'plasma'];

for (const variant of variants) {
  test(`Lupa ${variant}: official 2E/V4 drive armour is 4 in runtime and import records`, async () => {
    const id = `centauri-lupa-${variant}-v2-2e-v4`;
    const hull = (await import(`../shared/ships/centauri/${id}.mjs`)).default;
    const imported = JSON.parse(readFileSync(resolve(root, 'ship-imports', id, 'ship.json'), 'utf8'));
    const runtimeDrive = hull.scs.components.find(component => component.id === 'drive');
    const importDrive = imported.scs.components.find(component => component.id === 'drive');
    assert.ok(runtimeDrive, 'runtime drive component must exist');
    assert.ok(importDrive, 'import drive component must exist');
    assert.equal(hull.source.revision, 'Version 2: 2E/V4');
    assert.equal(hull.source.sha256, 'db6440e5f757570da6d506cb73a72ac0e0aa2d864bbb0c6700c5d42a25249782');
    assert.equal(runtimeDrive.armour, 4);
    assert.equal(importDrive.armour, 4);
    assert.equal(runtimeDrive.boxes, 8);
    assert.equal(importDrive.boxes, 8);
    assert.deepEqual(runtimeDrive.rows, [2, 3, 3]);
    assert.deepEqual(importDrive.rows, [2, 3, 3]);
    assert.equal(imported.combatPoints, hull.combatPoints, 'CP remains unchanged');
    assert.deepEqual(imported.weaponMounts, hull.weaponMounts, 'weapon mount armour remains unchanged');
  });
}
