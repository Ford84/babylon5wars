import test from 'node:test';
import assert from 'node:assert/strict';
import * as w from '../shared/warp-drive.mjs';
const make=(count=3)=>w.initialWarpDrive({delay:4,readyTurn:4,engines:Array.from({length:count},(_,i)=>({id:'e'+i,boxes:20}))});
test('destroyed extra nacelles delay departure without resetting progress',()=>{
 const a=make(),b=w.updateWarpEngines(a,{turn:2,marked:{e0:20}});
 assert.equal(b.readyTurn,6);assert.equal(a.readyTurn,4);
 assert.equal(w.updateWarpEngines(b,{turn:3,marked:{e0:20}}).readyTurn,6);
 assert.equal(w.updateWarpEngines(make(2),{turn:2,marked:{e0:20}}).readyTurn,4);
});
test('shutdown is limited and removes a nacelle from departure checks',()=>{
 let a=w.shutdownWarpEngine(make(),{turn:1,id:'e0'});
 assert.equal(a.readyTurn,5);
 assert.throws(()=>w.shutdownWarpEngine(a,{turn:1,id:'e1'}));
 a=w.declareWarp(a,{turn:5,phase:'turn-start',authorized:true,hyperspace:true});
 const r=w.resolveWarpDeparture(a,{turn:5,rolls:{e1:100,e2:100}});
 assert.equal(r.departed,true);assert.equal(r.checks.length,2);
 assert.throws(()=>w.declareWarp(r.state,{turn:6,phase:'turn-start',authorized:true}));
});
test('failure resets delay and breach blocks future departure',()=>{
 const damaged=w.updateWarpEngines(make(2),{turn:2,marked:{e0:20}});
 const a=w.declareWarp(damaged,{turn:4,phase:'turn-start',authorized:true});
 const r=w.resolveWarpDeparture(a,{turn:4,rolls:{e0:15,e1:100}});
 assert.equal(r.departed,false);assert.equal(r.state.readyTurn,8);
 assert.deepEqual(r.reactorCritical,{powerLoss:10,containment:true});
 assert.throws(()=>w.declareWarp(r.state,{turn:8,phase:'turn-start',authorized:true}));
});
test('departure-turn destruction breaches even if engine rolls succeed',()=>{
 let a=w.declareWarp(make(),{turn:4,phase:'turn-start',authorized:true});
 a=w.updateWarpEngines(a,{turn:4,marked:{e0:20}});
 assert.equal(w.resolveWarpDeparture(a,{turn:4,rolls:{e0:100,e1:100,e2:100}}).state.breached,true);
 assert.throws(()=>w.resolveWarpDeparture(a,{turn:4,rolls:{e1:100}}));
});
