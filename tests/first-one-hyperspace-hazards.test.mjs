import test from 'node:test';
import assert from 'node:assert/strict';
import {waveformClass,waveformDamage,whirlpoolSingularity,whirlpoolThrustCost,whirlpoolStep,rapidsThrustCost,rapidsDrift,validateRapidsResistance} from '../shared/hyperspace-hazards.mjs';
const f={firstOne:{technology:true,capabilities:{hyperspaceResistance:true}}},ordinary={};
test('Table 15 distinguishes each printed category and resistant category reduction',()=>{
 for(const [size,base,resisted] of [['light_fighter',2,0],['medium_fighter',3,2],['heavy_fighter',4,3],['shuttle',4,4],['medium',8,4],['heavy_combat',16,8],['capital',24,16],['enormous',40,24]]){
  assert.equal(waveformDamage({speed:3,waveSpeed:1,size,profile:ordinary}).damage,base);
  assert.equal(waveformDamage({speed:3,waveSpeed:1,size,profile:f}).damage,resisted);
 }
 assert.equal(waveformDamage({speed:1,size:'light_fighter',profile:ordinary}).damage,1);
 assert.equal(waveformClass({class:'heavy fighter'},'fighter-flight'),'heavy_fighter');
 assert.throws(()=>waveformClass({class:'super-heavy fighter'},'fighter-flight'),/Unreviewed/);
});
test('Table 14 outcome thresholds, cumulative modifiers and damage',()=>{
 for(const [roll,outcome] of [[4,'ride-edge'],[5,'flung'],[8,'flung'],[9,'expelled'],[15,'expelled'],[16,'destroyed']])assert.equal(whirlpoolSingularity({roll,size:'capital',speed:3,profile:ordinary}).outcome,outcome);
 assert.deepEqual(whirlpoolSingularity({roll:10,size:'capital',speed:3,profile:f,agile:true,eliteHelmsman:true}),{adjustedRoll:4,outcome:'ride-edge',sideDamage:18,primaryDamage:0});
 assert.equal(whirlpoolSingularity({roll:16,size:'enormous',speed:1,profile:f}).adjustedRoll,14);
 assert.equal(whirlpoolSingularity({roll:10,size:'light_fighter',speed:5,profile:f,pilotQuality:2}).sideDamage,2);
 assert.equal(whirlpoolSingularity({roll:20,size:'capital',speed:5,profile:ordinary,travellerImmune:true}).outcome,'unaffected');
});
test('whirlpool thrust bands and inward drift boundaries',()=>{
 for(const [range,discount,premium] of [[10,6,24],[11,8,18],[30,8,18],[31,9,15],[50,9,15],[51,12,12]]){
  assert.equal(whirlpoolThrustCost({base:12,range,withSpiral:true}),discount);
  assert.equal(whirlpoolThrustCost({base:12,range,withSpiral:false}),premium);
 }
 const p={q:4,r:0},c={q:0,r:0},dist=x=>Math.max(Math.abs(x.q),Math.abs(x.r),Math.abs(x.q+x.r));
 const cw=whirlpoolStep(p,c),ccw=whirlpoolStep(p,c,{clockwise:false});
 assert.notDeepEqual(cw,ccw);assert.ok(dist(cw)<=4&&dist(ccw)<=4);
 assert.equal(dist(whirlpoolStep(p,c,{inward:true})),3);
 assert.deepEqual(whirlpoolStep({q:51,r:0},c),{q:51,r:0});
});
test('rapids pre-scenario choices, zero-strength case and rounding',()=>{
 assert.deepEqual(validateRapidsResistance({p2:1},['p1','p2']),{p1:2,p2:1});assert.throws(()=>validateRapidsResistance({p3:0},['p1','p2']));
 assert.throws(()=>validateRapidsResistance({p1:3},['p1']));
 assert.deepEqual(rapidsThrustCost({base:5,severity:5,profile:f,withFlow:true}),{strength:3,cost:4});
 assert.deepEqual(rapidsThrustCost({base:5,severity:5,profile:ordinary,withFlow:false}),{strength:5,cost:8});
 assert.deepEqual(rapidsDrift({q:0,r:0},{severity:2,flowDirection:1,profile:f}),{strength:0,to:{q:0,r:0}});
 assert.deepEqual(rapidsDrift({q:0,r:0},{severity:4,flowDirection:1,profile:f,resistanceLevels:0}),{strength:4,to:{q:4,r:0}});
});

test('LCVs use medium ship terrain multipliers without changing hull class',()=>{
 const hull={class:'light_combat'};
 assert.equal(waveformClass(hull),'medium');
 assert.equal(hull.class,'light_combat');
 assert.equal(waveformClass({class:'lcv'}),'medium');
 const size=waveformClass(hull);
 assert.equal(waveformDamage({speed:3,waveSpeed:1,size,profile:hull}).damage,8);
 assert.equal(waveformDamage({speed:3,waveSpeed:1,size,profile:f}).damage,4);
 assert.equal(whirlpoolSingularity({roll:5,size,speed:3,profile:hull}).sideDamage,6);
});
