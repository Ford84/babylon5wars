import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {resolveWhirlpoolDrift,resolveWhirlpoolEntry,whirlpoolManoeuvreCost} from '../shared/battle-hyperspace-whirlpool.mjs';
import {whirlpoolRange,whirlpoolFlowDirection,whirlpoolStep} from '../shared/hyperspace-hazards.mjs';
import {movementOptions} from '../shared/movement-options.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}];
const rows=()=>players.map((p,i)=>({id:'s'+i,owner_id:p.user_id,label:'Ship '+i,q:3+i*8,r:10,facing:i?4:1,speed:2,private_state:{trial:newVorchanTrialState('s'+i,p.user_id,3+i*8,10,i?4:1)}}));
const w={id:'vortex',centre:{q:5,r:10},clockwise:true};
const state=()=>createBattle(rows(),players,'standard',{mapEnvironment:'hyperspace',scenario:{hyperspaceWhirlpool:w}});
const trial=u=>u.private_state.trial;
const fixed=(...values)=>sides=>{assert.ok(values.length,'unexpected die '+sides);const v=values.shift();assert.ok(v>=1&&v<=sides);return v;};
function movement(){let s=state();for(const p of players)s=executeBattle(s,p.user_id,{type:'power'});for(const p of players)s=executeBattle(s,p.user_id,{type:'initiative'},()=>p.user_id==='p1'?1:20);s=executeBattle(s,'p1',{type:'ew'});return executeBattle(s,'p2',{type:'ew'},()=>1);}
test('source geometry and saved pre/post drift: no facing or speed change, once each',()=>{
 const s=state(),a=s.ships[0],before={q:a.q,r:a.r};resolveWhirlpoolDrift(s,'before',()=>{throw Error('unexpected singularity')});
 assert.deepEqual({q:a.q,r:a.r},whirlpoolStep(before,w.centre,{clockwise:true}));assert.equal(a.facing,1);assert.equal(a.speed,2);
 const old={q:a.q,r:a.r},saved=JSON.parse(JSON.stringify(s));resolveWhirlpoolDrift(saved,'before',()=>1);assert.deepEqual(saved,s);
 resolveWhirlpoolDrift(s,'after',()=>1);assert.equal(whirlpoolRange(a,w),whirlpoolRange(old,w)-1);assert.equal(a.facing,1);
});
test('normal ship cost is shared by legal action and server accounting',()=>{
 let s=movement(),a=s.ships[0],t=trial(a),flow=whirlpoolFlowDirection(a,w);
 assert.ok(Number.isInteger(flow));const choices=movementOptions(a,1).flatMap(x=>x.choices),option=choices.find(x=>x.action.type==='speed'&&Math.abs(x.action.change)===2);assert.ok(option);
 const expected=whirlpoolManoeuvreCost(t,t.movement.state,option.action,4);
 assert.equal(Object.values(option.action.thrusters).reduce((n,v)=>n+v,0),expected);
 s=executeBattle(s,'p1',{type:'move',shipId:a.id,action:option.action},()=>1);
 assert.equal(trial(s.ships[0]).movement.state.thrustSpent,expected);
});
test('all singularity bands: approach restored, flung pivot, expelled and destroyed without survivor',()=>{
 for(const [roll,outcome] of [[4,'ride-edge'],[5,'flung'],[9,'expelled'],[16,'destroyed']]){
  const s=movement(),a=s.ships[0],t=trial(a),m=t.movement.state,from={q:4,r:10};
  Object.assign(a,w.centre,{speed:0});Object.assign(m,w.centre,{speed:0,remaining:0});
  // Speed zero isolates Table 14 displacement from hit-location dice.
  const result=resolveWhirlpoolEntry(s,a,from,fixed(...(roll===5?[roll,2,4,2]:[roll])));
  assert.equal(result.outcome,outcome);
  if(roll===4)assert.deepEqual({q:a.q,r:a.r},from);
  if(roll===5){assert.deepEqual({q:a.q,r:a.r},{q:8,r:10});assert.equal(a.facing,3);assert.equal(m.motionFacing,1);assert.equal(m.involuntaryWhirlpoolPivot,true);assert.equal(m.pivotInProgress,true);const opts=movementOptions(a,1).flatMap(x=>x.choices);assert.ok(opts.some(x=>x.action.type==='pivot-halt'));}
  if(roll===9){assert.equal(a.withdrawn,true);assert.equal(a.whirlpoolExpelled,true);}
  if(roll===16){assert.equal(t.condition.damage.shipDestroyed,true);assert.equal(a.escapeResolved,true);}
 }
});
test('actual movement crossing stops queued movement when destroyed; Primary damage uses the primary chart',()=>{
 let s=movement(),a=s.ships[0],m=trial(a).movement.state;
 Object.assign(a,{q:4,r:10,facing:1,speed:2});Object.assign(m,{q:4,r:10,facing:1,motionFacing:1,speed:2,remaining:2});
 s=executeBattle(s,'p1',{type:'move',shipId:a.id,action:{type:'advance',hexes:2}},()=>16);
 assert.equal(trial(s.ships[0]).condition.damage.shipDestroyed,true);assert.equal(s.status,'finished');assert.equal(s.journal.filter(e=>e.type==='hyperspace_whirlpool_singularity').length,1);
 const other=movement(),b=other.ships[0],n=trial(b).movement.state;Object.assign(b,w.centre,{speed:1});Object.assign(n,w.centre,{speed:1});
 const result=resolveWhirlpoolEntry(other,b,{q:4,r:10},sides=>sides===20?9:1);assert.equal(result.primaryDamage,4);assert.equal(b.whirlpoolExpelled,true);
});
test('scenario admission rejects unreviewed combinations and publishes centre',()=>{
 assert.throws(()=>createBattle(rows(),players,'standard',{mapEnvironment:'normal-space',scenario:{hyperspaceWhirlpool:w}}));
 assert.throws(()=>createBattle(rows(),players,'standard',{mapEnvironment:'hyperspace',operations:true,scenario:{hyperspaceWhirlpool:w}}));
 const view=battleView(state(),'p1');assert.deepEqual(view.hyperspaceWhirlpool,w);
 const [visual]=view.hyperspaceObjects;assert.equal(visual.hyperspaceKind,'whirlpool');assert.equal(visual.clockwise,w.clockwise);assert.deepEqual(visual.centre,w.centre);assert.deepEqual(visual.hexes,[w.centre]);
});
