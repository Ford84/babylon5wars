import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle} from '../shared/automated-battle.mjs';
import {registerTirrithStation,tirrithInstallations} from '../shared/tirrith-system.mjs';
import station from '../shared/ships/civilian/civilian-freedom-station-2258.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {resolveFixedGateRequests} from '../shared/fixed-jump-gate-rules.mjs';
import {entryOptions,enterJump,noteEntry} from '../shared/jump-operations.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';
import {jumpPointAllowsEntry} from '../shared/jump-direction.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}];
function rows(owner){
 const escortOwner=owner==='p1'?'p2':'p1';
 const ship={id:'escort',owner_id:escortOwner,label:'Escort',q:20,r:100,facing:1,speed:0,private_state:{trial:newVorchanTrialState('escort',escortOwner,20,100,1)}};
 return registerTirrithStation([ship],players,'tirrith_system',{ownerId:owner},station);
}
test('TFS7: station ownership and fixed gate survive battle initialisation',()=>{
 for(const owner of ['p1','p2']){
  const battle=createBattle(rows(owner),players,'tirrith_system',{operations:true});
  const row=battle.ships.find(s=>s.id==='tirrith-freedom-station');
  assert.equal(row.owner_id,owner);
  const gate=battle.jumpPoints.find(p=>p.fixedGate);
  assert.ok(gate);
  assert.deepEqual({q:gate.q,r:gate.r},tirrithInstallations()[1].hex);
  assert.equal(jumpPointAllowsEntry(gate,'normal-space',battle.turn),false);
  resolveFixedGateRequests(gate,battle.turn,[{ownerId:owner,distance:1,duration:1}],()=>20,()=>100);
  assert.equal(jumpPointAllowsEntry(gate,'normal-space',battle.turn),true);
  assert.equal(jumpPointAllowsEntry(gate,'hyperspace',battle.turn),false);
  const shuttle={id:'departure-shuttle',kind:'shuttle',owner_id:owner,status:'deployed',q:gate.q,r:gate.r};
  noteEntry(battle,shuttle,advanceHex(gate,(gate.facing+1)%6));
  assert.equal(entryOptions(battle,shuttle).length,0);
  noteEntry(battle,shuttle,advanceHex(gate,gate.facing));
  assert.equal(entryOptions(battle,shuttle)[0].id,gate.id);
  enterJump(battle,shuttle,gate.id);
  assert.equal(shuttle.escaped,true);
  assert.equal(shuttle.escapedTo,'hyperspace');
 }
});
test('TFS7: station is required and cannot be displaced',()=>{
 assert.throws(()=>createBattle([],players,'tirrith_system',{operations:true}));
 const deployed=rows('p1');deployed[1].q++;
 assert.throws(()=>createBattle(deployed,players,'tirrith_system',{operations:true}));
});
