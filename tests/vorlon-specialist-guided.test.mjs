import test from 'node:test';
import assert from 'node:assert/strict';
import {requiredActors} from '../shared/automated-battle.mjs';
import {fixture,planned,step,startReceipt,observe,verify} from './fixtures/vorlon-specialist-guided.mjs';
test('guided specialist carrier, scout, individual attacks, petals and recovery across persisted turns',()=>{
 let s=fixture(),n=0;const r=startReceipt();
 while(s.status==='active'&&s.turn<=3&&n++<1800){const actor=requiredActors(s)[0];assert.ok(actor,s.phase);const a=planned(s,actor),next=step(s,actor,a);observe(r,s,actor,a,next);s=next;}
 console.log('VORLON_SPECIALIST_GUIDED '+JSON.stringify({turn:s.turn,steps:n,...r}));verify(s,r);
});
