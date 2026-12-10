import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {IMPORTED_SHIP_SOURCES,IMPORTED_SHIP_DEFINITIONS} from '../shared/imported-ships.mjs';
import {registryProblems,activationManifest,acceptanceEvidence} from '../shared/ship-activation-registry.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {bundleDifferences} from '../scripts/audit-ship-bundles.mjs';
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {validateFleet,fleetEntryPoints} from '../shared/fleet-setup.mjs';
import {modernProfiles} from '../shared/vorlon-modern-weapons.mjs';
const cases=[['vorlon-destroyer-escort-v2-2e-sf',1300,24,12,3],['vorlon-scout-v2-2e-sf',1250,24,10,1],['vorlon-transport-v2-2e-sf',600,16,8,1]];
test('activation registry contains three new source-reviewed hulls with no structural problems',()=>{
 assert.deepEqual(registryProblems(IMPORTED_SHIP_DEFINITIONS),[]);
 for(const [id] of cases){assert.ok(activationManifest.enabled.includes(id));assert.equal(acceptanceEvidence.records[id].approvalMode,'source-reviewed');}
});
for(const [id,points,capacity,recharge,mounts] of cases){
 test(id+' exact source, capability, runtime, receipt and SVG checks',async()=>{
  const raw=JSON.parse(readFileSync(new URL('../ship-imports/'+id+'/ship.json',import.meta.url)));
  const source=IMPORTED_SHIP_SOURCES.find(h=>h.id===id),runtime=getBuiltinShip(id);
  assert.ok(source&&runtime);assert.equal(raw.selectable,false);assert.equal(raw.automaticCombatReady,false);
  assert.deepEqual(shipCapabilityReport(raw,{existing:IMPORTED_SHIP_SOURCES}).activation.blockers,[]);
  assert.deepEqual(await verifyActivation(source),[]);
  assert.deepEqual(bundleDifferences(raw,source),[]);
  assert.deepEqual(validateShipRecord(runtime).issues,[]);assert.equal(validateShipRecord(runtime).valid,true);
  assert.equal(runtime.selectable,true);assert.equal(runtime.automaticCombatReady,true);
  const capacitor=runtime.scs.systems.find(s=>s.kind==='capacitor');
  assert.equal(capacitor.boxes,capacity);assert.equal(capacitor.rechargeRate,recharge);
  assert.equal(runtime.weaponMounts.length,mounts);assert.ok(runtime.weaponMounts.every(m=>m.weaponId==='discharge-gun'));
  assert.ok(modernProfiles(runtime).discharge);assert.equal(modernProfiles(runtime).lightning,undefined);
  assert.equal(runtime.combatPoints,points);
 });
 test(id+' selectable catalogue, fleet validation and points',()=>{
  const entry=listBuiltinShips().find(h=>h.id===id);assert.ok(entry?.selectable&&entry.automaticCombatReady);
  const members=[{user_id:'p1'},{user_id:'p2'}];
  const entries=[{ownerId:'p1',catalogId:id,q:5,r:10,facing:1,speed:0,fighterFlights:{}},{ownerId:'p2',catalogId:'centauri-vorchan-v3-2e-sf',q:9,r:10,facing:4,speed:0,fighterFlights:{}}];
  assert.equal(validateFleet(entries,members,'standard','free').length,2);assert.equal(fleetEntryPoints(entries[0]),points);
 });
}
