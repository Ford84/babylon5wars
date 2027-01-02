import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateImportVersion} from '../scripts/ship-import-schema.mjs';
import {validateDevelopmentSource,developmentPlan} from '../scripts/ship-development.mjs';
import {validateHangarBays,hangarBayStates} from '../shared/hangar-bays.mjs';
import {purchaseBlastAmmo} from '../shared/freedom-refit-weapon-rules.mjs';
const ship=JSON.parse(readFileSync(new URL('../ship-imports-pending/pestilence-strike-carrier/ship.json',import.meta.url)));
test('Pestilence remains an unpriced development conversion',()=>{
 assert.equal(ship.serviceYear,2258);assert.equal(ship.combatPoints,null);
 assert.equal(ship.selectable,false);assert.equal(ship.automaticCombatReady,false);
 assert.equal(validateImportVersion(ship).valid,true);
 assert.doesNotThrow(()=>validateDevelopmentSource(ship));
 assert.equal(validateImportVersion({...ship,selectable:true}).valid,false);
 assert.equal(developmentPlan(ship).status,'blocked');
});
test('Pestilence has independent ammunition and a ten-place shuttle bay',()=>{
 assert.deepEqual(validateHangarBays(ship),[]);
 const bay=hangarBayStates(ship,{}).find(b=>b.systemId==='shuttle_bay');
 assert.equal(bay.capacity,10);assert.equal(bay.launchRate,2);assert.equal(bay.rate,4);
 const ammo=purchaseBlastAmmo(ship).ammunition;
 assert.equal(Object.keys(ammo).length,6);
 assert(Object.values(ammo).every(a=>a.basic===20));
 assert.equal(ship.damageDiagram.totalBoxes,523);
});
