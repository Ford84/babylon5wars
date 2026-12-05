import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateShipSchema} from '../scripts/ship-import-schema.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {bundleDifferences,verifySerializedRoundTrip} from '../scripts/audit-ship-bundles.mjs';
import {validateFleet} from '../shared/fleet-setup.mjs';
import {validateVariantCounts} from '../shared/variant-deployment.mjs';
const read=slug=>JSON.parse(readFileSync(new URL('../ship-imports/'+slug+'/ship.json',import.meta.url),'utf8'));
const emperor=read('emperors-transport'),maximus=read('primus-maximus');
test('pending command hulls preserve typed printed data and exact archive round trips',async()=>{
 for(const raw of [emperor,maximus]){
  const record={...raw,schemaVersion:2},runtime=HULL_PROFILES.find(h=>h.id===raw.id);
  assert.ok(runtime);assert.deepEqual(validateShipSchema(record).issues,[]);
  assert.deepEqual(bundleDifferences(raw,runtime),[]);
  assert.equal(await verifySerializedRoundTrip(record),true);
  assert.equal(raw.selectable,false);assert.equal(raw.automaticCombatReady,false);
 }
 assert.deepEqual(emperor.yachtComplement,{capacity:1,thrust:6,armour:2,defence:[10,12],damageBoxesEach:12,offensiveBonus:2,weapon:{id:'light-particle-gun',guns:1}});
 assert.equal(maximus.fleetInitiativeBonus,1);
 assert.equal(validateShipSchema({...emperor,schemaVersion:2,yachtComplement:{...emperor.yachtComplement,capacity:-1}}).valid,false);
 assert.equal(validateShipSchema({...maximus,schemaVersion:2,fleetInitiativeBonus:1.5}).valid,false);
});
test('archive validation is not activation approval for either command hull',()=>{
 for(const [raw,required] of [[emperor,[]],[maximus,[]]]){
  const report=shipCapabilityReport({...raw,schemaVersion:2},{existing:HULL_PROFILES});
  assert.deepEqual(report.activation.blockers.map(x=>x.path).sort(),required.sort());
  assert.ok(report.findings.some(x=>x.path==='scs.systems.command'&&x.status==='supported'));
 }
 const unresolved={...emperor,uniqueVessel:false};
 assert.ok(shipCapabilityReport(unresolved,{existing:HULL_PROFILES}).activation.blockers.some(x=>x.path==='deployment'&&x.status==='unsupported'));
 const unknown={...emperor,id:'centauri-unreviewed-specialty'};
 assert.ok(shipCapabilityReport(unknown,{existing:HULL_PROFILES}).activation.blockers.some(x=>x.path==='deployment'&&x.status==='unsupported'));
 const mismatch={...emperor,schemaVersion:2,hangar:{...emperor.hangar,yachts:2}};
 assert.ok(shipCapabilityReport(mismatch,{existing:HULL_PROFILES}).activation.blockers.some(x=>x.path==='yachtComplement'&&x.status==='missing-or-invalid'));
});
test('Specialty shares both the rare and uncommon Primus family allowances',()=>{
 const parent={id:emperor.variantOf},uncommon={id:'test-uncommon',variantOf:parent.id,deployment:'Uncommon'};
 const e=(record,count=1)=>({record,count});
 assert.equal(validateVariantCounts([e(emperor)]),true);
 assert.throws(()=>validateVariantCounts([e(emperor),e(maximus),e(parent,7)]),/Rare variant/);
 assert.equal(validateVariantCounts([e(emperor),e(maximus),e(parent,8)]),true);
 assert.throws(()=>validateVariantCounts([e(emperor),e(uncommon),e(parent)]),/Uncommon or rare/);
 assert.equal(validateVariantCounts([e(emperor),e(uncommon),e(parent,2)]),true);
});

 test('approved Emperor Specialty rule: unique across both fleets, shares Primus rare allowance, no escort required',()=>{
 const players=[{user_id:'p1'},{user_id:'p2'}],e=(id,owner,q)=>({ownerId:owner,catalogId:id,q,r:10,facing:1,speed:0,fighterFlights:{}}),other='centauri-vorchan-v3-2e-sf';
 const h=HULL_PROFILES.find(h=>h.id===emperor.id);assert.equal(h.uniqueVessel,true);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);
 const transport=e(emperor.id,'p1',5),opponent=e(other,'p2',8);
 assert.equal(validateFleet([transport,opponent],players,'standard','free').length,2);
 assert.equal(validateFleet([e(other,'p1',5),e(emperor.id,'p2',8)],players,'standard','free').length,2);
 assert.throws(()=>validateFleet([transport,e(emperor.id,'p1',6),opponent],players,'standard','free'),/Unique vessel/);
 assert.throws(()=>validateFleet([transport,e(emperor.id,'p2',8)],players,'standard','free'),/Unique vessel/);
 assert.throws(()=>validateFleet([transport,e(maximus.id,'p1',6),opponent],players,'standard','free'),/Rare variant/);
 const parents=Array.from({length:8},(_,i)=>e(emperor.variantOf,'p1',10+i));
 assert.equal(validateFleet([transport,e(maximus.id,'p1',6),...parents,opponent],players,'standard','free').length,11);
 });
