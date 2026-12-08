import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
const ids=['narn-katoc-v2-2e-sf','narn-katan-v2-2e-v4'];
test('KaToc family imports retain exact source systems, movement, weapon cards and variant',()=>{
 const hs=ids.map(hullProfile);assert.ok(hs.every(Boolean));assert.deepEqual(hs.map(h=>h.combatPoints),[575,600]);assert.deepEqual(hs.map(h=>h.damageDiagram.totalBoxes),[349,342]);assert.deepEqual(hs.map(h=>h.extraPower),[3,4]);
 for(const h of hs){
  assert.ok(h.selectable&&h.automaticCombatReady);assert.equal(h.activationEvidence.approvalMode,'source-reviewed');assert.ok(validateShipRecord(h).valid);
  assert.equal(h.class,'heavy_combat');assert.equal(h.rammingFactor,180);assert.equal(h.jumpDelay,null);assert.equal(h.initiativeBonus,6);
  assert.deepEqual(h.turnCost,[1,2,2,3,4,4,5,6,6,7,8,8]);assert.deepEqual(h.turnDelay,h.turnCost);
  assert.deepEqual(h.defence,{forward:12,aft:12,port:15,starboard:15});
  assert.equal(h.weaponMounts.length,7);assert.equal(h.hangar.fighters,6);assert.equal(h.hangarRate,6);assert.deepEqual(fighterOptionsForCarrier(h).map(f=>f.id),['narn-gorith-v2-2e-sf','narn-frazi-v3-2e-sf','narn-tarza-v2-2e-sf']);
  assert.equal(h.scs.systems.find(s=>s.id==='forward_structure').boxes,56);
  assert.equal(h.scs.systems.find(s=>s.id==='port_thrust').boxes,15);
  assert.ok(h.smallCraftDamageTracks.ordinaryShuttles.every(t=>t.length===8));
  assert.equal(h.modelUrl,undefined);
  assert.deepEqual(h.weaponMounts.map(m=>m.arc.coverageDegrees),[120,120,120,180,180,180,180]);
 }
 assert.equal(hs[1].variantOf,ids[0]);assert.equal(hs[1].deployment,'Uncommon');
 assert.deepEqual(hs[0].weaponMounts.map(m=>m.weaponId),['mag-gun','heavy-laser-cannon','heavy-laser-cannon',...Array(4).fill('light-pulse-cannon')]);
 assert.deepEqual(hs[1].weaponMounts.map(m=>m.weaponId),[...Array(3).fill('heavy-pulse-cannon'),...Array(4).fill('light-pulse-cannon')]);
 assert.equal(weaponRecord('mag-gun').firingOptions[0].damageDice.count,8);
 assert.ok(weaponRecord('heavy-laser-cannon').modes.includes('Sustained'));
 assert.equal(weaponRecord('heavy-pulse-cannon').maximumPulses,6);
});
