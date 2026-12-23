import test from 'node:test';
import assert from 'node:assert/strict';
import {minimumDefensiveEW,BLOCKADE_RUNNER_DEW as config} from '../shared/compulsory-defensive-ew.mjs';
test('Blockade Runner compulsory DEW reduces once per two critical sensor losses',()=>{
 for(let loss=0;loss<=10;loss++)assert.equal(minimumDefensiveEW(config,{available:8,sensorCriticalLoss:loss}),Math.max(0,4-Math.floor(loss/2)));
});
test('Temporary output restrictions cap but do not permanently reduce minimum',()=>{
 assert.equal(minimumDefensiveEW(config,{available:2}),2);
 assert.equal(minimumDefensiveEW(config,{available:0}),0);
 assert.equal(minimumDefensiveEW(config,{available:8}),4);
 assert.equal(minimumDefensiveEW(config,{available:8,ewProhibited:true}),0);
});
test('Unconfigured hulls remain unaffected and invalid inputs rejected',()=>{
 assert.equal(minimumDefensiveEW(null,{available:8}),0);
 assert.equal(minimumDefensiveEW({minimum:3,criticalLossPerReduction:1},{available:8,sensorCriticalLoss:1}),2);
 assert.throws(()=>minimumDefensiveEW(config,{available:8,sensorCriticalLoss:-1}),RangeError);
 assert.throws(()=>minimumDefensiveEW({minimum:4,criticalLossPerReduction:0},{available:8}),RangeError);
});
