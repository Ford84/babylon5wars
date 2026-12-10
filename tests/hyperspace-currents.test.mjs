import test from 'node:test';
import assert from 'node:assert/strict';
import {hyperspaceCurrentForUnit,HYPERSPACE_CURRENT_TABLE,HYPERSPACE_DIRECTION_TABLE,resolveHyperspaceCurrent,rollHyperspaceCurrent,beginHyperspaceCurrent,currentMotion,currentThrusterRating,smallCraftTurnCost,describeHyperspaceCurrent} from '../shared/hyperspace-currents.mjs';
import {createBattle,executeBattle,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';
import {movementOptions} from '../shared/movement-options.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}];
function rows(){return players.map((p,i)=>({id:'s'+i,owner_id:p.user_id,label:'Ship '+i,q:3+i,r:10-i,facing:3*i,speed:10,private_state:{trial:newVorchanTrialState('s'+i,p.user_id,3+i,10-i,3*i)}}));}
function preMovement(env,operations=false){let s=createBattle(rows(),players,'standard',{mapEnvironment:env,operations});for(const p of players)s=executeBattle(s,p.user_id,{type:'power'});for(const p of players)s=executeBattle(s,p.user_id,{type:'initiative'},()=>p.user_id==='p1'?1:20);s=executeBattle(s,'p1',{type:'ew'});return s;}
test('complete primary and secondary roll ranges and exact die use',()=>{
 for(let roll=1;roll<=20;roll++){const shifts=[16,17,20].includes(roll);for(const secondary of shifts?[1,10,11,20]:[null]){const c=resolveHyperspaceCurrent(roll,secondary);assert.equal(c.thrusterPenalty,[14,15].includes(roll)?1:0);assert.equal(c.smallCraftTurnDivisor,[14,15].includes(roll)?2:3);assert.equal(c.turnSteps,shifts?(secondary<=10?-1:1):0);assert.equal(c.speedPercent,roll>=18?80:100);}}
 let calls=0;assert.equal(rollHyperspaceCurrent(1,()=>{calls++;return 20;}).turnSteps,1);assert.equal(calls,2);
 assert.throws(()=>resolveHyperspaceCurrent(0));assert.throws(()=>resolveHyperspaceCurrent(16));assert.throws(()=>resolveHyperspaceCurrent(1,5));
});
test('persisted current cannot reroll and normal space never rolls',()=>{
 const s={mapEnvironment:'hyperspace',turn:1,phase:'movement',journal:[]};let calls=0;const die=()=>{calls++;return 14;};
 beginHyperspaceCurrent(s,die);const restored=JSON.parse(JSON.stringify(s));beginHyperspaceCurrent(restored,die);assert.equal(calls,1);assert.equal(restored.journal.length,1);
 restored.turn=2;beginHyperspaceCurrent(restored,die);assert.equal(calls,2);assert.equal(restored.journal.length,2);
 restored.mapEnvironment='normal-space';assert.equal(beginHyperspaceCurrent(restored,die),null);assert.equal(calls,2);
});
test('forced motion preserves pivot offset and reverse sign; penalty is temporary',()=>{
 const c={turn:1,...resolveHyperspaceCurrent(20,1)};const unit={facing:0,motionFacing:2,speed:-6};assert.deepEqual(currentMotion(unit,c),{facing:5,motionFacing:1,speed:-5});assert.equal(currentMotion({...unit,speed:0},c).speed,0);
 const p={turn:1,...resolveHyperspaceCurrent(14)};assert.equal(currentThrusterRating(4,{hyperspaceCurrent:p},1),3);assert.equal(currentThrusterRating(0,{hyperspaceCurrent:p},1),0);assert.equal(currentThrusterRating(4,{hyperspaceCurrent:p},2),4);
 assert.equal(smallCraftTurnCost({speed:6,movement:{turn:1},hyperspaceCurrent:p}),3);assert.equal(smallCraftTurnCost({speed:6,movement:{turn:2},hyperspaceCurrent:p}),2);
});
test('actual movement phase rolls once, rotates both ships and reduces movement budget',()=>{
 let s=preMovement('hyperspace'),rolls=[20,1];
 s=executeBattle(s,'p2',{type:'ew'},()=>{assert.ok(rolls.length);return rolls.shift();});assert.equal(s.phase,'movement');assert.equal(rolls.length,0);
 assert.deepEqual(s.ships.map(x=>[x.facing,x.speed,x.private_state.trial.movement.state.remaining]),[[5,8,8],[2,8,8]]);
 assert.equal(s.journal.filter(e=>e.type==='hyperspace_current').length,1);
 assert.equal(battleView(s,'p1').hyperspaceCurrent.roll,20);
});
test('strengthened current affects authoritative thruster ledger and legal move generation without reducing engine generation',()=>{
 let s=preMovement('hyperspace');s=executeBattle(s,'p2',{type:'ew'},()=>14);
 const ship=s.ships[0],t=ship.private_state.trial,base=effectiveCondition(t,2),affected=effectiveCondition(t,1);
 for(const [id,r] of Object.entries(base.thrusterRatings)){assert.equal(affected.thrusterRatings[id],Math.max(0,r-1));assert.equal(t.movement.thrusterLedger[id].rating,Math.max(0,r-1));}
 assert.equal(affected.freeThrust,base.freeThrust);assert.ok(movementOptions(ship,1).length);
});
test('normal space movement transition does not consume extra dice',()=>{
 let s=preMovement('normal-space');s=executeBattle(s,'p2',{type:'ew'},()=>{throw Error('Unexpected current roll');});assert.equal(s.phase,'movement');assert.equal(s.hyperspaceCurrent,undefined);assert.equal(s.ships[0].speed,10);
});

test('displayed current effects describe the same persisted result, including combined effects',()=>{
 assert.match(describeHyperspaceCurrent(resolveHyperspaceCurrent(1)),/No change/);
 assert.match(describeHyperspaceCurrent(resolveHyperspaceCurrent(14)),/thruster ratings reduced by 1/);
 assert.match(describeHyperspaceCurrent(resolveHyperspaceCurrent(17,11)),/starboard/);
 const combined=describeHyperspaceCurrent(resolveHyperspaceCurrent(20,10));assert.match(combined,/port/);assert.match(combined,/80%/);
});
test('operations-enabled battle rolls only at end of jump formation, once for both players',()=>{
 let s=preMovement('hyperspace',true);s=executeBattle(s,'p2',{type:'ew'},()=>{throw Error('Premature roll');});
 assert.equal(s.phase,'jump_formation');assert.equal(s.hyperspaceCurrent,undefined);
 s=executeBattle(s,'p1',{type:'jump',open:false},()=>{throw Error('Premature roll');});
 let calls=0;s=executeBattle(s,'p2',{type:'jump',open:false},sides=>{assert.equal(sides,20);calls++;return 14;});
 assert.equal(calls,1);assert.equal(s.phase,'movement');assert.equal(battleView(s,'p1').hyperspaceCurrent.roll,14);assert.deepEqual(battleView(s,'p1').hyperspaceCurrent,battleView(s,'p2').hyperspaceCurrent);
});

import {executeWithDice,diceRequestView} from '../shared/battle-dice.mjs';
test('hazard and direction tables cover every possible die result without overlap',()=>{
 for(const table of [HYPERSPACE_CURRENT_TABLE,HYPERSPACE_DIRECTION_TABLE]){
  for(let die=1;die<=20;die++)assert.equal(table.filter(([lo,hi])=>die>=lo&&die<=hi).length,1);
 }
 assert.match(HYPERSPACE_CURRENT_TABLE[4][2],/80%/);
 assert.match(HYPERSPACE_DIRECTION_TABLE[0][2],/port/);
});
test('manual hyperspace current and direction show the correct table through replay and reload',()=>{
 let state={interactiveDice:true,combatFlow:'guided',turn:1,phase:'movement',journal:[]},values=[20,10];
 const execute=(s,p,c,die)=>({...s,current:rollHyperspaceCurrent(s.turn,die),journal:[]});
 const step=command=>{state=executeWithDice(JSON.parse(JSON.stringify(state)),'p1',command,()=>values.shift(),execute);return diceRequestView(state);};
 assert.equal(step({type:'move'}).ruleTable,'hyperspace-current');
 let r=diceRequestView(state);
 assert.equal(step({type:'dice-roll',requestId:r.id}).ruleTable,'hyperspace-current');
 assert.equal(step({type:'dice-ok',requestId:r.id}).ruleTable,'hyperspace-direction');
 r=diceRequestView(state);
 assert.equal(step({type:'dice-roll',requestId:r.id}).ruleTable,'hyperspace-direction');
 assert.equal(step({type:'dice-ok',requestId:r.id}),null);
 assert.equal(state.current.turnSteps,-1);
 assert.equal(state.current.speedPercent,80);
 assert.equal(values.length,0);
});

test('First Ones interpret every shared hyperspace current roll without rerolling',()=>{
 const ancient={firstOneTechnology:true},young={firstOneTechnology:false};
 for(let roll=1;roll<=20;roll++)for(const secondary of [16,17,20].includes(roll)?Array.from({length:20},(_,i)=>i+1):[null]){
  const ordinary={turn:1,...resolveHyperspaceCurrent(roll,secondary)},c=hyperspaceCurrentForUnit(ordinary,ancient);
  assert.equal(c.thrusterPenalty,0);assert.equal(c.smallCraftTurnDivisor,3);assert.equal(c.speedPercent,roll>=18?90:100);
  const ignore=secondary!==null&&((secondary>=6&&secondary<=10)||(secondary>=16&&secondary<=20));
  assert.equal(c.turnSteps,ignore?0:ordinary.turnSteps);assert.equal(hyperspaceCurrentForUnit(ordinary,young),ordinary);
  assert.equal(ordinary.speedPercent,roll>=18?80:100);
 }
});
test('First Ones combined current maintains reverse movement and pivot heading with reduced speed loss',()=>{
 const current=hyperspaceCurrentForUnit(resolveHyperspaceCurrent(20,7),{firstOneTechnology:true});
 assert.deepEqual(currentMotion({speed:-10,facing:0,motionFacing:2},current),{speed:-9,facing:0,motionFacing:2});
});

test('per-unit resistant current preserves reverse travel and orientation without modifying shared roll',()=>{
 const profile={firstOne:{technology:true,capabilities:{hyperspaceResistance:true}}};
 const shared={turn:1,...resolveHyperspaceCurrent(20,7)},unit={facing:1,motionFacing:3,speed:-11};
 const resistant=hyperspaceCurrentForUnit(shared,profile);
 assert.deepEqual(currentMotion(unit,resistant),{facing:1,motionFacing:3,speed:-10});
 assert.deepEqual(currentMotion(unit,shared),{facing:0,motionFacing:2,speed:-9});
 assert.match(describeHyperspaceCurrent(resistant),/90%/);
});
