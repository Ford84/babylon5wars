import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {gateImportedActivation,activationEvidenceProblems} from '../shared/ship-activation.mjs';
import {bundleDifferences,migrationCandidate} from '../scripts/audit-ship-bundles.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
const source=slug=>JSON.parse(readFileSync(new URL('../ship-imports/'+slug+'/ship.json',import.meta.url),'utf8'));
test('coverage identifies unknown systems, invalid shield arc and unresolved family instead of enabling them',()=>{
 const h={...source('white-star-command'),schemaVersion:2,variantOf:'unknown-parent',marineComplement:-1};
 h.scs.systems.find(s=>s.kind==='shield').arc.verified=false;
 h.scs.systems[0].unregisteredRule=true;
 const r=shipCapabilityReport(h,{existing:HULL_PROFILES});
 assert.equal(r.activation.status,'disabled');
 for(const p of ['variantOf','marineComplement','scs.systems.0.unregisteredRule'])assert.ok(r.activation.blockers.some(x=>x.path.includes(p)),p);
 assert.ok(r.activation.blockers.some(x=>x.path.endsWith('.arc')));
});
test('new import activation requires revision-specific evidence; existing hulls unchanged',()=>{
 const old=HULL_PROFILES.find(h=>h.selectable);
 assert.equal(gateImportedActivation(old),old);
 const h={...old,importContractVersion:2,selectable:true,automaticCombatReady:true};
 assert.ok(activationEvidenceProblems(h).length);
 assert.equal(gateImportedActivation(h).selectable,false);
 assert.equal(gateImportedActivation(h).automaticCombatReady,false);
 assert.equal(gateImportedActivation({...h,modelDeferred:true}).selectable,false);
});
test('migration never silently replaces changed source or runtime values',()=>{
 const h=source('centurion'),same={...h,selectable:true,verification:{sourceReviewed:true}};
 assert.equal(migrationCandidate(h,same).eligible,true);
 assert.deepEqual(bundleDifferences(h,{...same,combatPoints:h.combatPoints+1}),[{field:'combatPoints',status:'changed'}]);
 assert.equal(migrationCandidate(h,{...same,combatPoints:h.combatPoints+1}).eligible,false);
});

test('review fingerprint rejects changed ship data and requires the new import marker',async()=>{
 const {reviewFingerprint,verifyActivation}=await import('../scripts/verify-ship-activation.mjs');
 const h={...source('centurion'),id:'test-new-activation',importContractVersion:2,schemaVersion:2};
 assert.notEqual(reviewFingerprint(h),reviewFingerprint({...h,combatPoints:h.combatPoints+1}));
 assert.equal(reviewFingerprint(h),reviewFingerprint({...h,selectable:true,verification:{readyForCombat:true}}));
 assert.deepEqual(await verifyActivation(h),[]);
 assert.ok((await verifyActivation({...h,importContractVersion:undefined})).length);
 assert.ok((await verifyActivation({...h,selectable:true,automaticCombatReady:true})).length);
});

test('all newly imported runtime records are governed by the activation gate',async()=>{
 const {verifyActivation}=await import('../scripts/verify-ship-activation.mjs');
 const {IMPORTED_SHIP_SOURCES}=await import('../shared/imported-ships.mjs');
 for(const h of IMPORTED_SHIP_SOURCES)assert.deepEqual(await verifyActivation(h),[],h.id);
});
