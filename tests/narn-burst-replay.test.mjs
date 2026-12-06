import test from 'node:test';
import assert from 'node:assert/strict';
import {replayBurstBeamHit,applyBurstJumpReset} from '../shared/burst-beam-resolution.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
const id='minbari-sharlin-v3-2e-sf',h=hullProfile(id);
const source={id:'a',owner_id:'p1',q:1,r:-1,facing:3},target={id:'b',owner_id:'p2',q:0,r:0,facing:0,public_state:{libraryId:id},private_state:{trial:{libraryId:id,condition:newCondition(id),powerAllocation:{turn:1,deactivated:[],reactorShutdown:false}}}};
const attack={id:'a:burst:1',hit:true};
test('Burst Beam location roll is journalled and structure loses power without physical damage',()=>{
 const state=target.private_state.trial.condition.damage,args={source,target,state,attack,turn:1,incoming:'forward'};
 const first=replayBurstBeamHit(args);assert.equal(first.pending.actorId,'p1');
 const chart=first.pending.chart,roll=h.hitCharts[chart].find(x=>x[2]===chart+'_structure')[0],journal=[{kind:'location',value:roll}];
 const r=replayBurstBeamHit({...args,journal});assert.ok(r.complete);assert.equal(r.result.kind,'permanent-power-loss');
 assert.equal(r.state.burstBeam.permanentLoss,1);assert.deepEqual(r.state.tracks,state.tracks);
 assert.deepEqual(replayBurstBeamHit({...args,journal:JSON.parse(JSON.stringify(journal))}),r);
 assert.throws(()=>replayBurstBeamHit({...args,journal:[{kind:'location',value:21}]}));
});
test('Burst Beam defender chooses surviving fighter only after the hit and cannot choose an EP casualty',()=>{
 const flight={...newSentriFlight(),id:'f',owner_id:'p2',kind:'fighter-flight',status:'deployed'};
 const args={source,target:flight,state:flight,attack,turn:1,effects:[{targetId:'f',slot:1}]};
 const p=replayBurstBeamHit(args).pending;assert.equal(p.actorId,'p2');assert.ok(!p.choices.includes(1));assert.ok(p.choices.includes(2));
 assert.throws(()=>replayBurstBeamHit({...args,journal:[{kind:'fighter',value:1}]}));
 const r=replayBurstBeamHit({...args,journal:[{kind:'fighter',value:2}]});assert.ok(r.complete);assert.equal(r.dropout.slot,2);assert.equal(r.dropout.dropoutAtEndOfTurn,true);assert.deepEqual(r.state,flight);
});
test('jump reset is projected from replayed damage onto live trial at the same turn only',()=>{
 const t={jump:{readyTurn:2},condition:{damage:{burstBeam:{jumpReset:{turn:4,readyTurn:24}}}}};
 applyBurstJumpReset(t,3);assert.equal(t.jump.readyTurn,2);applyBurstJumpReset(t,4);assert.equal(t.jump.readyTurn,24);
});
