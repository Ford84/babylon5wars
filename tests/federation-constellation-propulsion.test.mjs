import test from 'node:test';
import assert from 'node:assert/strict';
import {federationConstellationPropulsionHull} from '../shared/federation-constellation-propulsion.mjs';
import {turnChartDivisor,turnCostAtSpeed,vorchanTurnDelayAtSpeed} from '../shared/staged-movement.mjs';
import {speedThrustCost} from '../shared/movement-rules.mjs';
import {impulseEmergency} from '../shared/impulse-drive.mjs';
import {initialWarpDrive,declareWarp,disableWarpEngine,resolveWarpDeparture,updateWarpEngines} from '../shared/warp-drive.mjs';
const h=federationConstellationPropulsionHull();
test('Federation original movement and nominal engine power',()=>{
 for(let speed=-60;speed<=60;speed++){
  assert.equal(turnCostAtSpeed(speed,h.turnCost,turnChartDivisor(h,'turnCost',2)),Math.max(1,Math.ceil(Math.abs(speed)*2/3)));
  assert.equal(vorchanTurnDelayAtSpeed(speed,h.turnDelay,turnChartDivisor(h,'turnDelay',3)),Math.ceil(Math.abs(speed)*2/3));
  for(const change of [-2,2])assert.equal(speedThrustCost({speed,change,accelCost:h.accelerationCost,decelCost:h.decelerationCost}),6);
 }
 const engine=h.scs.systems.find(s=>s.id==='engine');
 assert.equal(engine.powerRequired,engine.iconValue*h.engineEfficiency.power);
 assert.equal(h.extraPower,0);assert.equal(h.jumpDelay,undefined);
});
test('all three original impulse thrusters must be destroyed',()=>{
 const tracks=Object.fromEntries(h.impulseDrive.thrusterIds.map(id=>[id,{marked:9}]));
 const trial={condition:{damage:{tracks}}};
 tracks.aft_thrust_3.marked=8;assert.equal(impulseEmergency(h,trial),false);
 tracks.aft_thrust_3.marked=9;assert.equal(impulseEmergency(h,trial),true);
});
test('original warp delay and independent nacelle damage',()=>{
 const engines=h.scs.systems.filter(s=>s.kind==='warp-engine');
 assert.deepEqual(engines.map(e=>e.boxes),[26,26,26,26]);
 const initial=initialWarpDrive({delay:h.warpDrive.delay,readyTurn:1,engines});
 const damaged=updateWarpEngines(initial,{turn:1,marked:{warp_1:26}});
 assert.equal(damaged.readyTurn,3);
 const disabled=disableWarpEngine(initial,{id:'warp_2',turn:1});
 const declared=declareWarp(disabled,{turn:2,phase:'turn-start',authorized:true});
 const result=resolveWarpDeparture(declared,{turn:2,rolls:{warp_1:100,warp_3:100,warp_4:100}});
 assert.equal(result.departed,true);assert.equal(result.checks.length,3);
 assert.equal(initial.delay,5);
});
