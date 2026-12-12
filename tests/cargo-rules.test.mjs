import test from 'node:test';
import assert from 'node:assert/strict';
import {CENTAURI_CARGO_SHUTTLE,cargoCraftProfile,cargoCapacity,CARGO_FLYER,carrierCargoFlyers,initialiseCargoHolds,reconcileHold,reconcileFlyer,planCargoTransfers,cargoLossValid,passiveCargoLoss,hangarBoxCost} from '../shared/cargo-rules.mjs';
const systems=[{id:'cargo_a',kind:'cargo',verified:true,boxes:35,transferRate:5},{id:'cargo_c',kind:'cargo',verified:true,boxes:20,transferRate:4}];
const hull={scs:{systems:[...systems,{id:'hangar',kind:'hangar',boxes:4}]},hangar:{cargoFlyers:4,cargoFlyerProfile:CARGO_FLYER.id,cargoFlyerDamageBoxes:16}};
const ship={id:'retlata',owner_id:'p1',label:'Retlata',q:2,r:3,facing:1};
const setup=()=>({holds:initialiseCargoHolds(hull,{tracks:{cargo_a:{marked:0},cargo_c:{marked:0}}},{cargo_a:20}),systems,flyers:carrierCargoFlyers(ship,hull),turn:2});
test('Retlata printed fixed complement is four unarmed individual 16-box flyers',()=>{const f=setup().flyers;assert.equal(f.length,4);assert.equal(f[0].stats.thrust,10);assert.equal(f[0].stats.boxes,16);assert.equal(f[0].stats.armour,1);assert.deepEqual(f[0].stats.defence,{forward:9,aft:9,port:7,starboard:7});assert.equal(f[0].stats.weapon,null);});
test('cargo loads and unloads one unit per full turn aboard, never creates cargo',()=>{const s=setup(),id=s.flyers[0].id;const a=planCargoTransfers({...s,orders:[{craftId:id,holdId:'cargo_a',direction:'load'}]});assert.equal(a.holds.cargo_a.units,19);assert.equal(a.flyers[0].cargoUnits,1);assert.equal(s.holds.cargo_a.units,20);assert.throws(()=>planCargoTransfers({...s,...a,orders:[{craftId:id,holdId:'cargo_a',direction:'load'}]}));const b=planCargoTransfers({...s,...a,turn:3,orders:[{craftId:id,holdId:'cargo_c',direction:'unload'}]});assert.equal(b.holds.cargo_c.units,1);assert.equal(b.flyers[0].cargoUnits,0);});
test('must remain aboard; no transfer on launch, recovery, loss, or deployed status',()=>{const s=setup(),id=s.flyers[0].id,orders=[{craftId:id,holdId:'cargo_a',direction:'load'}];assert.throws(()=>planCargoTransfers({...s,orders,launch:[id]}));assert.throws(()=>planCargoTransfers({...s,orders,loss:[id]}));assert.throws(()=>planCargoTransfers({...s,orders,flyers:[{...s.flyers[0],recoveredTurn:2}]}));assert.throws(()=>planCargoTransfers({...s,orders,flyers:[{...s.flyers[0],status:'deployed'}]}));});
test('hold rate is shared by every flyer and rejected atomically',()=>{const s=setup();s.systems=[{...systems[0],transferRate:1}];assert.throws(()=>planCargoTransfers({...s,orders:s.flyers.slice(0,2).map(c=>({craftId:c.id,holdId:'cargo_a',direction:'load'}))}));assert.equal(s.holds.cargo_a.units,20);});
test('hold damage destroys equivalent cargo fraction, repair restores capacity only',()=>{const h={units:20,damageAccounted:0,lost:0};const x=reconcileHold(h,systems[1],5);assert.equal(x.units,15);assert.equal(x.lost,5);assert.deepEqual(reconcileHold(x,systems[1],5),x);assert.equal(reconcileHold(x,systems[1],0).units,15);});
test('cargo flyer damage destroys one carried unit per box, no double loss',()=>{const c={...setup().flyers[0],cargoUnits:8,damage:3};const x=reconcileFlyer(c);assert.equal(x.cargoUnits,5);assert.equal(x.cargoLost,3);assert.deepEqual(reconcileFlyer(x),x);assert.equal(reconcileFlyer({...x,status:'destroyed'}).cargoUnits,0);});
test('ordinary hangar needs two boxes; loss of either destroys the craft',()=>{const c=setup().flyers[0];assert.equal(hangarBoxCost(c,hull),1);assert.equal(hangarBoxCost(c,{hangar:{shuttles:2}}),2);const opts=[{id:c.id,boxes:2}];assert.equal(cargoLossValid(opts,[c.id],1),true);assert.deepEqual(passiveCargoLoss(opts,1),[c.id]);});

test('Lias uses five dedicated Centauri cargo shuttles with the printed stats',()=>{
 const profile=CENTAURI_CARGO_SHUTTLE;
 assert.equal(cargoCraftProfile('centauri-cargo-shuttle'),profile);
 const h={scs:{systems:[...systems,{id:'hangar',kind:'hangar',boxes:5}]},hangar:{cargoFlyers:5,cargoFlyerProfile:profile.id,cargoFlyerDamageBoxes:10}};
 const flyers=carrierCargoFlyers({...ship,id:'lias',label:'Lias'},h);
 assert.equal(flyers.length,5);assert.equal(new Set(flyers.map(c=>c.id)).size,5);
 for(const c of flyers){
  assert.equal(c.craftType,profile.id);assert.equal(c.stats.thrust,4);assert.equal(c.stats.boxes,10);
  assert.equal(c.stats.armour,0);assert.deepEqual(c.stats.defence,{forward:12,aft:12,port:14,starboard:14});
  assert.equal(c.stats.initiativeBonus,9);assert.equal(c.stats.weapon,null);
  assert.equal(cargoCapacity(c),10);assert.equal(hangarBoxCost(c,h),1);
  assert.equal(hangarBoxCost(c,{hangar:{shuttles:2}}),2);
 }
 const loaded=planCargoTransfers({holds:initialiseCargoHolds(h,{tracks:{}},{cargo_a:20}),systems,flyers,turn:2,orders:[{craftId:flyers[0].id,holdId:'cargo_a',direction:'load'}]});
 assert.equal(loaded.flyers[0].cargoUnits,1);assert.equal(loaded.holds.cargo_a.units,19);
 const damaged=reconcileFlyer({...loaded.flyers[0],cargoUnits:10,damage:3});
 assert.equal(cargoCapacity(damaged),7);assert.equal(damaged.cargoUnits,7);assert.equal(damaged.cargoLost,3);
 assert.throws(()=>carrierCargoFlyers(ship,{...h,hangar:{...h.hangar,cargoFlyerDamageBoxes:8}}));
 assert.equal(cargoCraftProfile('unknown-cargo-shuttle'),null);
});


test('Stage 1 cargo shuttle profiles retain distinct printed size, thrust and defence',()=>{
 for(const [id,thrust,count] of [['centauri-cargo-shuttle-11-thrust4',4,3],['centauri-cargo-shuttle-11-thrust3',3,8]]){
  const p=cargoCraftProfile(id);assert.equal(p.boxes,11);assert.equal(p.thrust,thrust);assert.equal(p.armour,0);assert.deepEqual(p.defence,{forward:13,aft:13,port:13,starboard:13});
  const h={scs:{systems:[{id:'hangar',kind:'hangar',boxes:count}]},hangar:{cargoFlyers:count,cargoFlyerProfile:id,cargoFlyerDamageBoxes:11}};
  const craft=carrierCargoFlyers(ship,h);assert.equal(craft.length,count);assert.ok(craft.every(c=>c.stats.thrust===thrust&&cargoCapacity(c)===11));assert.equal(cargoCapacity({...craft[0],damage:4}),7);
  assert.throws(()=>carrierCargoFlyers(ship,{...h,hangar:{...h.hangar,cargoFlyerDamageBoxes:10}}));
 }
 assert.equal(CENTAURI_CARGO_SHUTTLE.boxes,10);assert.equal(CENTAURI_CARGO_SHUTTLE.thrust,4);
});
