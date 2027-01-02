import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import registered from '../shared/ships/confederation/confederation-constellation-v1-2e-st.mjs';
import {prepareShipData} from '../scripts/import-ship.mjs';
import {shipCapabilityReport,importSystemSupported} from '../scripts/ship-capability-report.mjs';
import {gateImportedActivation} from '../shared/ship-activation.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {matchesRegisteredConfederationConstellation as matches} from '../scripts/confederation-constellation-review.mjs';

const source=JSON.parse(readFileSync(new URL('../ship-imports/confederation-constellation-v1-2e-st/ship.json',import.meta.url)));

test('capability checks recognise the source and resolved registered installation',()=>{
 const prepared=prepareShipData(source,[]);
 assert.equal(matches(prepared),true);
 const report=shipCapabilityReport(source);
 assert.ok(!report.activation.blockers.some(b=>['confederationRules','faction'].includes(b.path)),
  JSON.stringify(report.activation.blockers));
 for(const kind of ['warp-engine','regenerative-generator','regenerative-projector']){
  assert.equal(importSystemSupported(source,kind),true);
  assert.equal(importSystemSupported({...source,jumpDelay:999},kind),false);
 }
 const changed=structuredClone(source);
 changed.regenerativeShields.maxStrength.forward--;
 assert.ok(shipCapabilityReport(changed).activation.blockers.some(b=>b.path==='confederationRules'));
});

test('reconciliation leaves the registered hull unavailable until activation review',()=>{
 const runtime=hullProfile(registered.id);
 assert.ok(runtime);
 assert.equal(matches(runtime),true);
 const damage=newCondition(runtime.id).damage;
 assert.equal(Object.keys(damage.tracks).length,49);
 assert.deepEqual(damage.regenerativeShields.strength,{forward:36,starboard:36,aft:36,port:36});
 assert.deepEqual(Object.keys(damage.warpDrive.engines).sort(),['warp_1','warp_2','warp_3','warp_4']);
 assert.equal(registered.selectable,false);
 assert.equal(registered.automaticCombatReady,false);
 assert.equal(registered.verification.sourceReviewed,false);
 assert.equal(gateImportedActivation(registered).selectable,false);
 assert.equal(gateImportedActivation(registered).automaticCombatReady,false);
});
