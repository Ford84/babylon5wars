import test from 'node:test';
import assert from 'node:assert/strict';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {tacticalShuttleModel} from '../shared/ship-assets.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {carrierCargoFlyers} from '../shared/cargo-rules.mjs';
import {carrierFlyers} from '../shared/flyer-shuttle.mjs';
import {shuttleBayCraft} from '../shared/carrier-bay-operations.mjs';
import {allocateHangarGroups,planHangarTransaction} from '../shared/hangar-bays.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
const ids=["centauri-civilian-freighter-v1-2e-rp2","centauri-orto-v3-2e-wcr","centauri-virlisi-v3-2e-s8"];
test('Phase 9A actual registered hulls have verified receipts and exact craft tracks',async()=>{
 const specs=[[125,249,4,10,4,0,0],[315,535,18,11,4,0,12],[280,631,8,11,3,3,0]];
 for(const [i,id] of ids.entries()){
  const h=getBuiltinShip(id);assert.ok(h,id);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);
  const source=IMPORTED_SHIP_SOURCES.find(s=>s.id===id);assert.ok(source);assert.deepEqual(await verifyActivation(source),[]);
  const [cp,boxes,qty,craftBoxes,thrust,ordinary,armed]=specs[i];
  assert.deepEqual([h.combatPoints,h.damageDiagram.totalBoxes,h.hangar.cargoFlyers,h.hangar.cargoFlyerDamageBoxes,h.hangar.shuttles,h.hangar.assaultShuttles??0],[cp,boxes,qty,craftBoxes,ordinary,armed]);
  const ship={id:'carrier',label:h.name,owner_id:'p1',q:3,r:3,facing:0,speed:0};
  const cargo=carrierCargoFlyers(ship,h);assert.equal(cargo.length,qty);assert.ok(cargo.every(c=>c.stats.boxes===craftBoxes&&c.stats.thrust===thrust));assert.ok(cargo.every(c=>tacticalShuttleModel(c)===null));
  if(armed){const lakrit=carrierFlyers(ship,h,armed);assert.equal(lakrit.length,12);assert.ok(lakrit.every(c=>c.stats.boxes===8));
   const bays=h.hangar.bays.map(b=>({...b,available:true,rate:b.launchRate}));
   const groups=[...cargo,...lakrit].map(c=>({id:c.id,bayId:c.hangarBayId,craft:[shuttleBayCraft(c)]}));
   const assigned=allocateHangarGroups(h,bays,groups);assert.ok(cargo.every(c=>assigned[c.id]==='hangar_forward'));assert.ok(lakrit.every(c=>assigned[c.id]==='hangar'));
   const occupants=groups.map(g=>({...g.craft[0],bayId:assigned[g.id]}));
   const plan=planHangarTransaction(h,bays,occupants,{launch:[...cargo.slice(0,4),...lakrit.slice(0,6)].map(c=>c.id)});
   assert.deepEqual(plan.map(p=>p.used),[4,6]);
  }
 }
});
