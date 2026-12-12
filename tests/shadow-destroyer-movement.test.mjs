import test from 'node:test';
import assert from 'node:assert/strict';
import {speedThrustCost,accelerationOrder} from '../shared/movement-rules.mjs';
import {newStagedMovement,stagedMove} from '../shared/staged-movement.mjs';
import {bioManoeuvreAllocations} from '../shared/bio-movement-options.mjs';
import {assignBioDirections,bioDirectionGroups} from '../shared/shadow-stage1.mjs';
test('Destroyer 3/2 costs follow initial signed motion, including reversal',()=>{
 for(const [speed,change,expected] of [[5,2,6],[5,-2,4],[5,-8,16],[-5,-2,6],[-5,2,4],[-5,8,16],[0,-2,4],[0,2,6],[0,0,0]]){
  assert.equal(speedThrustCost({speed,change,accelCost:3,decelCost:2}),expected);
  const state=newStagedMovement({q:5,r:5,facing:0,speed});
  const next=stagedMove(state,{type:'speed',change},{availableThrust:24,accelCost:3,decelCost:2});
  assert.equal(next.thrustSpent,expected);assert.equal(next.speed,speed+change);
  assert.equal(accelerationOrder({speed,change,accelCost:3,decelCost:2,freeThrust:24}).thrustCost,expected);
  assert.equal(speedThrustCost({speed,change,accelCost:3}),Math.abs(change)*3);
 }
 assert.throws(()=>stagedMove(newStagedMovement({q:5,r:5,facing:0,speed:5}),{type:'speed',change:2},{availableThrust:5,accelCost:3,decelCost:2}),/Insufficient/);
 assert.throws(()=>speedThrustCost({speed:1,change:-1,accelCost:3,decelCost:0}),/Invalid/);
});
test('Bio-Drive previews use each physical drive in only one direction and retain prior commitments',()=>{
 const ratings={a:3,b:3,c:3,d:3},prior={a:'aft',b:'forward'},ledger={a:{used:2},b:{used:1}};
 const opts=[...bioManoeuvreAllocations({cost:4,groups:['aft','port'],ratings,prior,ledger})];
 assert.ok(opts.length>0);assert.ok(opts[0].allocation.a<=1||!opts[0].allocation.a);
 for(const {allocation,directions} of opts){
  const assigned=assignBioDirections({ratings,prior,requested:directions,allocation});
  assert.equal(assigned.a,'aft');assert.equal(assigned.b,'forward');assert.equal(allocation.b??0,0);
  const groups=bioDirectionGroups(assigned);
  for(const d of ['aft','port'])assert.equal(groups[d].reduce((n,id)=>n+(allocation[id]??0),0),2);
  assert.equal(Object.values(allocation).reduce((a,b)=>a+b,0),4);
 }
 assert.deepEqual([...bioManoeuvreAllocations({cost:2,groups:['aft','port'],ratings:{a:3},prior:{},ledger:{}})],[]);
 const roll=[...bioManoeuvreAllocations({cost:1,groups:['any'],ratings:{a:3},prior:{},ledger:{}})];
 assert.equal(new Set(roll.map(x=>x.directions.a)).size,4);
});
