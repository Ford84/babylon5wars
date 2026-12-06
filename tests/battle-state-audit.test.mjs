import test from 'node:test';
import assert from 'node:assert/strict';
import {auditTransition} from '../scripts/battle-state-audit.mjs';
import {runScenario} from '../scripts/battle-scenarios.mjs';
import {createBattle,executeBattle,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';

// Compendium pp11–17, 21–25, 39–43. The observer computes independent
// resource/dice/geometry expectations instead of calling game helpers.
for(const id of ['empty-turn','mutual-fire','interception'])test('Audit every command: '+id,t=>{
 let observed=0;const rules=new Set(),gaps=new Set();
 runScenario(id,{observe:step=>{observed++;const r=auditTransition(step);r.checks.forEach(x=>rules.add(x));r.unverified.forEach(x=>gaps.add(x));}});
 assert.ok(observed>=8);
 assert.ok(rules.has('EW conservation'));
 assert.ok(rules.has('initiative arithmetic'));
 assert.ok(rules.has('opponent private state never exposed'));
 if(id==='mutual-fire')assert.ok(rules.has('hit judged by d20 threshold'));
 t.diagnostic(JSON.stringify({observed,verified:[...rules],unverified:[...gaps],complete:false}));
});
function fresh(speed=0){
 return createBattle([{id:'a',owner_id:'p1',label:'Alpha',q:3,r:10,facing:0,speed},{id:'b',owner_id:'p2',label:'Beta',q:6,r:7,facing:3,speed:0}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}})),[{user_id:'p1'},{user_id:'p2'}],'standard',{combatFlow:'automatic'});
}
function sendAudited(state,actor,command,value=5){
 const before=structuredClone(state),dice=[];
 const after=executeBattle(state,actor,command,sides=>{const v=Math.min(sides,value);dice.push({sides,value:v});return v;});
 assert.deepEqual(state,before,'Rejected or successful command must not mutate its input');
 const step={before,after,actor,command,dice,views:['p1','p2'].map(p=>[p,battleView(after,p)])};
 auditTransition(step);
 return step;
}
test('Exercise legal and rejected direct commands across multiple seeded turns',()=>{
 for(let seed=1;seed<=12;seed++){
  let s=fresh();const next=(actor,command,die=5)=>{s=sendAudited(s,actor,command,die).after;};
  for(let turn=1;turn<=3;turn++){
   assert.equal(s.phase,'power');assert.equal(s.turn,turn);
   assert.throws(()=>executeBattle(s,'p1',{type:'power',extraEW:999},()=>1));
   assert.throws(()=>executeBattle(s,'intruder',{type:'power'},()=>1));
   next('p1',{type:'power'});next('p2',{type:'power'});
   next('p1',{type:'initiative'},seed);next('p2',{type:'initiative'},seed+7);
   assert.equal(s.phase,'ew_commit');
   const defence=(seed+turn)%9;
   assert.throws(()=>executeBattle(s,'p1',{type:'ew',defensive:9},()=>1));
   next('p1',{type:'ew',defensive:defence,offensive:{b:8-defence}});next('p2',{type:'ew',defensive:8});
   for(const p of s.moveOrder){if(s.phase==='movement'&&!s.locks[p])next(p,{type:'movement-done'});}
   assert.equal(s.phase,'fire_commit');
   if(!s.locks.p1)next('p1',{type:'fire',fire:{shots:[]}});
   if(s.phase==='fire_commit'&&!s.locks.p2)next('p2',{type:'fire',fire:{shots:[]}});
   assert.equal(s.turn,turn+1);assert.equal(s.phase,'power');
  }
 }
});
test('Reject corrupt but plausible post-command state and hidden-order leaks',()=>{
 let s=fresh();
 s=sendAudited(s,'p1',{type:'power'}).after;s=sendAudited(s,'p2',{type:'power'}).after;
 s=sendAudited(s,'p1',{type:'initiative'},2).after;s=sendAudited(s,'p2',{type:'initiative'},7).after;
 const step=sendAudited(s,'p1',{type:'ew',defensive:4,offensive:{b:4}});
 for(const [name,mutate] of [
  ['EW overspend',x=>x.after.ships[0].private_state.trial.ewAllocation.defensive++],
  ['time skip',x=>x.after.turn+=2],
  ['negative damage',x=>Object.values(x.after.ships[0].private_state.trial.condition.damage.tracks)[0].marked=-1],
  ['secret orders leaked',x=>x.views[1][1].ships[0].public_state.ew={offensive:{b:4}}],
  ['enemy private state leaked',x=>x.views[1][1].ships[0].private_state={trial:{secret:true}}],
 ]){
  const corrupt=structuredClone(step);mutate(corrupt);assert.throws(()=>auditTransition(corrupt),name);
 }
});
