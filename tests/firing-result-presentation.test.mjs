import test from 'node:test';
import assert from 'node:assert/strict';
import {firingAttackPresentation,ballisticVolleyPresentation} from '../shared/firing-result-presentation.mjs';

test('ballistic and fighter attacks expose the common roll, target, outcome and calculation fields',()=>{
 const b=firingAttackPresentation('ballistic',{roll:8,targetNumber:12,hits:2,breakdown:{range:3}});
 assert.deepEqual([b.roll,b.target,b.outcome,b.steps],[8,12,'2 Hits',['Range +3']]);
 const f=firingAttackPresentation('fighter',{result:{roll:7,chanceToHit:10,hits:2,activeCount:4},presentation:{lines:['Defence (10)']}});
 assert.deepEqual([f.roll,f.target,f.outcome,f.steps],[7,10,'2 Of 4 Fighters Hit',['Defence (10)']]);
 const s=firingAttackPresentation('ship',{roll:15,targetNumber:10,hit:false});
 assert.deepEqual([s.roll,s.target,s.outcome],[15,10,'Miss']);
});
test('automatic results and ballistic damage retain recorded outcomes',()=>{
 const b=firingAttackPresentation('ballistic',{roll:null,hits:0,automaticallyIntercepted:true});
 assert.equal(b.automatic,'Automatic Result');
 assert.equal(b.outcome,'Automatically Intercepted');
 assert.deepEqual(ballisticVolleyPresentation({count:2,sides:10,bonus:2},{values:[5,7],effectiveDice:[4,6],damage:12}),{formula:'2d10 + 2',arithmetic:'4 + 6 + 2 = 12',penalty:'Rolled: 5, 7 · Adjusted Dice: 4, 6'});
 assert.equal(ballisticVolleyPresentation(null,{values:[]}),null);
});
