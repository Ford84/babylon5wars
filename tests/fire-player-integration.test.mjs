import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';

function ready(){
 let s=createBattle([{id:'a',owner_id:'p1',label:'Alpha',q:3,r:10,facing:0},{id:'b',owner_id:'p2',label:'Beta',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}})),[{user_id:'p1'},{user_id:'p2'}]);
 for(const p of ['p1','p2'])s=executeBattle(s,p,{type:'power'});
 s=executeBattle(s,'p1',{type:'initiative'},()=>1);s=executeBattle(s,'p2',{type:'initiative'},()=>20);
 s=executeBattle(s,'p1',{type:'ew',offensive:{b:8}});s=executeBattle(s,'p2',{type:'ew'});
 for(const p of s.moveOrder)s=executeBattle(s,p,{type:'movement-done'});
 return s;
}
function step(s,type,die=()=>1){
 const r=s.resolution;
 return executeBattle(s,r.actorId,{type,stage:r.stage,attackId:r.attack.id},die);
}
test('destroyed targets resolve remaining committed shots without player prompts',()=>{
 let s=ready();
 s.ships[1].private_state.trial.condition.damage.tracks.reactor.marked=11;
 const shot={shipId:'a',targetId:'b',mountId:'plasma_forward',gun:1,role:'offensive',order:1,chargeTurns:3};
 s=executeBattle(s,'p1',{type:'fire',fire:{shots:[shot,{shipId:'a',targetId:'b',mountId:'twin_nose_port',gun:1,role:'offensive',order:2}]}});
 s=executeBattle(s,'p2',{type:'fire',fire:{shots:[]}});
 for(let i=0;s.resolution&&i<40;i++){
  const r=s.resolution;
  if(r.stage.endsWith('_roll'))s=step(s,'combat-roll',()=>r.stage==='attack_roll'?1:r.stage==='location_roll'?19:r.stage==='primary_roll'?18:10);
  else if(r.stage.endsWith('_result'))s=step(s,'combat-ok');
  else s=executeBattle(s,r.actorId,{type:'combat-choice',stage:r.stage,attackId:r.attack.id,value:r.candidates[0]},()=>1);
 }
 assert.equal(s.resolution,null);
 assert.ok(s.journal.some(e=>e.type==='destroyed_target_attacks_resolved'&&e.attacks.length===1));
});
test('all conventional shots from a player stay together in the firing queue',()=>{
 let s=ready();
 const shot={shipId:'a',targetId:'b',mountId:'twin_nose_port',gun:1,role:'offensive',order:1};
 s=executeBattle(s,'p1',{type:'fire',fire:{shots:[shot,{...shot,gun:2,order:2}]}},()=>1);
 s=executeBattle(s,'p2',{type:'fire',fire:{shots:[{...shot,shipId:'b',targetId:'a'}]}},()=>1);
 assert.equal(s.firePlayerOrder.length,2);
 const owners=s.resolution.queue.map(x=>x.playerId);
 assert.deepEqual(owners,s.firePlayerOrder[0]==='p1'?['p1','p1','p2']:['p2','p1','p1']);
});
