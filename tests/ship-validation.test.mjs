import test from 'node:test';
import assert from 'node:assert/strict';
import {BUILTIN_SHIP_CATALOG,auditBuiltinShipRecords} from '../shared/ship-catalog.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
test('catalogue structural audit reports each existing hull',()=>{
 const results=auditBuiltinShipRecords();
 assert.equal(results.length,BUILTIN_SHIP_CATALOG.length);
 for(const r of results)assert.ok(r.valid, r.id+': '+JSON.stringify(r.issues));
});
test('validator rejects invalid armour, weapon links and hit charts',()=>{
 const ship=structuredClone(BUILTIN_SHIP_CATALOG[0]);
 ship.scs.systems[0].armour=-1;
 ship.weaponMounts[0].weaponId='missing';
 ship.hitCharts.forward[0][0]=2;
 const result=validateShipRecord(ship);
 assert.equal(result.valid,false);
 assert.ok(result.issues.some(x=>x.path.endsWith('.armour')));
 assert.ok(result.issues.some(x=>x.path.startsWith('weaponMounts.')));
 assert.ok(result.issues.some(x=>x.path==='hitCharts.forward'));
});
test('missing ship rejected',()=>assert.equal(validateShipRecord(null).valid,false));
