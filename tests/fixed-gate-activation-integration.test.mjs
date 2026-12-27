import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {tirrithGatePoint} from '../shared/tirrith-system.mjs';
import {handleOperations} from '../shared/battle-command-operations.mjs';
import {settleFixedGateTurn} from '../shared/fixed-jump-gate-rules.mjs';
function fixture(){
 const owners=[{user_id:'p1'},{user_id:'p2'}];
 const rows=owners.map((o,i)=>({id:'s'+i,owner_id:o.user_id,label:'Ship',q:5+i,r:5,facing:1,speed:0,private_state:{trial:newVorchanTrialState('s'+i,o.user_id,5+i,5,1)}}));
 const s=createBattle(rows,owners,'standard',{operations:true});
 const gate=tirrithGatePoint('tirrith_system');s.jumpPoints=[gate];s.phase='jump_formation';s.locks={};
 let started=0;
 function submit(i,duration,die=()=>20){
  const ship=s.ships[i],playerId=ship.owner_id;
  return handleOperations(s,playerId,{type:'jump',open:false,...(duration==null?{}:{fixedGateRequest:{pointId:gate.id,duration}})},die,{ship,t:ship.private_state.trial,lock:()=>{s.locks[playerId]=true;}},{checkVictory:()=>false,startMovement:()=>{started++;}});
 }
 return {s,gate,submit,started:()=>started};
}
test('formation waits for both players and nearest request wins',()=>{
 const {s,gate,submit,started}=fixture();
 Object.assign(s.ships[0],{q:gate.q-8,r:gate.r});Object.assign(s.ships[1],{q:gate.q-3,r:gate.r});
 submit(0,4);assert.equal(gate.status,'closed');assert.equal(started(),0);
 submit(1,2);assert.equal(gate.requestedBy,'p2');assert.equal(gate.status,'open');assert.equal(started(),1);assert.equal(s.fixedGateRequests.length,0);
 assert.equal(gate.closeAfterTurn,s.turn+1);assert.equal(settleFixedGateTurn(gate,s.turn),false);assert.equal(settleFixedGateTurn(gate,s.turn+1),true);assert.equal(gate.readyTurn,s.turn+21);
});
test('invalid range and duration rejected before locking',()=>{
 const {s,gate,submit}=fixture();
 Object.assign(s.ships[0],{q:gate.q-11,r:gate.r});
 assert.throws(()=>submit(0,1),/activation is unavailable/);
 Object.assign(s.ships[0],{q:gate.q-10,r:gate.r});
 assert.throws(()=>submit(0,5),/activation is unavailable/);
 assert.equal(s.locks.p1,undefined);assert.equal(gate.status,'closed');
});
test('equal distance requests use dice rather than submission order',()=>{
 const {s,gate,submit}=fixture();
 Object.assign(s.ships[0],{q:gate.q-5,r:gate.r});Object.assign(s.ships[1],{q:gate.q+5,r:gate.r});
 submit(0,1);const rolls=[4,17];submit(1,3,()=>rolls.shift());
 assert.equal(gate.requestedBy,'p2');assert.equal(gate.closeAfterTurn,s.turn+2);
});
