import test from 'node:test';
import assert from 'node:assert/strict';
import {createGravityNetBattle} from '../shared/battle-gravity-net.mjs';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {PLAY_PHASES} from '../shared/battle-phase-data.mjs';
import {phaseRule} from '../shared/battle-phase-registry.mjs';
const fixture=()=>{
 const make=(id,owner,q,gravitic=false)=>({id,owner_id:owner,q,r:5,facing:1,speed:6,hullClass:'heavy_combat',graviticDrive:gravitic,private_state:{trial:{weaponReadiness:{net:{1:{lastFiredTurn:0,lastActivatedTurn:1}}},movement:{state:{q,r:5,turnDelayRemaining:3}}}}});
 const a=make('a','p1',2),b=make('b','p2',5,true);
 const s={ships:[a,b],turn:2,phase:'weapon_movement',mapPreset:'standard',locks:{},journal:[],approaches:{}};
 const mount={id:'net',weaponId:'gravity-net',mountNumber:1,arc:{verified:true,coverageDegrees:360}};
 const api=createGravityNetBattle({units:x=>x.ships,hull:x=>({weaponMounts:x.id==='a'?[mount]:[]}),readiness:()=>({ready:true}),preview:()=>({readyForHitRoll:true,hitOnD20AtOrBelow:20,breakdown:{}}),aspect:()=>({direction:'forward'}),shield:()=>({requiresChoice:false}),arc:()=>({allowed:true}),pathArc:()=>({allowed:true}),los:()=>({clear:true}),afterMove:()=>{}});
 return {s,a,b,api};
};
test('Gravity Net candidate is registered only for the dedicated stage',()=>{
 const w=WEAPON_CATALOG['gravity-net'];assert.equal(w.weaponMovement,true);assert.equal(w.intercept,null);assert.equal(w.firingOptions[0].damageDice,undefined);
 const ids=PLAY_PHASES.map(p=>p.id);assert.equal(ids.indexOf('weapon_movement'),ids.indexOf('movement')+1);assert.equal(ids.indexOf('combat_pivot'),ids.indexOf('weapon_movement')+1);
 assert.equal(typeof phaseRule('weapon_movement').command,'function');
});
test('successful net spends its charge, waits for owner, moves without damage and resumes once',()=>{
 const {s,a,b,api}=fixture();assert.equal(api.start(s),true);assert.deepEqual(api.actors(s),['p1']);
 assert.throws(()=>api.commit(s,'p2',{type:'gravity-net-orders',orders:[]},()=>1),/Wait/);
 assert.equal(api.commit(s,'p1',{type:'gravity-net-orders',orders:[{sourceId:'a',mountId:'net',targetId:'b'}]},n=>n===6?3:1),false);
 assert.equal(a.private_state.trial.weaponReadiness.net[1].lastFiredTurn,2);
 assert.equal(b.q,5);assert.equal(api.view(s,'p2').pending,null);
 assert.equal(api.view(s,'p1').pending.distance,2);
 assert.throws(()=>api.commit(s,'p1',{type:'gravity-net-destination',q:19,r:31},()=>1),/Destination/);
 const p=api.view(s,'p1').pending.choices.find(x=>x.q===6&&x.r===5);assert.ok(p);
 assert.equal(api.commit(s,'p1',{type:'gravity-net-destination',...p},()=>1),true);
 assert.equal(b.q,6);assert.equal(b.speed,6);assert.equal(b.facing,1);assert.equal(b.private_state.trial.movement.state.turnDelayRemaining,3);
 assert.deepEqual(api.actors(s),[]);assert.equal(api.start(s),false);
});
test('miss consumes charge without displacement or subsequent dice',()=>{
 const {s,a,b}=fixture();const miss=createGravityNetBattle({units:x=>x.ships,hull:x=>({weaponMounts:x.id==='a'?[{id:'net',weaponId:'gravity-net',arc:{}}]:[]}),readiness:()=>({ready:true}),preview:()=>({readyForHitRoll:true,hitOnD20AtOrBelow:4}),aspect:()=>({direction:'forward'}),shield:()=>({requiresChoice:false}),arc:()=>({allowed:true}),pathArc:()=>({allowed:true}),los:()=>({clear:true}),afterMove:()=>{}});
 miss.start(s);let count=0;assert.equal(miss.commit(s,'p1',{type:'gravity-net-orders',orders:[{sourceId:'a',mountId:'net',targetId:'b'}]},()=>{count++;return 20;}),true);
 assert.equal(count,1);assert.equal(b.q,5);assert.equal(a.private_state.trial.weaponReadiness.net[1].lastFiredTurn,2);
});

import {createBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {chooseForcedJump} from '../shared/forced-jump-entry.mjs';
test('Gravity Net preserves a selected path across an owner-only intermediate vortex choice',()=>{
 for(const enter of [true,false]){
  const {api}=fixture(),players=[{user_id:'p1'},{user_id:'p2'}],rows=players.map((p,i)=>({id:i?'b':'a',owner_id:p.user_id,label:'Unit '+i,q:i?5:2,r:5,facing:1,speed:2,private_state:{trial:newVorchanTrialState(i?'b':'a',p.user_id,i?5:2,5,1)}}));
  const s=createBattle(rows,players,'standard',{operations:true});s.turn=2;s.phase='weapon_movement';
  // Inject an already adjudicated path, as the normal Gravity Net reducer does after all destination contests.
  s.gravityNet={turn:2,stage:'moving',moves:[{targetId:'b',from:{q:5,r:5},destination:{q:7,r:5},path:[{q:6,r:5},{q:7,r:5}]}],moveCursor:{index:0,step:0,before:{a:{q:2,r:5},b:{q:5,r:5}},previous:{}}};
  s.jumpPoints=[{id:'v',shipId:'a',owner_id:'p1',label:'Vortex',q:6,r:5,facing:4,status:'open',activeTurn:2,sourceEnvironment:'normal-space',destinationEnvironment:'hyperspace'}];
  assert.equal(api.resume(s),false);assert.equal(s.ships[1].q,6);assert.equal(s.forcedJumpPending.actorId,'p2');assert.equal(s.forcedJumpPending.remaining,1);
  const c={type:'forced-jump-choice',id:s.forcedJumpPending.id,enter,...(enter?{pointId:'v'}:{})};
  assert.throws(()=>chooseForcedJump(s,'p1',c),/current forced jump/);
  assert.equal(chooseForcedJump(s,'p2',c),'gravity-net');assert.equal(api.resume(s),true);
  assert.equal(s.ships[1].q,enter?6:7);assert.equal(!!s.ships[1].withdrawn,enter);assert.equal(s.ships[1].gravityNetTurn,2);assert.equal(s.gravityNet.stage,'done');
 }
});
