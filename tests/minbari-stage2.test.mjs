import test from 'node:test';
import assert from 'node:assert/strict';
import {NIAL_SOURCE} from '../shared/nial-fighter-source.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {carrierFlyers,combatFlyerPurchase} from '../shared/flyer-shuttle.mjs';
import {newSentriFlight,fighterFlightStatus} from '../shared/centauri-combat-data.mjs';
import {beginElectroPulseQueue,electroPulsePrompt,advanceElectroPulseQueue,finishElectroPulseQueue} from '../shared/electro-pulse-resolution.mjs';
const flight=()=>({...newSentriFlight(),id:'flight',owner_id:'defender',kind:'fighter-flight',status:'deployed'});
const shot=(id='ep',targetId='flight',damageReducedCriticals=0)=>({attackId:id,actorId:'attacker',targetId,targetNumber:12,damageReducedCriticals});
test('Nial source is staged until original graphical FCS can be reviewed',()=>{
 assert.equal(NIAL_SOURCE.combatPoints,106);assert.equal(NIAL_SOURCE.fullFlightCombatPoints,636);
 assert.equal(NIAL_SOURCE.freeThrust,14);assert.equal(NIAL_SOURCE.weapon.guns,3);
 assert.equal(NIAL_SOURCE.weapon.linked,true);assert.equal(NIAL_SOURCE.weapon.damage,'1d6+4');
 assert.equal(NIAL_SOURCE.structureBoxes,null);assert.equal(NIAL_SOURCE.selectable,false);
 assert.ok(!FIGHTER_CATALOG.some(x=>x.id===NIAL_SOURCE.id));
});
test('reviewed four-Flyer carrier can purchase and construct distinct craft',()=>{
 const hull={combatPoints:1825,combatFlyers:{capacity:4,combatPointsEach:70},hangar:{flyers:4}};
 const ship={id:'sharlin-test',owner_id:'a',label:'Sharlin',q:0,r:0,facing:0,speed:0};
 assert.equal(combatFlyerPurchase(hull,4).points,280);
 const craft=carrierFlyers(ship,hull,4);assert.equal(craft.length,4);assert.equal(new Set(craft.map(x=>x.id)).size,4);assert.ok(craft.every(x=>x.status==='aboard'&&x.kind==='shuttle'));
 assert.throws(()=>carrierFlyers(ship,hull,5));assert.throws(()=>combatFlyerPurchase({...hull,hangar:{flyers:2}},4));
});
test('EP gun attacker selects surviving individual after ordinary damage, not defender',()=>{
 const f=flight();f.fighters[0].destroyed=true;f.fighters[0].damage=10;
 let q=beginElectroPulseQueue(3,[shot()]);
 assert.deepEqual(electroPulsePrompt(q,[f]).slots,[2,3,4,5,6]);
 assert.throws(()=>advanceElectroPulseQueue(q,{playerId:'defender',attackId:'ep',slot:2},[f]));
 assert.throws(()=>advanceElectroPulseQueue(q,{playerId:'attacker',attackId:'ep',slot:1},[f]));
 q=advanceElectroPulseQueue(q,{playerId:'attacker',attackId:'ep',slot:2},[f]);
 q=advanceElectroPulseQueue(q,{playerId:'attacker',attackId:'ep',roll:12},[f]);
 assert.equal(fighterFlightStatus(f).activeCount,5);
 assert.throws(()=>finishElectroPulseQueue(q,2,[f]));
 const r=finishElectroPulseQueue(q,3,[f]);assert.equal(r.flights[0].fighters[1].damage,0);assert.equal(fighterFlightStatus(r.flights[0]).activeCount,4);
 assert.equal(finishElectroPulseQueue(r.queue,3,r.flights).events.length,0);
});
test('EP critical failure and multiple shots reserve separate successful slots',()=>{
 const f=flight();let q=beginElectroPulseQueue(2,[shot('a','flight',1),shot('b'),shot('c')]);
 const choose=(a,slot)=>{q=advanceElectroPulseQueue(q,{playerId:'attacker',attackId:a,slot},[f]);};
 const roll=(a,criticalRoll)=>{q=advanceElectroPulseQueue(q,{playerId:'attacker',attackId:a,roll:1,...(criticalRoll===undefined?{}:{criticalRoll})},[f]);};
 choose('a',1);roll('a',2);assert.equal(q.effects.length,0);
 choose('b',1);roll('b');assert.ok(!electroPulsePrompt(q,[f]).slots.includes(1));
 choose('c',2);roll('c');assert.equal(finishElectroPulseQueue(q,2,[f]).events.length,2);
});
test('EP against shuttle disables at turn end without hull damage; destruction takes precedence',()=>{
 const craft={id:'s',kind:'shuttle',owner_id:'defender',status:'deployed',damage:2};
 let q=beginElectroPulseQueue(2,[shot('a','s')]);
 q=advanceElectroPulseQueue(q,{playerId:'attacker',attackId:'a',roll:1},[],[craft]);
 assert.equal(craft.status,'deployed');const r=finishElectroPulseQueue(q,2,[],[craft]);assert.equal(r.shuttles[0].status,'dropped-out');assert.equal(r.shuttles[0].damage,2);
 assert.equal(finishElectroPulseQueue(q,2,[],[{...craft,status:'destroyed'}]).events.length,0);
});
