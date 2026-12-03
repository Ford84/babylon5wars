import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {combatFlyerPurchase,combatFlyerCapacity,carrierFlyers,shuttleBoxes,shuttleInitiativeBonus,applyShuttleVolleys,shuttleDamageState,applyShuttleDamageState,flyerCombatPivotForShuttle} from '../shared/flyer-shuttle.mjs';
import {COMBAT_FLYER,FLYER_CANNON_ARCS} from '../shared/combat-flyers.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {fleetEntryPoints,validateFleet} from '../shared/fleet-setup.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {newShuttleMovement,moveShuttle,shuttleMovementOptions,shuttleView} from '../shared/vorchan-operations.mjs';
import {combatFlyerTargeting,validateCombatFlyerOrders,prepareCombatFlyerShipAttack,prepareCombatFlyerSmallCraftAttack} from '../shared/flyer-fire.mjs';
import {prepareFighterExchange,finishFighterExchange} from '../shared/fighter-combat.mjs';
import {prepareSmallCraftPulseStack,resolveSmallCraftPulseAssignments} from '../shared/small-craft-pulse.mjs';
const hull=JSON.parse(readFileSync(new URL('../ship-imports/white-star/ship.json',import.meta.url)));
const carrier={id:'ws',owner_id:'a',label:'White Star',q:4,r:4,facing:1,speed:0};
const craft=(owner='a',id='ws')=>{const x=carrierFlyers({...carrier,id,owner_id:owner},hull,1)[0];x.status='deployed';newShuttleMovement(x);return x;};
const enemy=()=>({id:'enemy',owner_id:'b',label:'Vorchan',q:5,r:4,facing:4,public_state:{libraryId:LIB.id}});
test('optional complements cost exactly 0, 70, or 140 additional points',()=>{
 assert.equal(combatFlyerCapacity(hull),2);assert.equal(combatFlyerPurchase(hull).totalCost,750);
 assert.equal(combatFlyerPurchase(hull,1).totalCost,820);assert.equal(combatFlyerPurchase(hull,2).totalCost,890);
 for(const n of [-1,1.5,3,'2'])assert.throws(()=>combatFlyerPurchase(hull,n));
 assert.equal(combatFlyerPurchase(getBuiltinShip(LIB.id),0).points,0);assert.throws(()=>combatFlyerPurchase(getBuiltinShip(LIB.id),1));
 assert.equal(fleetEntryPoints({catalogId:LIB.id}),LIB.combatPoints);assert.throws(()=>fleetEntryPoints({catalogId:LIB.id,combatFlyers:1}));
});
test('purchase does not activate staged hull; no phantom free flyers',()=>{
 assert.equal(getBuiltinShip(hull.id),null);assert.deepEqual(carrierFlyers(carrier,hull,0),[]);
 const x=carrierFlyers(carrier,hull,2);assert.equal(x.length,2);assert.notEqual(x[0].id,x[1].id);
 assert.ok(x.every(f=>f.kind==='shuttle'&&f.craftType===COMBAT_FLYER.id&&f.status==='aboard'&&f.stats.boxes===16));
 assert.deepEqual(JSON.parse(JSON.stringify(x)),x);assert.equal(shuttleInitiativeBonus(x[0]),10);
});
test('Flyer damage and armour resolve per pulse, and retain 16-box track',()=>{
 const f=craft();const r=applyShuttleVolleys(f,shuttleDamageState(f),{pulse:true,pulseVolleys:[10,6]});
 assert.equal(r.state.shuttleDamage,14);assert.equal(r.state.shipDestroyed,false);assert.deepEqual(r.trace.map(x=>x.marked),[9,5]);
 applyShuttleDamageState(f,r.state,2);assert.equal(f.lastDamagedTurn,2);
 const end=applyShuttleVolleys(f,r.state,{damage:3});assert.equal(end.state.shuttleDamage,16);assert.equal(end.state.shipDestroyed,true);
 assert.equal(shuttleView(f).public_state.libraryId,COMBAT_FLYER.id);assert.equal(shuttleBoxes(f),16);
});
test('ordinary shuttle damage remains compatible with ten-box track',()=>{
 const x={kind:'shuttle',damage:0,stats:{armour:0}};assert.equal(shuttleBoxes(x),10);
 assert.equal(applyShuttleVolleys(x,shuttleDamageState(x),{damage:14}).state.shuttleDamage,10);
});
test('Flyer uses ten thrust, legal ordinary shuttle turns and no snap/jink',()=>{
 const f=craft();assert.ok(shuttleMovementOptions(f).some(x=>x.action.type==='speed'&&x.action.change===10));
 assert.equal(moveShuttle(f,{type:'speed',change:10}).speed,10);assert.throws(()=>moveShuttle(f,{type:'speed',change:11}));
 assert.throws(()=>moveShuttle(f,{type:'turn',direction:1,steps:2}));assert.throws(()=>moveShuttle(f,{type:'jink',levels:1}));
 const pivot=flyerCombatPivotForShuttle(f,2,1);assert.equal(pivot.movement.spent,6);assert.throws(()=>flyerCombatPivotForShuttle(pivot,1,1));
});
test('reviewed original numbered arc wedges, port gun 1 and starboard gun 2',()=>{
 assert.equal(FLYER_CANNON_ARCS[1].start,300);assert.equal(FLYER_CANNON_ARCS[2].end,60);
 const f=craft(),e=enemy();
 e.q=5;e.r=3;assert.equal(combatFlyerTargeting(f,e,{gun:1,turn:1}).allowed,true);assert.equal(combatFlyerTargeting(f,e,{gun:2,turn:1}).allowed,false);
 e.q=4;e.r=5;assert.equal(combatFlyerTargeting(f,e,{gun:2,turn:1}).allowed,true);assert.equal(combatFlyerTargeting(f,e,{gun:1,turn:1}).allowed,false);
 e.q=5;e.r=4;assert.equal(combatFlyerTargeting(f,e,{gun:1,turn:1}).allowed,true);assert.equal(combatFlyerTargeting(f,e,{gun:2,turn:1}).allowed,true);
});
test('separate cannons can commit independent targets, cannot be used twice',()=>{
 const f=craft(),e=enemy(),o={attackerId:f.id,targetId:e.id,gun:1};
 const args={flyers:[f],targets:[e],playerId:'a',turn:1,orders:[o,{...o,gun:2}]};
 assert.equal(validateCombatFlyerOrders(args).length,2);
 assert.throws(()=>validateCombatFlyerOrders({...args,orders:[o,o]}));assert.throws(()=>validateCombatFlyerOrders({...args,playerId:'b'}));
 const a=prepareCombatFlyerShipAttack(f,e,o,1,n=>1);
 assert.equal(a.result.hits,1);assert.equal(a.shots[0].volleys[0].damage,5);assert.equal(a.flyer.weaponHistory[1],1);
 assert.throws(()=>prepareCombatFlyerShipAttack(a.flyer,e,o,1,n=>1));
});
test('individual Flyer exchange against a shuttle, no flight-level hit count',()=>{
 const a=craft('a','a'),b=craft('b','b');b.q=5;b.facing=4;
 const order={attackerId:a.id,targetId:b.id,gun:1};
 const r=prepareCombatFlyerSmallCraftAttack(a,b,order,1,n=>1);
 assert.equal(r.result.activeCount,1);assert.deepEqual(r.volleys,[[5]]);
 const ex=prepareFighterExchange([],[],()=>null,n=>1,1,{}, {shuttles:[a,b],flyerOrders:[order]});
 const result=finishFighterExchange(ex,n=>1);assert.equal(result.shuttles.find(x=>x.id===b.id).damage,4);
 assert.equal(result.shuttles.find(x=>x.id===a.id).weaponHistory[1],1);
});
test('pulse stack targets only selected small craft, lowest target number, defender assigns',()=>{
 const stack=prepareSmallCraftPulseStack([{id:'flyer',kind:'combat-flyer',hexKey:'4,4',targetNumber:8,owner_id:'b'},{id:'flight',kind:'fighter-flight',hexKey:'4,4',targetNumber:5,owner_id:'b'}]);
 assert.equal(stack.targetNumber,5);assert.equal(resolveSmallCraftPulseAssignments(stack,3,['flyer','flight','flyer'],'b').length,3);
 assert.throws(()=>resolveSmallCraftPulseAssignments(stack,1,['unselected'],'b'));assert.throws(()=>resolveSmallCraftPulseAssignments(stack,1,['flyer'],'a'));
});
