import test from 'node:test';
import assert from 'node:assert/strict';
import {addFleetSelection,lcvPurchaseLimit,lcvSlot,resizeLcvSlot,playerShipNumber,fleetTotals,BLUE_DWARF_ID} from '../shared/fleet-setup.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
const options={ownerId:'p1',catalogId:'narn-dsharda-v1-2e-rp2',side:0,mapPreset:'standard',mode:'free'};
const members=[{user_id:'p1'},{user_id:'p2'}];
test('LCV slot quantity expands to individually priced ships and respects limits',()=>{
 const hull=getBuiltinShip(options.catalogId);
 assert.equal(lcvPurchaseLimit(hull),4);
 assert.equal(lcvPurchaseLimit(getBuiltinShip(BLUE_DWARF_ID)),1);
 const entries=addFleetSelection([],options,3);
 assert.equal(entries.length,3);
 assert.deepEqual(lcvSlot(entries,1),{start:0,count:3});
 assert.equal(fleetTotals(entries,members)[0].points,3*hull.combatPoints);
 const four=resizeLcvSlot(entries,0,4,options);
 assert.equal(four.length,4);
 assert.equal(resizeLcvSlot(four,0,1,options).length,1);
 assert.throws(()=>addFleetSelection([],options,5));
 assert.throws(()=>resizeLcvSlot(four,0,0,options));
 assert.throws(()=>addFleetSelection(Array.from({length:16},()=>({ownerId:'p1'})),options,2));
});
test('ship numbers restart for each player even with interleaved entries',()=>{
 const entries=[{ownerId:'p1'},{ownerId:'p2'},{ownerId:'p1'},{ownerId:'p2'}];
 assert.deepEqual(entries.map((_,i)=>playerShipNumber(entries,i)),[1,1,2,2]);
});
