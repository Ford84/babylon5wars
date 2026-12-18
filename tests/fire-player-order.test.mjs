import test from 'node:test';
import assert from 'node:assert/strict';
import {drawFirePlayerOrder,fireSequenceComparator} from '../shared/fire-player-order.mjs';
import {ballisticAttackCalculation} from '../shared/roll-presentation.mjs';
import {orderUnitLabel} from '../src/order-unit.mjs';

const ships=[{id:'a',owner_id:'one'},{id:'b',owner_id:'two'},{id:'c',owner_id:'one'},{id:'d',owner_id:'three'}];
const shots=[{id:'a1',shipId:'a',order:2},{id:'b1',shipId:'b',order:1},{id:'c1',shipId:'c',order:1,mode:'Special'},{id:'d1',shipId:'d',order:1},{id:'a2',shipId:'a',order:1}];
test('draws once per distinct player and groups all their ships',()=>{
 const sides=[];
 const order=drawFirePlayerOrder(shots,ships,n=>(sides.push(n),1));
 assert.deepEqual(sides,[3,2]);
 assert.deepEqual(order,['two','three','one']);
 assert.deepEqual([...shots].sort(fireSequenceComparator(order,ships)).map(s=>s.id),['b1','d1','a2','a1','c1']);
});
test('single player requires no draw and invalid draws are rejected',()=>{
 assert.deepEqual(drawFirePlayerOrder(shots.filter(s=>s.shipId==='a'),ships,()=>{throw Error('unexpected draw');}),['one']);
 assert.throws(()=>drawFirePlayerOrder(shots,ships,()=>0),RangeError);
});
test('ballistic breakdown retains signed modifiers',()=>{
 assert.deepEqual(ballisticAttackCalculation({baseDefence:9,defensiveEW:-2,accuracy:0}),['Base Defence +9','Defensive EW −2','Accuracy +0']);
 assert.deepEqual(ballisticAttackCalculation(null),[]);
});
test('movement labels fall back to the hull designation',()=>{
 assert.equal(orderUnitLabel({label:'Unit Name',public_state:{libraryId:'civilian-transport'}},()=>({name:'Civilian Transport'})),'Civilian Transport');
 assert.equal(orderUnitLabel({label:'Kiron'}),'Kiron');
});
