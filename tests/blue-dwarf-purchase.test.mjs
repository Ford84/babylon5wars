import test from 'node:test';import assert from 'node:assert/strict';
import {BLUE_DWARF_ID,fleetPurchaseGroupSize,addFleetPurchase,removeFleetPurchase,validateFleetPurchaseGroups,fleetTotals,validateFleet,MAX_FLEET_SHIPS} from '../shared/fleet-setup.mjs';
import {mapUnitLayout} from '../shared/map-unit-layout.mjs';
const members=[{user_id:'p1'},{user_id:'p2'}],purchase={ownerId:'p1',catalogId:BLUE_DWARF_ID,side:0,mapPreset:'standard',mode:'free',fleetService:'interstellar-alliance'};
test('Blue Dwarf purchases add four independently deployable entries, preserve points and enforce per-owner groups',()=>{
 const fleet=addFleetPurchase([],purchase);assert.equal(fleet.length,4);assert.equal(fleetPurchaseGroupSize(BLUE_DWARF_ID),4);assert.equal(new Set(fleet.map(x=>x.q+','+x.r)).size,4);
 assert.ok(fleet.every(x=>x.catalogId===BLUE_DWARF_ID&&x.ownerId==='p1'&&x.fleetService==='interstellar-alliance'));
 assert.equal(fleetTotals(fleet,members)[0].points,1400);assert.equal(validateFleetPurchaseGroups(fleet,members),true);
 assert.throws(()=>validateFleetPurchaseGroups(fleet.slice(1),members),/groups of four/);
 assert.throws(()=>validateFleetPurchaseGroups(fleet.map((x,i)=>i?x:{...x,ownerId:'p2'}),members),/groups of four/);
 const twice=addFleetPurchase(fleet,purchase);assert.equal(twice.length,8);assert.deepEqual(removeFleetPurchase(twice,5),fleet);
 assert.throws(()=>addFleetPurchase(Array.from({length:MAX_FLEET_SHIPS-3},()=>fleet[0]),purchase),/limit/);
 const opponent=addFleetPurchase(fleet,{ownerId:'p2',catalogId:'centauri-vorchan-v3-2e-sf',side:1,mapPreset:'standard',mode:'free'});
 assert.equal(validateFleet(opponent,members,'standard','free').length,5);
});
test('four independent units occupy four tactical entries; destroyed units filtered by the battlefield projection leave three',()=>{
 const fleet=addFleetPurchase([],purchase).map((x,i)=>({...x,id:'blue-'+i,public_state:{libraryId:x.catalogId,condition:{shipDestroyed:i===0}}}));
 assert.equal(mapUnitLayout(fleet,40,40).length,4);
 assert.equal(mapUnitLayout(fleet.filter(x=>!x.public_state.condition.shipDestroyed),40,40).length,3);
});
