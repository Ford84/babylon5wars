import test from 'node:test';
import assert from 'node:assert/strict';
import {tirrithGatePoint} from '../shared/tirrith-system.mjs';
import {fixedGateLimits,fixedGateActivationAllowed,resolveFixedGateRequests,fixedGateClose} from '../shared/fixed-jump-gate-rules.mjs';
import {commitFixedGateDamage,finishFixedGateTurn} from '../shared/fixed-gate-targets.mjs';
const gate=()=>tirrithGatePoint('tirrith_system');
const request={ownerId:'p1',shipId:'a',distance:5,duration:1};
test('all reactor damage thresholds and destruction match fixed gate rules',()=>{
 const p=gate();
 for(let n=0;n<=50;n++){
  p.condition.damage.tracks.reactor.marked=n;
  assert.deepEqual(fixedGateLimits(p.condition),{delay:20+Math.floor(n/3),duration:4-Math.floor(n/15),destroyed:n===50,engineDestroyed:false});
 }
});
test('reactor damage shortens active vortex and extends recharge without ordinary critical rolls',()=>{
 const p=gate(),s={turn:1,jumpPoints:[p],journal:[]};
 resolveFixedGateRequests(p,1,[{...request,duration:4}],()=>1);
 const d=structuredClone(p.condition.damage);d.tracks.reactor.marked=30;
 commitFixedGateDamage(s,{[p.id]:d});
 s.turn=2;finishFixedGateTurn(s,()=>{throw Error('Gate must not roll ordinary criticals');});
 assert.equal(p.status,'closed');assert.equal(p.readyTurn,32);
 assert.equal(p.condition.effects.reactorLoss,0);
 assert.equal(fixedGateActivationAllowed(p,31,5),false);
 assert.equal(fixedGateActivationAllowed(p,32,5),true);
});
test('damaged jump engine uses percentage detonation risk on activation',()=>{
 for(const [roll,explodes] of [[30,true],[31,false]]){
  const p=gate();p.condition.damage.tracks['jump-engine'].marked=3;
  const result=resolveFixedGateRequests(p,1,[request],()=>1,n=>{assert.equal(n,100);return roll;});
  assert.equal(p.lastJumpCheck.risk,30);assert.equal(p.lastJumpCheck.exploded,explodes);
  assert.equal(!!result,!explodes);assert.equal(!!p.destroyed,explodes);
  assert.equal(p.status,explodes?'closed':'open');
 }
});
test('destroyed engine prevents activation and closes existing vortex',()=>{
 const p=gate(),s={turn:1,jumpPoints:[p],journal:[]};
 resolveFixedGateRequests(p,1,[request],()=>1);
 const d=structuredClone(p.condition.damage);d.tracks['jump-engine'].marked=10;
 commitFixedGateDamage(s,{[p.id]:d});
 assert.equal(p.status,'closed');assert.equal(fixedGateActivationAllowed(p,100,5),false);
});
