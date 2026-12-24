import test from 'node:test';
import assert from 'node:assert/strict';
import {neutralGateChoice} from '../shared/fixed-gate-targets.mjs';
test('neutral gate selects only a legal option and journals the decision',()=>{
 const s={turn:1,phase:'fire_resolution',jumpPoints:[{id:'gate',fixedGate:true}],journal:[]};
 const p={targetId:'gate',choiceType:'system',choices:['a','b']};
 assert.deepEqual(neutralGateChoice(s,p,n=>{assert.equal(n,2);return 2;}),{value:'b'});
 assert.equal(s.journal[0].value,'b');
 assert.equal(neutralGateChoice(s,{...p,targetId:'ship'},()=>{throw Error('Unexpected roll');}),null);
 assert.throws(()=>neutralGateChoice(s,p,()=>3),/Invalid/);
 assert.throws(()=>neutralGateChoice(s,{...p,choices:[]},()=>1),/No legal/);
 assert.deepEqual(neutralGateChoice(s,{...p,choices:['a']},()=>{throw Error('Unexpected roll');}),{value:'a'});
});
