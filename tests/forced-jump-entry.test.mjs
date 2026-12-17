import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,requiredActors,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {resolveGravityAtTurnEnd} from '../shared/terrain-hazard-events.mjs';
import {resolveRapidsAtTurnEnd} from '../shared/battle-hyperspace-rapids.mjs';
import {resolveWhirlpoolDrift} from '../shared/battle-hyperspace-whirlpool.mjs';
import {whirlpoolStep} from '../shared/hyperspace-hazards.mjs';
import {chooseForcedJump,forcedJumpView,forcedStep,offerForcedJump} from '../shared/forced-jump-entry.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';
import {newFighterFlight,RAZIK_FLIGHT_DATA} from '../shared/centauri-combat-data.mjs';
import {newShuttleMovement,newFighterMovement,entryOptions} from '../shared/vorchan-operations.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}],die=()=>{throw Error('No dice expected for clear forced movement');};
function make(environment='normal-space'){
 const rows=[['a','p1',5,5],['b','p2',12,12],['c','p1',15,15]].map(([id,owner_id,q,r])=>({id,owner_id,label:id,q,r,facing:1,speed:0,private_state:{trial:newVorchanTrialState(id,owner_id,q,r,1)}}));
 const s=createBattle(rows,players,'standard',{operations:true,mapEnvironment:environment});s.turn=2;s.phase='fire_resolution';return s;
}
function point(s,p={q:6,r:5},facing=4,extras={}){const v={id:'v',kind:'jump-point',shipId:'b',owner_id:'p2',label:'Vortex',...p,facing,status:'open',openedTurn:1,activeTurn:2,sourceEnvironment:s.mapEnvironment,destinationEnvironment:s.mapEnvironment==='hyperspace'?'normal-space':'hyperspace',...extras};s.jumpPoints=[v];return v;}
function gravity(s,start={q:5,r:5},strength=3){s.scenario.terrainHazards=[{id:'well',type:'gravity',source:{q:12,r:5},strength,hexes:[start]}];}
function choice(s,enter,pointId='v'){return {type:'forced-jump-choice',id:s.forcedJumpPending.id,enter,...(enter?{pointId}:{})};}
test('gravity pauses at intermediate active vortex; only owner may choose; saved decline resumes exactly once',()=>{
 let s=make();gravity(s);point(s);assert.equal(resolveGravityAtTurnEnd(s,die),false);
 assert.deepEqual([s.ships[0].q,s.ships[0].r],[6,5]);assert.equal(s.forcedJumpPending.remaining,2);
 assert.deepEqual(requiredActors(s),['p1']);assert.deepEqual(forcedJumpView(s,'p2'),{waiting:true});
 assert.equal(forcedJumpView(s,'p1').points[0].id,'v');
 assert.throws(()=>chooseForcedJump(s,'p2',choice(s,true)),/current forced jump/);
 assert.throws(()=>chooseForcedJump(s,'p1',choice(s,true,'bad')),/valid active/);
 const c=choice(s,false);s=JSON.parse(JSON.stringify(s));assert.equal(chooseForcedJump(s,'p1',c),'post-turn');
 assert.equal(resolveGravityAtTurnEnd(s,die),true);assert.deepEqual([s.ships[0].q,s.ships[0].r],[8,5]);
 const before=JSON.stringify(s);assert.equal(resolveGravityAtTurnEnd(s,die),true);assert.equal(JSON.stringify(s),before);
 assert.equal(s.journal.filter(e=>e.type==='terrain_gravity_moved'&&e.shipId==='a').length,1);
});
test('gravity acceptance discards unused displacement, preserves speed, and excludes the unit from future fields',()=>{
 const s=make();gravity(s);s.scenario.terrainHazards.push({id:'second',type:'gravity',source:{q:12,r:5},strength:2,hexes:[{q:6,r:5}]});point(s);
 assert.equal(resolveGravityAtTurnEnd(s,die),false);chooseForcedJump(s,'p1',choice(s,true));assert.equal(resolveGravityAtTurnEnd(s,die),true);
 assert.equal(s.ships[0].q,6);assert.equal(s.ships[0].speed,0);assert.equal(s.ships[0].withdrawn,true);assert.equal(s.ships[0].escaped,true);assert.equal(s.ships[0].escapedTo,'hyperspace');
 assert.equal(s.journal.filter(e=>e.type==='unit_entered_jump_point').length,1);
});
test('wrong side, forming point and future activation do not interrupt gravity; final hex can still offer entry',()=>{
 for(const v of [{facing:1},{status:'forming'},{activeTurn:3}]){
  const s=make();gravity(s);point(s,{q:6,r:5},4,v);assert.equal(resolveGravityAtTurnEnd(s,die),true);assert.equal(s.ships[0].q,8);assert.equal(s.forcedJumpPending,undefined);
 }
 const s=make();gravity(s,{q:5,r:5},1);point(s);assert.equal(resolveGravityAtTurnEnd(s,die),false);assert.equal(s.forcedJumpPending.remaining,0);
});
test('deployed shuttle and fighter accept an owner-only gravity crossing',()=>{
 for(const kind of ['shuttle','fighter-flight']){
  const s=make();const carrier=s.ships[0];Object.assign(carrier,{q:3,r:3});
  let u;if(kind==='shuttle')u=s.shuttles.find(x=>x.carrierId==='a');else{u={...newFighterFlight(RAZIK_FLIGHT_DATA.id,2),id:'f',owner_id:'p1',carrierId:'a',kind,label:'Flight'};s.fighterFlights.push(u);}
  Object.assign(u,{q:5,r:5,facing:1,motionFacing:1,speed:0,status:'deployed',scenarioDeployed:true});
  if(kind==='shuttle')newShuttleMovement(u,s.turn);else newFighterMovement(u,s.turn);
  gravity(s);point(s);assert.equal(resolveGravityAtTurnEnd(s,die),false);assert.equal(s.forcedJumpPending.unitId,u.id);
  chooseForcedJump(s,'p1',choice(s,true));assert.equal(resolveGravityAtTurnEnd(s,die),true);assert.equal(u.status,'escaped');assert.equal(u.q,6);
 }
});
test('rapid drift accepts at an intermediate hex or resumes all remaining drift',()=>{
 for(const enter of [true,false]){
  const s=make('hyperspace'),field={id:'r',hexes:[{q:5,r:5}],severity:3,flowDirection:1};
  s.scenario.hyperspaceRapids=[field];s.ships[0].private_state.trial.hyperspaceRapids={fields:[field],resistanceLevels:0};point(s);
  assert.equal(resolveRapidsAtTurnEnd(s),false);assert.equal(s.forcedJumpPending.source,'rapids');assert.equal(s.ships[0].q,6);
  chooseForcedJump(s,'p1',choice(s,enter));assert.equal(resolveRapidsAtTurnEnd(s),true);assert.equal(s.ships[0].q,enter?6:8);assert.equal(!!s.ships[0].withdrawn,enter);
 }
});
test('whirlpool pre-movement drift preserves remaining unit cursor through save and decline',()=>{
 const s=make('hyperspace'),w={id:'w',centre:{q:8,r:5},clockwise:true};s.scenario.hyperspaceWhirlpool=w;s.hyperspaceWhirlpoolState={preTurn:0,postTurn:0};const u=s.ships[0],from={q:u.q,r:u.r},to=whirlpoolStep(from,w.centre,{clockwise:true});
 const side=Array.from({length:6},(_,i)=>i).find(i=>{const h=advanceHex(to,i);return h.q===from.q&&h.r===from.r;});assert.ok(Number.isInteger(side));point(s,to,side);
 assert.equal(resolveWhirlpoolDrift(s,'before',()=>1),false);assert.equal(s.forcedJumpPending.continuation,'whirlpool-before');
 const saved=JSON.parse(JSON.stringify(s));chooseForcedJump(saved,'p1',choice(saved,false));assert.equal(resolveWhirlpoolDrift(saved,'before',()=>1),true);assert.deepEqual({q:saved.ships[0].q,r:saved.ships[0].r},to);assert.equal(saved.hyperspaceWhirlpoolState.preTurn,2);
});
test('non-adjacent relocation clears prior approach and cannot offer a crossing',()=>{
 const s=make(),u=s.ships[0];point(s);Object.assign(u,{q:6,r:5});forcedStep(s,u,{q:5,r:5});assert.equal(entryOptions(s,u).length,1);
 Object.assign(u,{q:10,r:5});forcedStep(s,u,{q:6,r:5});assert.equal(s.lastJumpEntry[u.id],undefined);
 assert.equal(offerForcedJump(s,u,{q:6,r:5},{source:'gravity',continuation:'post-turn'}),false);
});
test('authoritative command resumes the pull before forced vortex closure, with no automatic transit',()=>{
 let s=make();gravity(s);point(s,{q:6,r:5},4,{forcedClose:true});assert.equal(resolveGravityAtTurnEnd(s,die),false);
 assert.equal(s.jumpPoints[0].status,'open');assert.equal(battleView(s,'p1').forcedJumpPending.id,s.forcedJumpPending.id);
 const command=choice(s,false);s=executeBattle(JSON.parse(JSON.stringify(s)),'p1',command,()=>1);
 assert.equal(s.ships.find(u=>u.id==='a').q,8);assert.equal(s.jumpPoints[0].status,'closed');assert.equal(s.forcedJumpPending,undefined);
 assert.throws(()=>executeBattle(s,'p1',command,()=>1),/Wait|No forced jump/);
});
