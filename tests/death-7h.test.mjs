import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewDeathCharts} from '../scripts/review-death-7h.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {prepareShipData} from '../scripts/import-ship.mjs';
import raw from '../shared/ships/death/death-four-horsemen-draft.mjs';
import {customGeometryDigestIssues} from '../scripts/custom-geometry-digest.mjs';
import {gateImportedActivation} from '../shared/ship-activation.mjs';
import {initialVorchanDamage} from '../shared/vorchan-damage.mjs';
test('Death routes exercise actual provisional geometry',()=>{
 const r=reviewDeathCharts();
 assert.equal(r.chartCount,5);assert.equal(r.deterministicCases,2000);
 assert.equal(r.realDraftInitialTrackCount,39);assert(r.actualRouteChecks>=39);
 assert.equal(r.liveActivationVerified,false);
});
test('source groups, disabled status and import are consistent',()=>{
 const h=hullProfile(raw.id);
 assert.equal(h.customRefit.configurationReview.status,'provisional-source-mapped');
 assert.equal(h.customRefit.chartReview.status,'provisional-death-routing');
 assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);
 const counts={};
 for(const m of h.weaponMounts){const key=m.section+'/'+m.weaponId;counts[key]=(counts[key]??0)+1;assert.equal(m.arc.verified,false);}
 assert.deepEqual(counts,{'forward/medium-blast-cannon':1,'forward/medium-pulse-cannon':2,
  'forward/light-blast-cannon':1,'forward/standard-particle-beam':3,'forward/interceptor-mk-i':1,
  'port/light-blast-cannon':1,'port/standard-particle-beam':2,
  'starboard/light-blast-cannon':1,'starboard/standard-particle-beam':2,
  'aft/light-blast-cannon':2,'aft/standard-particle-beam':3,'aft/interceptor-mk-i':1});
 const input=structuredClone(raw);delete input.importContractVersion;
 const prepared=prepareShipData(input,[]);
 assert.equal(prepared.verification.valid,true);assert.deepEqual(prepared.verification.warnings,[]);
 assert.deepEqual(customGeometryDigestIssues(input),[]);
});
test('digest and activation gates reject modified or promoted geometry',()=>{
 for(const change of [h=>h.scs.systems[0].armour++,h=>h.weaponMounts[0].arc.start=301,
  h=>h.hitCharts.forward[0][1]--,h=>h.smallCraftDamageTracks.ordinaryShuttles[0][0].rect[0]++]){
  const changed=structuredClone(raw);change(changed);assert(customGeometryDigestIssues(changed).length>0);
 }
 const promoted=gateImportedActivation({...structuredClone(raw),selectable:true,automaticCombatReady:true});
 assert.equal(promoted.selectable,false);assert.equal(promoted.automaticCombatReady,false);
 assert.equal(Object.keys(initialVorchanDamage('raider-battlewagon-v3-2e-sf').tracks).length>0,true);
});
