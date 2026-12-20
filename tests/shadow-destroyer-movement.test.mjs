import test from 'node:test';
import assert from 'node:assert/strict';
import {speedThrustCost,accelerationOrder} from '../shared/movement-rules.mjs';
import {newStagedMovement,stagedMove} from '../shared/staged-movement.mjs';
import {bioManoeuvreAllocations,representativeBioManoeuvreAllocations} from '../shared/bio-movement-options.mjs';
import {assignBioDirections,bioDirectionGroups} from '../shared/shadow-stage1.mjs';
test('Destroyer 3/2 costs follow initial signed motion, including reversal',()=>{
 for(const [speed,change,expected] of [[5,2,6],[5,-2,4],[5,-8,16],[-5,-2,6],[-5,2,4],[-5,8,16],[0,-2,4],[0,2,6],[0,0,0]]){
  assert.equal(speedThrustCost({speed,change,accelCost:3,decelCost:2}),expected);
  const state=newStagedMovement({q:5,r:5,facing:0,speed});
  const next=stagedMove(state,{type:'speed',change},{availableThrust:24,accelCost:3,decelCost:2});
  assert.equal(next.thrustSpent,expected);assert.equal(next.speed,speed+change);
  assert.equal(accelerationOrder({speed,change,accelCost:3,decelCost:2,freeThrust:24}).thrustCost,expected);
  assert.equal(speedThrustCost({speed,change,accelCost:3}),Math.abs(change)*3);
 }
 assert.throws(()=>stagedMove(newStagedMovement({q:5,r:5,facing:0,speed:5}),{type:'speed',change:2},{availableThrust:5,accelCost:3,decelCost:2}),/Insufficient/);
 assert.throws(()=>speedThrustCost({speed:1,change:-1,accelCost:3,decelCost:0}),/Invalid/);
});
test('Bio-Drive previews use each physical drive in only one direction and retain prior commitments',()=>{
 const ratings={a:3,b:3,c:3,d:3},prior={a:'aft',b:'forward'},ledger={a:{used:2},b:{used:1}};
 const opts=[...bioManoeuvreAllocations({cost:4,groups:['aft','port'],ratings,prior,ledger})];
 assert.ok(opts.length>0);assert.ok(opts[0].allocation.a<=1||!opts[0].allocation.a);
 for(const {allocation,directions} of opts){
  const assigned=assignBioDirections({ratings,prior,requested:directions,allocation});
  assert.equal(assigned.a,'aft');assert.equal(assigned.b,'forward');assert.equal(allocation.b??0,0);
  const groups=bioDirectionGroups(assigned);
  for(const d of ['aft','port'])assert.equal(groups[d].reduce((n,id)=>n+(allocation[id]??0),0),2);
  assert.equal(Object.values(allocation).reduce((a,b)=>a+b,0),4);
 }
 assert.deepEqual([...bioManoeuvreAllocations({cost:2,groups:['aft','port'],ratings:{a:3},prior:{},ledger:{}})],[]);
 const roll=[...bioManoeuvreAllocations({cost:1,groups:['any'],ratings:{a:3},prior:{},ledger:{}})];
 assert.equal(new Set(roll.map(x=>x.directions.a)).size,4);
});

test('compact Dreadnought previews preserve legal directional choices without enumerating permutations',()=>{
 const ratings=Object.fromEntries(Array.from({length:8},(_,i)=>['b'+i,3]));
 const ledger=Object.fromEntries(Object.keys(ratings).map(id=>[id,{rating:3,used:0}]));
 const candidates=representativeBioManoeuvreAllocations({cost:24,groups:['aft'],ratings,ledger});
 assert.ok(candidates.length>0&&candidates.length<=2);
 assert.ok(candidates.some(c=>Object.keys(ratings).every(id=>c.allocation[id]===3)));
 const prior={b0:'aft',b1:'forward'},used={...ledger,b0:{rating:3,used:2},b1:{rating:3,used:1}};
 const turns=representativeBioManoeuvreAllocations({cost:9,groups:['aft','port'],ratings,prior,ledger:used});
 assert.ok(turns.length>0&&turns.length<=4);
 for(const c of turns){
  const dirs=assignBioDirections({ratings,prior,requested:c.directions,allocation:c.allocation});
  assert.equal(dirs.b0,'aft');assert.equal(dirs.b1,'forward');assert.equal(c.allocation.b1??0,0);
  assert.equal(Object.values(c.allocation).reduce((a,b)=>a+b,0),9);
  const aft=Object.keys(c.allocation).filter(id=>dirs[id]==='aft').reduce((n,id)=>n+c.allocation[id],0);
  assert.ok(aft===4||aft===5);
 }
 assert.deepEqual(representativeBioManoeuvreAllocations({cost:2,groups:['aft','port'],ratings:{a:3}}),[]);
});
test('compact Bio-Drive feasibility and minimum cost match exhaustive small allocations',()=>{
 const ratings={a:2,b:3,c:2},prior={a:'aft'},ledger={a:{rating:2,used:1},b:{rating:3,used:0},c:{rating:2,used:0}},effects={a:{efficiencyLosses:1},b:{outletFailures:2}};
 const costOf=c=>Object.entries(c.allocation).reduce((n,[id,v])=>n+v*(1+(effects[id]?.efficiencyLosses??0))+(ledger[id].used===0?(effects[id]?.outletFailures??0):0),0);
 for(const groups of [['aft'],['any'],['aft','port']])for(let cost=0;cost<=12;cost++){
  const input={cost,groups,ratings,prior,ledger,effects};
  const full=[...bioManoeuvreAllocations(input)],compact=representativeBioManoeuvreAllocations(input);
  assert.equal(!!compact.length,!!full.length);
  if(full.length)assert.equal(Math.min(...compact.map(costOf)),Math.min(...full.map(costOf)));
 }
});

import {createBattle,executeResearchStep,requiredActors} from '../shared/automated-battle.mjs';
import {SCENARIOS,seededDie} from '../scripts/ai-battle-simulation.mjs';
import {manualMovementOptions} from '../shared/movement-options.mjs';
import {commitMovement} from '../shared/movement-commit.mjs';
test('actual mixed Shadow fleet: Dreadnought speed and next actions remain bounded across reload',()=>{
 const players=['red','blue'].map(user_id=>({user_id,role:'player'})),die=seededDie(42);
 let battle=createBattle(SCENARIOS['shadow-mixed-fleet'].rows(),players,'standard',{operations:true,combatFlow:'automatic',initialDie:die});
 for(let i=0;battle.phase!=='movement'&&i<100;i++)battle=executeResearchStep(battle,requiredActors(battle)[0],({command})=>command,die);
 assert.equal(battle.phase,'movement');
 let ship=battle.ships.find(x=>x.id==='r3');assert.equal(ship.private_state.trial.libraryId,'shadow-dreadnought-v2-2e-sf');
 assert.equal(Object.keys(ship.private_state.trial.movement.thrusterLedger).length,8);
 const speed=manualMovementOptions(ship,1,'standard',null,{speedOnly:true});
 assert.ok(speed.length);assert.ok(speed.every(o=>o.choices.length===1));
 const chosen=manualMovementOptions(ship,1,'standard',null,{speedOnly:true,selectedName:'Accelerate +1'});
 assert.equal(chosen.length,1);assert.ok(chosen[0].choices.length<=2);
 const a=commitMovement({ship,turn:1,action:chosen[0].choices[0].action});
 ship=JSON.parse(JSON.stringify({...ship,...a.nextShip,private_state:a.nextPrivateState}));
 const summary=manualMovementOptions(ship,1);assert.ok(summary.length);assert.ok(summary.every(o=>o.choices.length===1));
 assert.deepEqual(manualMovementOptions(ship,1,'standard',null,{speedOnly:true}),[]);
 for(const o of summary){
  const selected=manualMovementOptions(ship,1,'standard',null,{selectedName:o.name});
  assert.equal(selected.length,1);assert.ok(selected[0].choices.length<=4);
  for(const c of selected[0].choices)assert.doesNotThrow(()=>commitMovement({ship,turn:1,action:c.action}));
 }
 const travel=commitMovement({ship,turn:1,action:{type:'advance',hexes:1}});
 assert.equal(travel.nextPrivateState.trial.movement.state.remaining,Math.abs(ship.speed)-1);
 assert.deepEqual(travel.nextPrivateState.trial.movement.bioDirections,ship.private_state.trial.movement.bioDirections);
});
