import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {vorchanHitToken,initialVorchanDamage} from '../shared/vorchan-damage.mjs';
import {cargoHolds,carrierCargoFlyers,cargoCapacity,initialiseCargoHolds,planCargoTransfers,reconcileFlyer,hangarBoxCost,NARN_CARGO_SHUTTLE,CARGO_FLYER} from '../shared/cargo-rules.mjs';
import {readFileSync} from 'node:fs';
const ids=['narn-arcismus-v2-2e-sf','narn-tlacran-v1-2e-rp2','narn-tlos-v1-2e-rp2'];
test('three source reviewed cargo ships preserve cargo capacity and unique native craft tracks',()=>{
 const hs=ids.map(hullProfile);assert.ok(hs.every(Boolean));assert.deepEqual(hs.map(h=>h.combatPoints),[375,130,260]);
 for(const [i,h] of hs.entries()){
  assert.ok(h.selectable&&h.automaticCombatReady);assert.ok(validateShipRecord(h).valid);
  const expected=[4,1,10][i],ship={id:'c',label:h.name,owner_id:'p1',q:0,r:0,facing:0};
  assert.equal(h.hangar.cargoFlyers,expected);assert.equal(h.hangar.cargoFlyerProfile,NARN_CARGO_SHUTTLE.id);
  assert.equal(h.scs.cargoFlyerTracks.length,expected);assert.ok(h.scs.cargoFlyerTracks.every(t=>t.boxes===8&&t.damageBoxes.length===8));
  const craft=carrierCargoFlyers(ship,h);assert.equal(craft.length,expected);assert.equal(cargoCapacity(craft[0]),8);assert.deepEqual(craft[0].stats,NARN_CARGO_SHUTTLE);
  assert.equal(hangarBoxCost(craft[0],h),1);assert.equal(hangarBoxCost(craft[0],{hangar:{shuttles:2}}),2);
  const holds=cargoHolds(h);assert.equal(holds.reduce((n,s)=>n+s.boxes,0),[80,150,270][i]);
  const state=initialiseCargoHolds(h,initialVorchanDamage(h.id),{[holds[0].id]:3});
  const r=planCargoTransfers({holds:state,systems:holds,flyers:craft,turn:1,orders:[{craftId:craft[0].id,holdId:holds[0].id,direction:'load'}]});
  assert.equal(r.flyers[0].cargoUnits,1);assert.equal(r.holds[holds[0].id].units,2);
  assert.equal(reconcileFlyer({...r.flyers[0],damage:1}).cargoUnits,0);
 }
 assert.equal(CARGO_FLYER.boxes,16);assert.equal(hs[1].servicePeriod.start,2244);assert.equal(hs[2].servicePeriod.start,2244);
 assert.deepEqual(vorchanHitToken({incoming:'forward',locationRoll:18,primaryRoll:8,libraryId:ids[1]}).candidates,['cargo_a']);
 assert.deepEqual(vorchanHitToken({incoming:'forward',locationRoll:9,libraryId:ids[2]}).candidates,['cargo_a','cargo_d']);
 assert.deepEqual(vorchanHitToken({incoming:'port',locationRoll:7,libraryId:ids[2]}).candidates,['cargo_b','cargo_c']);
});
test('DSharda variants remain in development, with combined real physical tracks and explicit blockers',()=>{
 for(const [id,cp,boxes] of [['narn-dsharda-v1-2e-rp2',60,63],['narn-dsharda-pulse-v1-2e-rp2',80,67]]){
  assert.equal(hullProfile(id),null);
  const h=JSON.parse(readFileSync('ship-imports-pending/'+id+'/ship.json','utf8'));
  assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);assert.equal(h.combatPoints,cp);assert.equal(h.damageDiagram.totalBoxes,boxes);
  assert.ok(h.scs.systems.some(s=>s.kind==='drive'));assert.ok(h.scs.systems.some(s=>s.kind==='control'));
  assert.equal(h.verification.implementationPlan.status,'blocked');assert.equal(h.sourceMechanics.length,4);
 }
});
