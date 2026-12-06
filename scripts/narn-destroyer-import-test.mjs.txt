import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {shipRaceId,shipsForRace} from '../shared/ship-races.mjs';
import {calculateReactorBudget} from '../shared/advanced-ship-state.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {readFileSync} from 'node:fs';
const ids=['narn-rongoth-v2-2e-sf','narn-rothan-v2-2e-sf'];
test('reviewed destroyer imports are playable generic tokens with exact SCS systems',()=>{
 const hulls=ids.map(hullProfile);
 assert.ok(hulls.every(Boolean),'Both official imports must be present');
 assert.deepEqual(hulls.map(h=>h.combatPoints),[485,460]);
 assert.deepEqual(hulls.map(h=>h.damageDiagram.totalBoxes),[317,321]);
 assert.deepEqual(hulls.map(h=>h.extraPower),[0,-2]);
 assert.equal(hulls[1].variantOf,hulls[0].id);assert.equal(hulls[1].deployment,'Common');
 for(const h of hulls){
  assert.ok(h.selectable&&h.automaticCombatReady);
  assert.equal(h.activationEvidence.approvalMode,'source-reviewed');
  assert.equal(shipRaceId(h),'narn');
  assert.equal(h.weaponMounts.length,8);
  assert.equal(h.hangar.shuttleDamageBoxes,8);
  assert.equal(h.hangar.shuttleArmour,1);
  assert.deepEqual(h.hangar.shuttleDefence,[10,12]);
  assert.ok(h.smallCraftDamageTracks.ordinaryShuttles.every(t=>t.length===8));
  assert.ok(validateShipRecord(h).valid);
  assert.equal(h.modelUrl,undefined);
  for(const u of [h.scsImage,h.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg')])assert.match(readFileSync(new URL('../public'+u,import.meta.url),'utf8'),/viewBox="0 0 612 792"/);
 }
 assert.equal(shipsForRace(hulls,'narn').length,2);
 assert.throws(()=>calculateReactorBudget({hull:hulls[1]}),/shortage/);
 assert.equal(calculateReactorBudget({hull:hulls[1],deactivated:['w_07']}).availablePower,0);
});
