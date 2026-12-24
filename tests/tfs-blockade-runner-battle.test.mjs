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

test('human-issued Runner manoeuvre and beam fire use authoritative commands',()=>{
 const players=[{user_id:'p1'},{user_id:'p2'}];
 const rows=[{id:'a',owner_id:'p1',label:'Runner',q:7,r:10,facing:1,speed:0},{id:'b',owner_id:'p2',label:'Opponent',q:11,r:10,facing:4,speed:0}].map(x=>({...x,private_state:{trial:{...newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing),...(x.id==='a'?{libraryId:id,shipDataRevision:1}:{})}}}));
 const die=seededDie(87);let s=createBattle(rows,players,'standard',{combatFlow:'automatic',initialDie:die});
 const send=(p,c)=>{s=executeBattle(s,p,c,die)};
 for(const p of ['p1','p2'])send(p,{type:'power'});
 for(const p of ['p1','p2'])send(p,{type:'initiative'});
 send('p1',{type:'ew',defensive:4,offensive:{b:4}});send('p2',{type:'ew',defensive:8});
 for(const p of s.moveOrder){
  if(p==='p1'){
   send(p,{type:'move',action:{type:'speed',change:1,purchasedThrust:0,thrusters:{aft_thrust:2}}});
   send(p,{type:'move',action:{type:'advance',hexes:1}});
  }
  if(s.phase==='movement'&&requiredActors(s).includes(p))send(p,{type:'movement-done'});
 }
 assert.equal(s.ships.find(x=>x.id==='a').q,8);
 assert.equal(s.phase,'fire_commit');
 const shot={shipId:'a',targetId:'b',mountId:'w_01',gun:1,role:'offensive',order:1};
 const reserve={shipId:'a',mountId:'w_02',gun:1,role:'defensive'};
 let fired=false;
 for(let i=0;s.phase==='fire_commit'&&i<2;i++){const p=requiredActors(s)[0];assert.ok(p);send(p,{type:'fire',fire:{shots:p==='p1'?[shot,reserve]:[]}});if(p==='p1')fired=true;}
 assert.ok(fired);assert.equal(s.turn,2);
 assert.ok(s.journal.some(e=>e.type==='weapons_fired'&&e.attacks?.some(a=>a.shipId==='a')));
});

import {hullProfile} from '../shared/hull-registry.mjs';
import {checkMountArc} from '../shared/weapon-targeting.mjs';
test('Runner mapped arcs include both edges and mirror under roll',()=>{
 const mounts=hullProfile(id).weaponMounts;
 const shooter={id:'a',q:0,r:0,facing:1,libraryId:id};
 const targets=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
 for(const m of mounts){
  const expected=m.section==='port'?[true,true,false,false,true,true]:[true,true,true,false,false,true];
  for(let i=0;i<6;i++){
   const [q,r]=targets[i],target={id:'b',q,r};
   assert.equal(checkMountArc({shooter,target,arc:m.arc}).allowed,expected[i],m.id+' direction '+i);
   assert.equal(checkMountArc({shooter:{...shooter,public_state:{rolled:true}},target,arc:m.arc}).allowed,expected[(6-i)%6],m.id+' rolled '+i);
  }
 }
});
test('human Runner intercepts an incoming shot with a reserved beam',()=>{
 const players=[{user_id:'p1'},{user_id:'p2'}];
 const rows=[{id:'a',owner_id:'p1',label:'Runner',q:7,r:10,facing:1},{id:'b',owner_id:'p2',label:'Opponent',q:11,r:10,facing:4}].map(x=>({...x,private_state:{trial:{...newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing),...(x.id==='a'?{libraryId:id,shipDataRevision:1}:{})}}}));
 const die=seededDie(42);let s=createBattle(rows,players,'standard',{combatFlow:'automatic',initialDie:die});
 const send=(p,c,d=die)=>{s=executeBattle(s,p,c,d)};
 for(const p of ['p1','p2'])send(p,{type:'power'});
 for(const p of ['p1','p2'])send(p,{type:'initiative'});
 send('p1',{type:'ew',defensive:4,offensive:{b:4}});send('p2',{type:'ew',offensive:{a:8}});
 for(const p of s.moveOrder)send(p,{type:'movement-done'});
 const reserve={shipId:'a',mountId:'w_02',gun:1,role:'defensive'};
 const incoming={shipId:'b',mountId:'plasma_forward',gun:1,role:'offensive',chargeTurns:3,targetId:'a',order:1};
 for(let i=0;s.phase==='fire_commit'&&i<2;i++){const p=requiredActors(s)[0];send(p,{type:'fire',fire:{shots:p==='p1'?[reserve]:[incoming]}});}
 assert.equal(s.phase,'fire_resolution');assert.ok(requiredActors(s).includes('p1'));
 send('p1',{type:'defence',assignments:[{shipId:'a',mountId:'w_02',gun:1,attackId:'b:plasma_forward:1'}]},n=>n);
 assert.equal(s.turn,2);
 assert.equal(s.ships.find(x=>x.id==='a').private_state.trial.weaponReadiness.w_02[1].lastFiredTurn,1);
});
