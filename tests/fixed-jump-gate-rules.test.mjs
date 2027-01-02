import test from 'node:test';
import assert from 'node:assert/strict';
import {fixedGateLimits,fixedGateOperational,fixedGateActivationAllowed,fixedGateClose} from '../shared/fixed-jump-gate-rules.mjs';
test('reactor damage changes delay and duration at independent thresholds',()=>{
 assert.deepEqual(fixedGateLimits(),{delay:20,duration:4,destroyed:false,engineDestroyed:false});
 assert.equal(fixedGateLimits({reactorBoxesLost:2,reactorDamage:14}).delay,20);
 assert.equal(fixedGateLimits({reactorBoxesLost:3,reactorDamage:15}).delay,21);
 assert.equal(fixedGateLimits({reactorDamage:15}).duration,3);
 assert.equal(fixedGateLimits({reactorDamage:60}).duration,0);
});
test('destroyed or disrupted gates cannot operate; recharge and range enforced',()=>{
 for(const p of [{condition:{reactorDestroyed:true}},{condition:{engineDestroyed:true}},{disrupted:true}])assert.equal(fixedGateOperational(p),false);
 const p={status:'open',condition:{reactorBoxesLost:6}};
 fixedGateClose(p,5,'Order complete');assert.equal(p.readyTurn,27);
 assert.equal(fixedGateActivationAllowed(p,26,10),false);
 assert.equal(fixedGateActivationAllowed(p,27,11),false);
 assert.equal(fixedGateActivationAllowed(p,27,10),true);
});
