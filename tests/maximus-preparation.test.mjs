import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareShipData,prepareShip} from '../scripts/import-ship.mjs';
import {createHullRegistry,HULL_PROFILES} from '../shared/hull-registry.mjs';
import {advancedTurnPlan,applyAdvancedTurn,applyAgileOrientation,orientationEffects,validateSpeedThrusters,speedThrusterSection,skinDanceEligibility} from '../shared/advanced-movement.mjs';
import {thrusterGroupsForSystems} from '../shared/manoeuvre-thrusters.mjs';
import {guardianMounts} from '../shared/guardian-array.mjs';
import {turnCostAtSpeed,vorchanTurnDelayAtSpeed} from '../shared/staged-movement.mjs';
const draft=JSON.parse(readFileSync(new URL('../ship-imports/maximus/ship.json',import.meta.url)));
const existing=HULL_PROFILES.filter(h=>h.id!==draft.id);
const hull=prepareShipData(draft,existing);
const registry=createHullRegistry([...existing,hull]);
const state={facing:0,motionFacing:0,speed:6,thrustSpent:0,moved:0,remaining:6,turnDelayRemaining:0,history:[],started:false};
test('Maximus stages through the real data importer without bypassing final asset gate',()=>{
 assert.equal(hull.verification.valid,true);
 assert.equal(hull.verification.systemCount,19);
 assert.equal(hull.verification.damageBoxCount,189);
 assert.equal(hull.verification.mountCount,7);
 assert.equal(hull.selectable,false);
 assert.equal(hull.automaticCombatReady,false);
 assert.equal(hull.combatPoints,475);
 assert.equal(hull.initiativeBonus,12);
 assert.deepEqual(hull.scs.sections,['primary']);
 assert.equal(hull.scs.systems.find(s=>s.id==='primary_structure').boxes,45);
 assert.equal(registry.profile(hull.id),hull);
 assert.equal(registry.weapon(hull.id,'guardian_7').intercept,-3);
 assert.equal(guardianMounts(hull).length,3);
 const legacy=JSON.parse(readFileSync(new URL('../ship-imports/maximus/ship.source.v1.json',import.meta.url)));
 assert.throws(()=>prepareShip({...legacy,modelUrl:null},existing),/Expected textured GLB/);
 assert.throws(()=>prepareShipData({...legacy,selectable:true},existing),/remain disabled/);
 assert.throws(()=>prepareShip({...draft,modelUrl:null},existing),/ship\.modelUrl/);
 assert.throws(()=>prepareShipData({...draft,selectable:true},existing),/ship\.selectable/);
});
test('Maximus printed turn charts are used for every printed speed and extend correctly',()=>{
 for(let speed=1;speed<=12;speed++){
  assert.equal(turnCostAtSpeed(speed,hull.turnCost,hull.turnCostDivisor),Math.ceil(speed/2));
  assert.equal(vorchanTurnDelayAtSpeed(speed,hull.turnDelay,hull.turnDelayDivisor),Math.ceil(2*speed/3));
  const p=advancedTurnPlan({...state,speed},{direction:1},hull);
  assert.equal(p.cost,Math.ceil(speed/2));assert.equal(p.delay,Math.ceil(2*speed/3));
 }
 const p=advancedTurnPlan({...state,speed:13},{direction:1},hull);assert.equal(p.cost,7);assert.equal(p.delay,9);
});
test('Maximus snap turns cost 6 or 9 thrust at speed 6 and have a four hex delay',()=>{
 for(const steps of [1,2,3]){const p=advancedTurnPlan(state,{direction:1,steps},hull);assert.equal(p.cost,3*steps);assert.equal(p.delay,4);}
 assert.equal(advancedTurnPlan(state,{direction:1,steps:2,shortenBy:3},hull).cost,9);
 assert.throws(()=>applyAdvancedTurn(state,{direction:1,steps:3},hull,8),/Insufficient thrust/);
});
test('Maximus immediate pivots preserve direction of travel and alignment costs the normal turn',()=>{
 const p=applyAgileOrientation(state,{type:'agile-pivot',direction:1,steps:2,thrusterPair:'forward-port'},hull,1,10);
 assert.deepEqual([p.facing,p.motionFacing,p.thrustSpent,p.pivotActive],[2,0,4,true]);
 const aligned=applyAdvancedTurn(p,{direction:1,steps:2},hull,10);
 assert.deepEqual([aligned.facing,aligned.motionFacing,aligned.thrustSpent,aligned.pivotActive,aligned.turnDelayRemaining],[2,2,7,false,4]);
 assert.throws(()=>advancedTurnPlan(p,{direction:-1,steps:1},hull),/Agile turn/);
 assert.throws(()=>applyAgileOrientation(p,{type:'agile-pivot',direction:1,steps:2,thrusterPair:'forward-port'},hull,1,10),/maximum 180/);
 assert.throws(()=>speedThrusterSection(p,1,hull),/Conventional pivoted/);
 const r=applyAgileOrientation(p,{type:'agile-roll'},hull,1,10);
 assert.equal(r.rolled,true);assert.equal(r.thrustSpent,6);assert.equal(orientationEffects(r,1).fireModifier,-6);
 assert.equal(orientationEffects(r,2).fireModifier,0);
});
test('Maximus six physical thrusters use the right manoeuvre groups, not damage chart sections',()=>{
 const groups=thrusterGroupsForSystems(registry.systems(hull.id));
 assert.deepEqual(groups,{aft:['aft_port_thrust','aft_starboard_thrust'],forward:['forward_port_thrust','forward_starboard_thrust'],port:['port_thrust'],starboard:['starboard_thrust']});
 assert.deepEqual(registry.thrusters(hull.id),{forward_port_thrust:3,forward_starboard_thrust:3,port_thrust:4,starboard_thrust:4,aft_port_thrust:5,aft_starboard_thrust:5});
 assert.equal(validateSpeedThrusters({state,change:2,accelCost:hull.accelerationCost,allocation:{aft_port_thrust:2,aft_starboard_thrust:2},groups}).cost,4);
 assert.throws(()=>validateSpeedThrusters({state,change:2,accelCost:hull.accelerationCost,allocation:{port_thrust:4},groups}),/Ineligible/);
 assert.deepEqual(hull.hitCharts.primary[0],[1,7,'side_thrust']);
});
test('Maximus is eligible for skin dancing only under shared rules',()=>{
 const dancer={...hull,...state,q:3,r:4,remaining:0};
 const target={class:'enormous',speed:5,facing:0,motionFacing:0,q:3,r:4,movementComplete:true};
 assert.equal(skinDanceEligibility({dancer,target}).eligible,true);
 assert.equal(skinDanceEligibility({dancer,target:{...target,class:'capital'}}).eligible,false);
});
