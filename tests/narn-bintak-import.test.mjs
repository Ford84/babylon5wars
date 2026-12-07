import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {vorchanHitToken,initialVorchanDamage,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {initialiseBallisticLaunchers} from '../shared/ballistic-battle.mjs';
const ids=['narn-bintak-v2-2e-sf','narn-dagkar-v2-2e-sf'];
test('Batch 10 official hulls, deployment limits, physical systems and independent launchers',()=>{
 const hs=ids.map(hullProfile);assert.ok(hs.every(Boolean));
 assert.deepEqual(hs.map(h=>h.combatPoints),[1250,750]);assert.deepEqual(hs.map(h=>h.damageDiagram.totalBoxes),[874,244]);assert.deepEqual(hs.map(h=>h.limitedDeploymentPercent),[10,33]);
 for(const [i,h] of hs.entries()){
  assert.ok(h.selectable&&h.automaticCombatReady);assert.equal(h.activationEvidence.approvalMode,'source-reviewed');assert.ok(validateShipRecord(h).valid);
  assert.equal(h.scs.systems.length,i===0?40:24);assert.equal(h.weaponMounts.length,i===0?21:12);
  assert.equal(h.hangar.shuttles,i===0?4:2);assert.equal(h.hangar.fighters,i===0?18:0);assert.equal(fighterOptionsForCarrier(h).length,i===0?2:0);
  assert.ok(h.smallCraftDamageTracks.ordinaryShuttles.every(t=>t.length===8));assert.equal(h.sensorStrength,i===0?10:6);
  assert.equal(Object.keys(initialiseBallisticLaunchers(h)).length,i===0?4:12);
  assert.equal(h.modelUrl,undefined);
 }
 const [b,d]=hs;
 for(const [w,n] of Object.entries({'mag-gun':1,'heavy-laser-cannon':6,'twin-array':5,'light-pulse-cannon':5,'energy-mine':2,'ion-torpedo':2}))assert.equal(b.weaponMounts.filter(m=>m.weaponId===w).length,n);
 assert.equal(b.hangarRate,6);assert.equal(b.scs.systems.find(s=>s.id==='jump_aft_centre').powerRequired,5);
 assert.equal(d.weaponMounts.filter(m=>m.weaponId==='energy-mine').length,6);assert.equal(d.weaponMounts.filter(m=>m.weaponId==='ion-torpedo').length,6);
 assert.ok(d.weaponMounts.every(m=>m.arc.coverageDegrees===120));
 assert.deepEqual(vorchanHitToken({incoming:'forward',locationRoll:7,libraryId:d.id}).candidates,['w_01','w_02','w_03','w_04','w_05','w_06']);
 assert.deepEqual(vorchanHitToken({incoming:'forward',locationRoll:11,libraryId:d.id}).candidates,['w_07','w_08','w_09','w_10','w_11','w_12']);
 for(const incoming of ['forward','aft']){
  const roll=incoming==='forward'?15:10;
  assert.deepEqual(vorchanHitToken({incoming,locationRoll:roll,libraryId:d.id}).candidates,['primary_structure']);
  const r=applyVorchanStandardVolley({state:initialVorchanDamage(d.id),damage:10,incoming,locationRoll:roll});assert.equal(r.state.tracks.primary_structure.marked,6);
 }
});
