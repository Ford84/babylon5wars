import test from 'node:test';
import assert from 'node:assert/strict';
import {initialWarpDrive,reconcileWarpTracks,declareWarp,resolveWarpDeparture,disableWarpEngine} from '../shared/warp-drive.mjs';
import {applyPermanentPowerLoss} from '../shared/permanent-power-loss.mjs';
import {impulseConfig,impulseEmergency} from '../shared/impulse-drive.mjs';

const engines=[{id:'a',boxes:8},{id:'b',boxes:8},{id:'c',boxes:8}];
test('physical nacelle destruction is recorded once across repeated projections',()=>{
 const initial=initialWarpDrive({delay:3,readyTurn:1,engines});
 const tracks={a:{marked:8},b:{marked:0},c:{marked:0}};
 const damaged=reconcileWarpTracks(initial,tracks,2);
 assert.equal(damaged.readyTurn,4);
 assert.equal(initial.readyTurn,1);
 assert.equal(reconcileWarpTracks(damaged,tracks,2).readyTurn,4);
 assert.throws(()=>reconcileWarpTracks(initial,{a:tracks.a},2),RangeError);
});
test('destruction during departure remains a breach even after a track repair',()=>{
 let w=declareWarp(initialWarpDrive({delay:3,readyTurn:1,engines}),{turn:3,phase:'turn-start',authorized:true});
 w=reconcileWarpTracks(w,{a:{marked:8},b:{marked:0},c:{marked:0}},3);
 w=reconcileWarpTracks(w,{a:{marked:0},b:{marked:0},c:{marked:0}},3);
 const result=resolveWarpDeparture(w,{turn:3,rolls:{a:100,b:100,c:100}});
 assert.equal(result.departed,false);
 assert.deepEqual(result.reactorCritical,{powerLoss:10,containment:true});
});
test('disabled nacelles remain excluded after physical track repair',()=>{
 let w=disableWarpEngine(initialWarpDrive({delay:3,readyTurn:1,engines}),{id:'a',turn:1});
 w=reconcileWarpTracks(w,{a:{marked:0},b:{marked:0},c:{marked:0}},2);
 w=declareWarp(w,{turn:3,phase:'turn-start',authorized:true});
 assert.equal(resolveWarpDeparture(w,{turn:3,rolls:{b:100,c:100}}).departed,true);
});
test('impulse emergency requires every verified thruster and remains latched',()=>{
 const hull={graviticDrive:true,impulseDrive:{verified:true,thrusterIds:['a','b']},scs:{systems:engines.slice(0,2).map(e=>({...e,kind:'thruster',verified:true}))}};
 const trial={condition:{effects:{},damage:{tracks:{a:{marked:8},b:{marked:7}}}}};
 assert.equal(impulseEmergency(hull,trial),false);
 trial.condition.damage.tracks.b.marked=8;
 assert.equal(impulseEmergency(hull,trial),true);
 trial.condition.effects.impulseEmergency=true;
 trial.condition.damage.tracks.b.marked=0;
 assert.equal(impulseEmergency(hull,trial),true);
 assert.throws(()=>impulseConfig({...hull,graviticDrive:false}),RangeError);
});
test('permanent power loss accumulates without exceeding verified capacity',()=>{
 const trial={condition:{damage:{}}};
 const first=applyPermanentPowerLoss(trial,{amount:4,capacity:10});
 const second=applyPermanentPowerLoss(first,{amount:9,capacity:10});
 assert.equal(second.condition.damage.permanentPowerLoss,10);
 assert.equal(first.condition.damage.permanentPowerLoss,4);
 assert.equal(trial.condition.damage.permanentPowerLoss,undefined);
});

test('late destruction and voluntary shutdown extend the remaining delay',async()=>{
 const {shutdownWarpEngine}=await import('../shared/warp-drive.mjs');
 const initial=initialWarpDrive({delay:3,readyTurn:1,engines});
 const damaged=reconcileWarpTracks(initial,{a:{marked:8},b:{marked:0},c:{marked:0}},20);
 assert.equal(damaged.readyTurn,22);
 assert.throws(()=>declareWarp(damaged,{turn:21,phase:'turn-start',authorized:true}),RangeError);
 const shutdown=shutdownWarpEngine(initial,{id:'a',turn:20});
 assert.equal(shutdown.readyTurn,21);
 assert.throws(()=>declareWarp(shutdown,{turn:20,phase:'turn-start',authorized:true}),RangeError);
 assert.equal(declareWarp(shutdown,{turn:21,phase:'turn-start',authorized:true}).declaredTurn,21);
});

test('battle projection records nacelle destruction before the departure segment',async()=>{
 const {setHullScopeResolver,hullProfile}=await import('../shared/hull-registry.mjs');
 const {VORCHAN_LIBRARY_RECORD:base}=await import('../shared/vorchan-trial-library.mjs');
 const {newCondition,projectTrial}=await import('../shared/ship-condition.mjs');
 const id='custom-test:warp-projection',h=structuredClone(hullProfile(base.id));
 h.id=id;h.confederationRules={verified:true};
 h.scs.systems.push(...engines.map(e=>({...e,kind:'warp-engine',section:'aft',verified:true,armour:0,powerRequired:0})));
 h.warpDrive={verified:true,delay:3,engineIds:engines.map(e=>e.id)};
 setHullScopeResolver(()=>new Map([[id,h]]));
 try{
  let t=projectTrial({libraryId:id,condition:newCondition(id)},1);
  t.condition.damage.tracks.a.marked=8;
  t=projectTrial(t,20);
  assert.equal(t.condition.damage.warpDrive.readyTurn,22);
  t.condition.damage.tracks.a.marked=0;
  t=projectTrial(t,20);
  assert.equal(t.condition.damage.warpDrive.readyTurn,22);
 }finally{setHullScopeResolver(()=>null);}
});

test('power projection follows the verified reactor system ID',async()=>{
 const {setHullScopeResolver,hullProfile}=await import('../shared/hull-registry.mjs');
 const {VORCHAN_LIBRARY_RECORD:base}=await import('../shared/vorchan-trial-library.mjs');
 const {newCondition,effectiveCondition}=await import('../shared/ship-condition.mjs');
 const {calculateReactorBudget}=await import('../shared/advanced-ship-state.mjs');
 const id='custom-test:reactor-id',h=structuredClone(hullProfile(base.id));
 h.id=id;h.confederationRules={verified:true};
 h.scs.systems.find(s=>s.kind==='reactor').id='reactor_main';
 setHullScopeResolver(()=>new Map([[id,h]]));
 try{
  const t={libraryId:id,condition:newCondition(id)};
  t.condition.damage.tracks.reactor_main.marked=h.scs.systems.find(s=>s.id==='reactor_main').boxes;
  const result=effectiveCondition(t,1);
  assert.equal(result.powerOff,true);
  assert.equal(result.shipDestroyed,true);
  assert.equal(calculateReactorBudget({hull:h,destroyedSystems:['reactor_main']}).reactorShutdown,true);
 }finally{setHullScopeResolver(()=>null);}
});
