import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {vorchanHitToken,initialVorchanDamage,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {initialiseBallisticLaunchers} from '../shared/ballistic-battle.mjs';
import {validateElint} from '../shared/elint.mjs';
const ids=['narn-shokar-v2-2e-sf','narn-shokos-v2-2e-sf','narn-shokov-v2-2e-sf'];
test('Batch 9 source-reviewed scout and cutters retain their real systems and arcs',()=>{
 const hs=ids.map(hullProfile);assert.ok(hs.every(Boolean));
 assert.deepEqual(hs.map(h=>h.combatPoints),[575,325,400]);assert.deepEqual(hs.map(h=>h.damageDiagram.totalBoxes),[422,175,172]);
 for(const [i,h] of hs.entries()){
  assert.ok(h.selectable&&h.automaticCombatReady);assert.equal(h.activationEvidence.approvalMode,'source-reviewed');assert.ok(validateShipRecord(h).valid);
  assert.equal(h.scs.systems.length,i===0?26:17);assert.equal(h.weaponMounts.length,i===0?9:5);
  assert.equal(h.hangar.shuttles,i===0?2:1);assert.equal(h.hangar.fighters,i===0?6:0);assert.equal(fighterOptionsForCarrier(h).length,i===0?3:0);
  assert.ok(h.smallCraftDamageTracks.ordinaryShuttles.every(t=>t.length===8));
  assert.equal(h.sensorStrength,i===0?10:6);
  assert.equal(h.modelUrl,undefined);
 }
 assert.equal(hs[0].elint,true);assert.equal(hs[0].limitedDeploymentPercent,33);assert.deepEqual(hs[0].weaponMounts.map(m=>m.arc.coverageDegrees),[120,120,180,180,180,180,180,180,180]);
 assert.equal(hs[0].weaponMounts.filter(m=>m.weaponId==='burst-beam').length,2);
 for(const h of hs.slice(1)){
  assert.equal(h.agile,true);assert.equal(h.atmosphericCapable,true);assert.equal(h.scs.systems.find(s=>s.id==='primary_structure').boxes,48);
  assert.deepEqual(h.weaponMounts.map(m=>m.arc.coverageDegrees),[240,180,180,240,240]);
  assert.deepEqual(vorchanHitToken({incoming:'forward',locationRoll:15,libraryId:h.id}).candidates,['primary_structure']);
  assert.deepEqual(vorchanHitToken({incoming:'aft',locationRoll:8,libraryId:h.id}).candidates,['w_04','w_05']);
  const r=applyVorchanStandardVolley({state:initialVorchanDamage(h.id),damage:10,incoming:'forward',locationRoll:15});assert.equal(r.state.tracks.primary_structure.marked,7);
 }
 assert.equal(hs[2].variantOf,ids[1]);assert.equal(hs[2].deployment,'Rare');
 assert.deepEqual(hs[1].weaponMounts.map(m=>m.weaponId),['medium-pulse-cannon','burst-beam','burst-beam','light-pulse-cannon','light-pulse-cannon']);
 assert.equal(Object.keys(initialiseBallisticLaunchers(hs[2])).length,3);
});
test('ShoKar supports ELINT, cutters cannot',()=>{
 const s={id:'s',owner_id:'p1',q:0,r:0,public_state:{libraryId:ids[0]}},a={id:'a',owner_id:'p1',q:2,r:0,public_state:{libraryId:ids[1]}};
 assert.deepEqual(validateElint({ship:s,units:[s,a],offensive:{},elint:{defensive:{a:2}}}),{defensive:{a:2},disruption:{},blanket:0});
 assert.throws(()=>validateElint({ship:a,units:[s,a],offensive:{s:2},elint:{}}),/Only an ELINT ship/);
});
