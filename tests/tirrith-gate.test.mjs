import test from 'node:test';
import assert from 'node:assert/strict';
import {tirrithGatePoint,tirrithInstallations} from '../shared/tirrith-system.mjs';
import {jumpPointAllowsEntry} from '../shared/jump-direction.mjs';
import {entryOptions,enterJump,noteEntry,settleJumpClosure,closePoint} from '../shared/jump-operations.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';
import {createBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
test('gate shares installation anchor and remains open without a generator',()=>{
 const p=tirrithGatePoint('tirrith_system');
 assert.deepEqual({q:p.q,r:p.r},tirrithInstallations()[1].hex);
 assert.equal(tirrithGatePoint('standard'),null);
 const s={turn:99,jumpPoints:[p],ships:[]};
 settleJumpClosure(s);assert.equal(p.status,'open');assert.equal(closePoint(s,p),false);
 assert.equal(jumpPointAllowsEntry(p,'normal-space',99),true);
 assert.equal(jumpPointAllowsEntry({...p,disrupted:true},'normal-space',99),false);
});
test('fixed gate accepts deployed shuttle without a jump engine from marked side',()=>{
 const owners=[{user_id:'p1'},{user_id:'p2'}];
 const rows=owners.map((o,i)=>({id:'s'+i,owner_id:o.user_id,label:'Ship',q:5+i,r:5,facing:1,speed:0,private_state:{trial:newVorchanTrialState('s'+i,o.user_id,5+i,5,1)}}));
 const s=createBattle(rows,owners,'standard',{operations:true});
 const p=tirrithGatePoint('tirrith_system');s.jumpPoints=[p];
 const u={id:'shuttle-test',kind:'shuttle',owner_id:'p1',status:'deployed',q:p.q,r:p.r};
 noteEntry(s,u,advanceHex(p,(p.facing+1)%6));assert.equal(entryOptions(s,u).length,0);
 noteEntry(s,u,advanceHex(p,p.facing));assert.equal(entryOptions(s,u)[0].id,p.id);
 enterJump(s,u,p.id);assert.equal(u.escaped,true);assert.equal(u.escapedTo,'hyperspace');
});
