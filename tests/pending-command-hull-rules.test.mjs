import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateShipSchema} from '../scripts/ship-import-schema.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {bundleDifferences,verifySerializedRoundTrip} from '../scripts/audit-ship-bundles.mjs';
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
 for(const [raw,required] of [[emperor,['scs.systems.command','yachtComplement','deployment']],[maximus,['scs.systems.command','fleetInitiativeBonus']]]){
  const report=shipCapabilityReport({...raw,schemaVersion:2},{existing:HULL_PROFILES});
  for(const path of required)assert.ok(report.activation.blockers.some(x=>x.path===path&&x.status==='unsupported'),path);
 }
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
