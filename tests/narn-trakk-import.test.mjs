import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {vorchanHitToken,initialVorchanDamage,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
const ids=['narn-trakk-v2-2e-sf','narn-tnorr-v2-2e-sf2'];
test('T Rakk family source reviewed imports preserve physical systems, atmospheric flag and variant',()=>{
 const hs=ids.map(hullProfile);assert.ok(hs.every(Boolean));assert.deepEqual(hs.map(h=>h.combatPoints),[350,425]);assert.deepEqual(hs.map(h=>h.damageDiagram.totalBoxes),[224,220]);
 for(const h of hs){
  assert.ok(h.selectable&&h.automaticCombatReady);assert.equal(h.activationEvidence.approvalMode,'source-reviewed');assert.ok(validateShipRecord(h).valid);
  assert.equal(h.class,'heavy_combat');assert.equal(h.rammingFactor,120);assert.equal(h.jumpDelay,null);assert.equal(h.initiativeBonus,6);assert.equal(h.extraPower,0);assert.equal(h.atmosphericCapable,true);
  assert.deepEqual(h.turnCost,[1,1,1,2,2,2,3,3,3,4,4,4]);assert.deepEqual(h.turnDelay,[1,1,2,2,3,3,4,4,5,5,6,6]);assert.deepEqual(h.pivotCost,[1,1]);assert.deepEqual(h.rollCost,[2,2]);
  assert.deepEqual(h.defence,{forward:10,aft:10,port:16,starboard:16});assert.equal(h.sensorStrength,6);
  assert.equal(h.scs.systems.length,17);assert.equal(h.weaponMounts.length,4);assert.equal(h.hangar.fighters,0);assert.equal(fighterOptionsForCarrier(h).length,0);
  assert.equal(h.hangar.shuttles,1);assert.equal(h.hangarRate,1);assert.equal(h.smallCraftDamageTracks.ordinaryShuttles.length,1);assert.equal(h.smallCraftDamageTracks.ordinaryShuttles[0].length,8);
  assert.deepEqual(vorchanHitToken({incoming:'forward',locationRoll:5,libraryId:h.id}).candidates,['w_01','w_02']);
  assert.deepEqual(vorchanHitToken({incoming:'aft',locationRoll:7,libraryId:h.id}).candidates,['w_04']);
  const r=applyVorchanStandardVolley({state:initialVorchanDamage(h.id),damage:10,incoming:'forward',locationRoll:11});assert.equal(r.state.tracks.forward_structure.marked,6);
  assert.equal(h.modelUrl,undefined);
 }
 assert.equal(hs[1].variantOf,ids[0]);assert.equal(hs[1].deployment,'Uncommon');
 assert.deepEqual(hs[0].weaponMounts.map(m=>m.weaponId),['heavy-plasma-cannon','heavy-plasma-cannon','standard-particle-beam','standard-particle-beam']);
 assert.deepEqual(hs[1].weaponMounts.map(m=>m.weaponId),['heavy-pulse-cannon','heavy-pulse-cannon','light-pulse-cannon','light-pulse-cannon']);
 assert.deepEqual(hs[0].weaponMounts.map(m=>m.arc.coverageDegrees),[60,60,240,240]);assert.deepEqual(hs[1].weaponMounts.map(m=>m.arc.coverageDegrees),[120,120,240,240]);
 assert.equal(weaponRecord('heavy-plasma-cannon').firingOptions[0].damageDice.count,4);assert.equal(weaponRecord('standard-particle-beam').firingOptions[0].damageDice.bonus,6);
});
