import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';

function fresh(operations=true){
 const rows=[['a','p1'],['b','p2']].map(([id,owner],i)=>({id,owner_id:owner,label:id.toUpperCase(),q:3+i*3,r:10,facing:0,private_state:{trial:newVorchanTrialState(id,owner,3+i*3,10,0)}}));
 return createBattle(rows,[{user_id:'p1'},{user_id:'p2'}],'standard',{operations,combatFlow:'automatic'});
}
const act=(s,p,c)=>executeBattle(s,p,c,()=>5);
for(const operations of [false,true])test('surrender requires the receiving player after power allocation (operations '+operations+')',()=>{
 let s=fresh(operations);
 s=act(s,'p1',{type:'surrender-offer',shipId:'a',recipientId:'p2'});
 assert.ok(!s.ships[0].withdrawn);
 assert.equal(battleView(s,'p2').surrenderPrompt,null);
 assert.throws(()=>act(s,'p1',{type:'surrender-accept',shipId:'a'}));
 s=act(s,'p2',{type:'power',shipId:'b'});
 assert.equal(s.phase,'power');assert.deepEqual(requiredActors(s),['p2']);
 assert.equal(battleView(s,'p2').surrenderPrompt.shipId,'a');
 assert.ok(!s.ships[0].withdrawn);
 assert.throws(()=>act(s,'p2',{type:'surrender-accept',shipId:'b'}));
 s=act(s,'p2',{type:'surrender-accept',shipId:'a'});
 assert.equal(s.ships[0].withdrawn,true);
 assert.equal(s.ships[0].public_state.surrender.to,'p2');
 assert.equal(s.journal.some(e=>e.type==='ship_surrendered'&&e.prisonerOf==='p2'),true);
 assert.equal(s.status,'finished');assert.equal(s.winner,'p2');
});
test('offers reject other ships, invalid recipients and already committed power',()=>{
 let s=fresh();
 assert.throws(()=>act(s,'p1',{type:'surrender-offer',shipId:'b',recipientId:'p2'}));
 assert.throws(()=>act(s,'p1',{type:'surrender-offer',shipId:'a',recipientId:'p1'}));
 s=act(s,'p1',{type:'power',shipId:'a'});
 assert.throws(()=>act(s,'p1',{type:'surrender-offer',shipId:'a',recipientId:'p2'}));
});
