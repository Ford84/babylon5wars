import test from 'node:test';
import assert from 'node:assert/strict';
import {shipMapDirections,shipMapIndicatorAngles,MAP_FACING_COLOUR,MAP_TRAVEL_COLOUR} from '../shared/ship-map-indicators.mjs';
import {advanceHex,movementHeading} from '../shared/movement-rules.mjs';
import {hexWorld} from '../shared/map-camera.mjs';

test('facing is always shown; travel appears only when a known heading differs',()=>{
 assert.deepEqual(shipMapDirections({facing:2,public_state:{travelFacing:2}}),[{kind:'facing',direction:2,colour:MAP_FACING_COLOUR}]);
 assert.deepEqual(shipMapDirections({facing:2,public_state:{travelFacing:5}}),[
  {kind:'facing',direction:2,colour:MAP_FACING_COLOUR},{kind:'travel',direction:5,colour:MAP_TRAVEL_COLOUR}
 ]);
 assert.equal(shipMapDirections({facing:1,public_state:{travelFacing:null}}).length,1);
 assert.deepEqual(shipMapDirections({kind:'jump-point',facing:1}),[]);
 assert.deepEqual(shipMapDirections({kind:'ballistic-marker',facing:1}),[]);
 assert.deepEqual(shipMapDirections({}),[]);
});
test('3D arrow yaw follows all six hex directions, including reverse travel',()=>{
 for(let facing=0;facing<6;facing++){
  const p=advanceHex({q:0,r:0},facing),v=hexWorld(p.q,p.r),yaw=shipMapIndicatorAngles(facing).yaw;
  const len=Math.hypot(v.x,v.z);
  assert.ok(Math.abs(-Math.sin(yaw)-v.x/len)<1e-9);
  assert.ok(Math.abs(-Math.cos(yaw)-v.z/len)<1e-9);
  const travelFacing=movementHeading({facing,speed:-2});
  assert.equal(shipMapDirections({facing,public_state:{travelFacing}})[1].direction,(facing+3)%6);
 }
 assert.throws(()=>shipMapIndicatorAngles(6));
});
