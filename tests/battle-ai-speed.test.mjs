import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {aiObservation} from '../shared/battle-ai.mjs';
import {aiNavigationCommand,headingError} from '../shared/battle-ai-navigation.mjs';
import {AI_SPEED,stoppingDistance,rankSpeedChoices,preferredEngagementRange,futureBrakeCapacity,turnReserve} from '../shared/battle-ai-speed.mjs';
import {movementOptions} from '../shared/movement-options.mjs';
import {projectTrial} from '../shared/ship-condition.mjs';
import {thrusterGroups} from '../shared/manoeuvre-thrusters.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';

const players=[{user_id:'p1'},{user_id:'bot'}];
function observation({speed=0,distance=8,q=4,facing=1,enemySpeed=0,enemyFacing=4,libraryId=null}={}){
 const rows=[{id:'a',owner_id:'p1',label:'Alpha',q:q+distance,r:10,facing:enemyFacing,speed:enemySpeed},{id:'b',owner_id:'bot',label:'Beta',q,r:10,facing,speed}].map(x=>({...x,private_state:{trial:{...newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing),...(libraryId&&x.id==='b'?{libraryId}:{})}}}));
 let s=createBattle(rows,players,'outer',{combatFlow:'automatic'});
 for(const id of ['p1','bot'])s=executeBattle(s,id,{type:'power'});
 s=executeBattle(s,'p1',{type:'initiative'},()=>2);s=executeBattle(s,'bot',{type:'initiative'},()=>19);
 s=executeBattle(s,'p1',{type:'ew',defensive:8});s=executeBattle(s,'bot',{type:'ew'});
 assert.equal(s.phase,'movement');
 return aiObservation(s,'bot',s.ships[1],'move');
}
function ranked(o){
 const choices=movementOptions(o.ownShip,o.turn,o.mapPreset,null,{navigationOnly:true,allocationLimit:32,speedChangeLimit:AI_SPEED.maxChange}).flatMap(x=>x.choices.slice(0,1)).filter(c=>c.action.type==='speed');
 return rankSpeedChoices({observation:o,target:o.enemies[0],choices,map:MAP_PRESETS[o.mapPreset],headingError});
}
test('braking distance honours pre-movement speed changes and zero braking capacity',()=>{
 assert.equal(stoppingDistance(6,2),6);
 assert.equal(stoppingDistance(7,3),5);
 assert.equal(stoppingDistance(2,2),0);
 assert.equal(stoppingDistance(-6,2),6);
 assert.equal(stoppingDistance(0,0),0);
 assert.equal(stoppingDistance(4,0),Infinity);
});
test('distant targets allow greater speed than targets near the ship-specific stand-off',()=>{
 const far=observation({distance:16}),close=observation({distance:3});
 assert.equal(preferredEngagementRange(close.ownShip,close.turn),3);
 const a=ranked(far)[0],b=ranked(close)[0];
 assert.ok(a.choice.position.speed>b.choice.position.speed);
 assert.ok(a.choice.position.speed>2,'not limited to stage 4 cruise speed');
 assert.equal(b.choice.position.speed,0);
 assert.ok(a.spare>=a.reserve);
 assert.equal(a.exit,false);
});
test('fast closing ships begin braking before they reach the target',()=>{
 const o=observation({speed:6,distance:5}),r=ranked(o),best=r[0];
 assert.ok(best.choice.position.speed<6);assert.ok(best.choice.action.change<0);
 assert.equal(best.choice.overthrust.length,0);
 const baseline={type:'move',action:{type:'advance',hexes:6}};
 const d=aiNavigationCommand(o,baseline,'a');
 assert.equal(d.reason,'navigation-predictive-brake');
 assert.deepEqual(d.command.action,best.choice.action);
});
test('observable fleeing motion influences pursuit; no prediction of concealed orders',()=>{
 const o=observation({distance:6,enemySpeed:3,enemyFacing:1});
 const fleeing=ranked(o)[0];
 const stationary=ranked({...o,enemies:[{...o.enemies[0],speed:0,travelFacing:null,movementPending:false}]})[0];
 assert.ok(fleeing.choice.position.speed>=stationary.choice.position.speed);
 assert.equal(o.enemies[0].private_state,undefined);
 assert.equal(o.enemies[0].movementPending,true);
});
test('damaged retro thrusters reduce future braking capacity and increase stopping distance',()=>{
 const o=observation({speed:4}),ship=o.ownShip,t=ship.private_state.trial;
 const before=futureBrakeCapacity(ship,o.turn,4,0);assert.ok(before>0);
 for(const id of thrusterGroups(t.libraryId).forward)t.condition.effects.thrusters[id]={efficiencyLosses:5,outletFailures:0};
 ship.private_state.trial=projectTrial(t,o.turn);
 const after=futureBrakeCapacity(ship,o.turn,4,0);
 assert.ok(after<before);assert.ok(stoppingDistance(4,after)>=stoppingDistance(4,before));
});
test('turn reserve derives from the hull speed chart rather than fixed thrust',()=>{
 const v=hullProfile('centauri-vorchan-v3-2e-sf'),p=hullProfile('centauri-primus-v3-2e-sf');
 assert.ok(turnReserve(v,8)>turnReserve(v,2));
 assert.ok(turnReserve(p,8)>turnReserve(v,8));
 assert.equal(turnReserve(v,4,180),2*turnReserve(v,4,0));
});
test('future map exits are penalised even if the current movement fits',()=>{
 const o=observation({q:34,distance:5,speed:6}),r=ranked(o),best=r[0];
 assert.ok(best.choice.position.speed<6);
 assert.equal(best.exit,false);
 assert.equal(r.find(x=>x.choice.action===null).exit,true);
});
