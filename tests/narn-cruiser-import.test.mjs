import test from 'node:test';
import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {fighterOptionsForCarrier,GORITH_FLIGHT_DATA,FRAZI_FLIGHT_DATA} from '../shared/fighter-catalog.mjs';
import {fighterModel} from '../shared/ship-assets.mjs';
import {initialiseBallisticLaunchers} from '../shared/ballistic-battle.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
const ids=['narn-gquan-v3-2e-sf','narn-glan-v2-2e-sf','narn-gquonth-v2-2e-sf','narn-gtal-v2-2e-sf','narn-gstor-v2-2e-sf2'];
test('five reviewed GQuan family imports, variants, hangars and weapon profiles',()=>{
 const hs=ids.map(hullProfile);
 assert.ok(hs.every(Boolean));assert.deepEqual(hs.map(h=>h.combatPoints),[625,820,800,900,700]);assert.deepEqual(hs.map(h=>h.damageDiagram.totalBoxes),[592,600,599,620,594]);
 for(const [i,h] of hs.entries()){
  assert.ok(h.selectable&&h.automaticCombatReady);assert.equal(h.activationEvidence.approvalMode,'source-reviewed');assert.ok(validateShipRecord(h).valid);
  assert.equal(h.hangar.fighters,i===2?0:12);assert.equal(h.hangar.shuttles,i===3?4:2);
  assert.equal(h.hangar.shuttleDamageBoxes,8);
  assert.deepEqual(fighterOptionsForCarrier(h).map(f=>f.id),i===2?[]:['narn-gorith-v2-2e-sf','narn-frazi-v3-2e-sf','narn-tarza-v2-2e-sf']);
  if(i)assert.equal(h.variantOf,ids[0]);
  assert.equal(h.modelUrl,undefined);
  const launchers=initialiseBallisticLaunchers(h);
  assert.equal(Object.keys(launchers).length,[0,2,3].includes(i)?2:0);
 }
 assert.equal(hs[3].deployment,'Rare');assert.equal(hs[1].deployment,'Uncommon');
 assert.equal(weaponRecord('energy-mine').maximumRange,50);assert.equal(weaponRecord('ion-torpedo').fixedDamage,15);assert.equal(weaponRecord('mag-gun').firingOptions[0].damageDice.count,8);
});
test('source-reviewed Narn fighters use linked guns and generic formation tokens',()=>{
 assert.deepEqual([GORITH_FLIGHT_DATA,FRAZI_FLIGHT_DATA].map(x=>[x.combatPoints,x.structureBoxes,x.weapon.guns,x.weapon.linked,x.weapon.damage]),[[40,10,2,true,'1d6+3'],[58,12,2,true,'1d6+5']]);
 for(const f of [GORITH_FLIGHT_DATA,FRAZI_FLIGHT_DATA]){const m=fighterModel(f.id);assert.equal(m.formation.length,6);if(m.format==='token')assert.equal(m.url,undefined);else{assert.equal(m.format,'glb-gzip');assert.ok(existsSync(new URL('../public'+m.url,import.meta.url)));}}
});
