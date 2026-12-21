import test from 'node:test';
import assert from 'node:assert/strict';
import {constellationTestHull} from '../shared/confederation-constellation-test.mjs';
import {turnChartDivisor,turnCostAtSpeed,vorchanTurnDelayAtSpeed} from '../shared/staged-movement.mjs';
import {speedThrustCost} from '../shared/movement-rules.mjs';
import {impulseEmergency} from '../shared/impulse-drive.mjs';
import {initialWarpDrive,declareWarp,disableWarpEngine,resolveWarpDeparture} from '../shared/warp-drive.mjs';

const h=constellationTestHull();
test('Constellation ratios hold beyond the chart in both directions',()=>{
 for(const speed of [-17,-12,-1,1,12,17]){
  assert.equal(turnCostAtSpeed(speed,h.turnCost,turnChartDivisor(h,'turnCost',2)),Math.ceil(Math.abs(speed)/4));
  assert.equal(vorchanTurnDelayAtSpeed(speed,h.turnDelay,turnChartDivisor(h,'turnDelay',3)),Math.ceil(Math.abs(speed)/2));
  for(const change of [-2,2])assert.equal(speedThrustCost({speed,change,accelCost:h.accelerationCost,decelCost:h.decelerationCost}),4);
 }
});
test('both 12-rated aft thrusters must be lost for impulse emergency',()=>{
 const drives=h.scs.systems.filter(s=>s.kind==='thruster');
 assert.deepEqual(drives.map(s=>[s.iconValue,s.boxes]),[[12,20],[12,20]]);
 const tracks={aft_thrust_1:{marked:20},aft_thrust_2:{marked:19}};
 const trial={condition:{damage:{tracks}}};
 assert.equal(impulseEmergency(h,trial),false);
 tracks.aft_thrust_2.marked++;
 assert.equal(impulseEmergency(h,trial),true);
});
test('Constellation disabled nacelle is omitted independently of jump recharge',()=>{
 const engines=h.scs.systems.filter(s=>s.kind==='warp-engine');
 assert.deepEqual(engines.map(e=>e.boxes),[45,45,45,45]);
 const initial=initialWarpDrive({delay:h.warpDrive.delay,readyTurn:1,engines});
 const drive=disableWarpEngine(initial,{id:'warp_2',turn:1});
 const declared=declareWarp(drive,{turn:2,phase:'turn-start',authorized:true});
 const result=resolveWarpDeparture(declared,{turn:2,rolls:{warp_1:100,warp_3:100,warp_4:100}});
 assert.equal(result.departed,true);
 assert.equal(result.checks.length,3);
 assert.deepEqual([drive.delay,h.jumpDelay],[5,24]);
});
