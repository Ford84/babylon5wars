import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {sheetRecord} from '../scripts/scs-catalogue/ship-sheet-data.mjs';
import battlewagon from '../shared/ships/raider/raider-battlewagon-v3-2e-sf.mjs';

test('sheet export retains reviewed statistics and only sensor system data',()=>{
 const r=sheetRecord(battlewagon);
 assert.equal(r.id,'raider-battlewagon-v3-2e-sf');
 assert.deepEqual(r.turnCostRatio,{numerator:4,denominator:3});
 assert.equal(r.turnCost.length,12);
 assert.equal(r.sensorStrength,6);
 assert.ok(r.systems.every(s=>s.kind==='sensor'&&!('damageBoxes' in s)));
 assert.ok(!('weaponMounts' in r));
});
test('registry exporter resolves the actual hull and rejects unknown IDs',()=>{
 const cli='scripts/scs-catalogue/export-ship-sheet-data.mjs';
 const r=JSON.parse(execFileSync(process.execPath,[cli,'raider-battlewagon-v3-2e-sf'],{encoding:'utf8'}));
 assert.deepEqual(r,sheetRecord(battlewagon));
 assert.throws(()=>execFileSync(process.execPath,[cli,'unknown-sheet-hull'],{stdio:'pipe'}));
});
