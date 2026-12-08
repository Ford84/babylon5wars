import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {initialiseBallisticLaunchers} from '../shared/ballistic-battle.mjs';
import {combatFlyerPurchase} from '../shared/flyer-shuttle.mjs';
import {validateElint} from '../shared/elint.mjs';
const ids=['narn-varnic-v2-2e-sf','narn-varloth-v2-2e-sf','narn-vakar-v2-2e-v4'];
test('three VarNic family imports preserve actual printed mounts, source geometry and variant restrictions',()=>{
 const hs=ids.map(hullProfile);assert.ok(hs.every(Boolean));assert.deepEqual(hs.map(h=>h.combatPoints),[580,520,650]);assert.deepEqual(hs.map(h=>h.damageDiagram.totalBoxes),[415,411,418]);
 for(const [i,h] of hs.entries()){
  assert.ok(h.selectable&&h.automaticCombatReady);assert.equal(h.activationEvidence.approvalMode,'source-reviewed');assert.ok(validateShipRecord(h).valid);
  assert.equal(h.rammingFactor,210);assert.equal(h.jumpDelay,20);assert.equal(h.initiativeBonus,2);assert.equal(h.sensorStrength,i===2?10:9);
  assert.equal(h.scs.systems.length,24);assert.equal(h.weaponMounts.length,8);assert.equal(h.hangarRate,6);assert.equal(h.hangar.shuttles,1);
  assert.equal(h.scs.systems.find(s=>s.id==='jump_aft_centre').boxes,18);
  assert.equal(h.smallCraftDamageTracks.ordinaryShuttles[0].length,8);
  assert.deepEqual(h.defence,{forward:14,aft:14,port:14,starboard:14});
  assert.deepEqual(h.turnCost,[1,1,2,2,3,3,4,4,5,5,6,6]);assert.equal(h.turnDelay[11],8);
  assert.equal(Object.keys(initialiseBallisticLaunchers(h)).length,1);
  if(i) {assert.equal(h.variantOf,ids[0]);assert.equal(h.deployment,'Uncommon');}
  if(i!==1){assert.equal(h.hangar.fighters,6);assert.deepEqual(fighterOptionsForCarrier(h).map(f=>f.id),['narn-gorith-v2-2e-sf','narn-tarza-v2-2e-sf']);}
 }
 assert.deepEqual(hs[0].weaponMounts.map(m=>m.weaponId),['heavy-pulse-cannon','ion-torpedo','medium-laser-cannon','medium-laser-cannon','twin-array','twin-array','light-pulse-cannon','light-pulse-cannon']);
 assert.deepEqual(vorchanHitToken({incoming:'port',locationRoll:6,libraryId:ids[0]}).candidates,['w_03','w_04']);
 assert.equal(hs[1].hangar.fighters,0);assert.equal(hs[1].hangar.assaultShuttles,6);assert.equal(hs[1].smallCraftDamageTracks.assaultShuttles.length,6);assert.equal(combatFlyerPurchase(hs[1],6).points,180);
 assert.equal(hs[2].elint,true);assert.equal(hs[2].limitedDeploymentPercent,33);
});
test('imported VaKar can allocate ELINT support; ordinary VarNic cannot',()=>{
 const scout={id:'s',owner_id:'p1',q:0,r:0,public_state:{libraryId:ids[2]}};
 const ally={id:'a',owner_id:'p1',q:2,r:0,public_state:{libraryId:ids[0]}};
 const enemy={id:'e',owner_id:'p2',q:3,r:0,public_state:{libraryId:ids[0]}};
 const units=[scout,ally,enemy],elint={defensive:{a:2},disruption:{e:3}};
 assert.deepEqual(validateElint({ship:scout,units,offensive:{},elint}),{...elint,blanket:0});
 assert.throws(()=>validateElint({ship:ally,units,offensive:{s:2},elint:{}}),/Only an ELINT ship/);
});
