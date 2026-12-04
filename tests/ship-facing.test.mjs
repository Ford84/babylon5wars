import test from 'node:test';import assert from 'node:assert/strict';
import {advanceHex,movementHeading} from '../shared/movement-rules.mjs';
import {hexWorld,landscapePoint,orbitWorldOffset,DEFAULT_CAMERA_ORBIT,shipFacingOrbit} from '../shared/map-camera.mjs';
import {facingSVGDegrees,facingYawRadians,FACING_NAMES,FACING_OPTIONS,facingLabel,landscapeFacingDegrees} from '../shared/ship-facing.mjs';
test('all six rendered noses point through the edge towards the next movement hex',()=>{
 for(let f=0;f<6;f++){
  const next=advanceHex({q:0,r:0},f),p=hexWorld(next.q,next.r),n=Math.hypot(p.x,p.z),angle=facingSVGDegrees(f)*Math.PI/180;
  assert.ok(Math.abs(Math.sin(angle)-p.x/n)<1e-12);assert.ok(Math.abs(-Math.cos(angle)-p.z/n)<1e-12);
  const yaw=facingYawRadians(f),nose={x:-Math.sin(yaw),z:-Math.cos(yaw)};
  assert.ok(Math.abs(nose.x-p.x/n)<1e-12);assert.ok(Math.abs(nose.z-p.z/n)<1e-12);
 }
 assert.equal(FACING_NAMES.length,6);
});

test('default landscape compass names match all six displayed hex edges, in clockwise order',()=>{
 const expected=[
  {value:1,label:'North East',angle:30},{value:2,label:'East',angle:90},
  {value:3,label:'South East',angle:150},{value:4,label:'South West',angle:210},
  {value:5,label:'West',angle:270},{value:0,label:'North West',angle:330}
 ];
 assert.deepEqual(FACING_OPTIONS,expected.map(({value,label})=>({value,label})));
 const radians=angle=>angle*Math.PI/180;
 for(const {value:f,label,angle} of expected){
  const h=advanceHex({q:0,r:0},f),p=hexWorld(h.q,h.r),screen=landscapePoint(p.x,p.z),len=Math.hypot(screen.x,screen.z);
  assert.equal(facingLabel(f),label);
  assert.equal((landscapeFacingDegrees(f)+360)%360,angle);
  assert.ok(Math.abs(screen.x/len-Math.sin(radians(angle)))<1e-12);
  assert.ok(Math.abs(screen.z/len+Math.cos(radians(angle)))<1e-12);
  // Project the canonical 3D nose onto the reset camera's right and depth axes.
  const yaw=facingYawRadians(f),nose={x:-Math.sin(yaw),z:-Math.cos(yaw)};
  const right=orbitWorldOffset(1,0,DEFAULT_CAMERA_ORBIT.yaw),depth=orbitWorldOffset(0,1,DEFAULT_CAMERA_ORBIT.yaw);
  assert.ok(Math.abs(nose.x*right.x+nose.z*right.z-Math.sin(radians(angle)))<1e-12);
  assert.ok(Math.abs(nose.x*depth.x+nose.z*depth.z+Math.cos(radians(angle)))<1e-12);
  const orbit=shipFacingOrbit(f),behind=orbitWorldOffset(0,1,orbit.yaw);
  assert.ok(Math.abs(behind.x+nose.x)<1e-12&&Math.abs(behind.z+nose.z)<1e-12);
  assert.equal(facingLabel(movementHeading({facing:f,speed:1})),label);
  assert.equal(facingLabel(movementHeading({facing:f,speed:-1})),expected[(expected.findIndex(e=>e.value===f)+3)%6].label);
 }
 assert.equal(facingLabel(movementHeading({facing:1,motionFacing:2,speed:1})),'East');
});
