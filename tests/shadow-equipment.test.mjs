import test from 'node:test';
import assert from 'node:assert/strict';
import {createDiffuserState,diffuserOptions,absorbDiffuserVolley,damageDiffuserSystem,dischargeDiffuser,diffuserCritical,phasingSegmentsIntact,createIntegratedPilot,recordIntegratedPilotDamage,integratedPilotCondition,allocateBioDriveThrust} from '../shared/shadow-equipment.mjs';
const make=()=>createDiffuserState({systems:[{id:'p',boxes:20,dischargeRate:15},{id:'s',boxes:20,dischargeRate:15}],segments:[{id:'p1',systemId:'p',side:'port',capacity:10},{id:'p2',systemId:'p',side:'port',capacity:20},{id:'p3',systemId:'p',side:'port',capacity:30},{id:'s1',systemId:'s',side:'starboard',capacity:10}]});
const args={turn:1,attackerId:'enemy',side:'port',netDamage:15,segmentId:'p1'};
test('diffusers absorb one net subvolley, preserve overflow and prevent a fully absorbed critical',()=>{
 const s=make(),one=absorbDiffuserVolley(s,args);assert.equal(one.absorbed,10);assert.equal(one.remainder,5);assert.equal(one.criticalEligible,true);assert.equal(s.segments[0].stored,0);
 const two=absorbDiffuserVolley(one.state,{...args,netDamage:7,segmentId:'p2'});assert.equal(two.criticalEligible,false);
 assert.throws(()=>absorbDiffuserVolley(s,{...args,segmentId:'s1'}),/aspect/);
 const flash=absorbDiffuserVolley(s,{...args,mode:'flash'});assert.equal(flash.remainderMode,'new-volley');assert.equal(flash.criticalEligible,false);
});
test('indeterminate aspect locked per attacker and turn; discharge can split across attached segments only once',()=>{
 let s=absorbDiffuserVolley(make(),{...args,indeterminate:true}).state;
 assert.throws(()=>diffuserOptions(s,{turn:1,attackerId:'enemy',side:'starboard',indeterminate:true}),/same indeterminate/);
 s=absorbDiffuserVolley(s,{...args,segmentId:'p2'}).state;
 assert.throws(()=>dischargeDiffuser(s,{turn:1,systemId:'p',orders:[{segmentId:'p1',amount:10},{segmentId:'p2',amount:6}]}),/rating/);
 const done=dischargeDiffuser(s,{turn:1,systemId:'p',orders:[{segmentId:'p1',amount:10},{segmentId:'p2',amount:5}]});
 assert.equal(done.segments[0].stored,0);assert.equal(done.segments[1].stored,10);
 assert.throws(()=>dischargeDiffuser(done,{turn:1,systemId:'p',orders:[]}),/cannot discharge/);
 const broken=damageDiffuserSystem(done,{systemId:'p',marked:20});assert.equal(diffuserOptions(broken,args).length,0);assert.equal(phasingSegmentsIntact(broken),false);
});
test('diffuser critical table applies selected segment loss, discharge and capacity penalties, and pilot pain',()=>{
 const s=make(),none=diffuserCritical(s,{systemId:'p',roll:10});assert.deepEqual(none.state,s);
 const r=diffuserCritical(s,{systemId:'p',roll:25,destroySegments:['p1','p2']});
 assert.equal(r.painDamage,30);assert.equal(r.state.systems[0].dischargeRate,12);assert.equal(r.state.segments[2].capacity,26);assert.equal(phasingSegmentsIntact(r.state),false);
 const pilot=recordIntegratedPilotDamage(createIntegratedPilot(10),{turn:1,penetratingDamage:9,destroyedSegmentCapacity:r.painDamage,wounds:2});
 assert.deepEqual(integratedPilotCondition(pilot,2),{pain:3,wounds:2,fireModifier:-5,initiativeModifier:-5,freeThrustLoss:5,shipDestroyed:false,woundsRepairable:false});
 assert.equal(integratedPilotCondition(pilot,3).freeThrustLoss,2);
 assert.equal(integratedPilotCondition(recordIntegratedPilotDamage(pilot,{turn:2,wounds:8}),3).shipDestroyed,true);
});
test('bio-drives choose any one direction per turn and expose overthrust rather than hiding it',()=>{
 const thrusters=[{id:'a',rating:3,destroyed:false},{id:'b',rating:3,destroyed:false}],r=allocateBioDriveThrust({turn:1,thrusters,orders:[{id:'a',direction:'aft',amount:4},{id:'b',direction:'port',amount:2}]});
 assert.equal(r.thrustByDirection.aft,4);assert.equal(r.assignments[0].overthrust,1);
 assert.throws(()=>allocateBioDriveThrust({turn:1,thrusters,previous:r.assignments,orders:[{id:'a',direction:'forward',amount:1}]}),/only one direction/);
 assert.equal(allocateBioDriveThrust({turn:2,thrusters,previous:r.assignments,orders:[{id:'a',direction:'forward',amount:1}]}).thrustByDirection.forward,1);
});
