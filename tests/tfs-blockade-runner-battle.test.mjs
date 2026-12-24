import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {seededDie} from '../scripts/ai-battle-simulation.mjs';
const id='tfs-blockade-runner-v1-2e-rpp';
test('human-issued Blockade Runner orders enforce EW and complete a battle turn',()=>{
 const players=[{user_id:'p1'},{user_id:'p2'}];
 const rows=[{id:'a',owner_id:'p1',label:'Runner',q:3,r:10,facing:0},{id:'b',owner_id:'p2',label:'Opponent',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:{...newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing),...(x.id==='a'?{libraryId:id,shipDataRevision:1}:{})}}}));
 const die=seededDie(42);let s=createBattle(rows,players,'standard',{combatFlow:'automatic',initialDie:die});
 const send=(p,c)=>{s=executeBattle(s,p,c,die)};
 for(const p of ['p1','p2'])send(p,{type:'power'});
 for(const p of ['p1','p2'])send(p,{type:'initiative'});
 assert.equal(s.phase,'ew_commit');
 assert.throws(()=>executeBattle(s,'p1',{type:'ew',defensive:3,offensive:{b:5}},die),/Compulsory defensive EW/);
 send('p1',{type:'ew',defensive:4,offensive:{b:4}});
 send('p2',{type:'ew',defensive:8});
 for(const p of s.moveOrder)send(p,{type:'movement-done'});
 assert.equal(s.phase,'fire_commit');
 for(let i=0;s.phase==='fire_commit'&&i<2;i++){const p=requiredActors(s)[0];assert.ok(p);send(p,{type:'fire',fire:{shots:[]}});}
 assert.equal(s.turn,2);assert.equal(s.phase,'power');
});
