import test from 'node:test';
import assert from 'node:assert/strict';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {calculateReactorBudget,passivePowerChoices,generalSystemPower} from '../shared/advanced-ship-state.mjs';
import {crewFor} from '../shared/crew-rules.mjs';
// Synthetic conventional hull fixture, not the final System Monitor SCS.
const hull={...LIB,extraPower:-4,weaponMounts:[],weapons:[],scs:{...LIB.scs,systems:[{id:'reactor',kind:'reactor'},{id:'cannon',kind:'weapon',powerRequired:7},...Array.from({length:4},(_,i)=>({id:'beam'+i,kind:'weapon',powerRequired:1}))]}};
const budget=opts=>calculateReactorBudget({hull,...opts});
test('printed deficit requires four power before purchases',()=>{
 assert.equal(crewFor(hull).extraPower,0);
 assert.throws(()=>budget({}),/shortage/);
 assert.equal(budget({deactivated:['beam0','beam1','beam2','beam3']}).availablePower,0);
 assert.equal(budget({deactivated:['cannon']}).availablePower,3);
 assert.equal(budget({deactivated:['cannon'],reactorLoss:2}).availablePower,1);
 assert.throws(()=>budget({deactivated:['cannon'],ewPower:4}),/Insufficient/);
});
test('destroyed systems cannot release power; shutdown remains legal',()=>{
 assert.throws(()=>budget({deactivated:['cannon'],destroyedSystems:['cannon']}),/Destroyed/);
 assert.equal(budget({shutdown:true}).reactorShutdown,true);
 assert.equal(budget({shutdown:true}).availablePower,0);
});
test('passive AI covers deficit using live systems or shuts down',()=>{
 for(const dead of [[],['cannon'],['cannon','beam0']]){
  const choices=passivePowerChoices(hull,{},1,dead,0);
  assert.ok(choices.deactivated.every(id=>!dead.includes(id)));
  const result=budget({...choices,destroyedSystems:dead});
  assert.equal(result.reactorShutdown,dead.length===2);
 }
});
