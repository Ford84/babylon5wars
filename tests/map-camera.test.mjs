import test from 'node:test';
import assert from 'node:assert/strict';
import {mapCameraTarget,hexWorld,landscapeMapBounds,landscapeCameraScale,landscapePoint,landscapeWorldOffset,DEFAULT_CAMERA_ORBIT,dragCameraOrbit,orbitWorldOffset,orbitCameraScale,orbitCameraPosition} from '../shared/map-camera.mjs';
const ships=[{id:'a',q:3,r:10},{id:'b',q:18,r:28}];
const view={zoom:4,focusId:'a',panX:0,panZ:0};
test('camera focus follows the chosen ship as it moves and supports pan offsets',()=>{
 assert.deepEqual(mapCameraTarget(view,ships,20,32),hexWorld(3,10));
 assert.deepEqual(mapCameraTarget({...view,focusId:'b'},ships,20,32),hexWorld(18,28));
 assert.deepEqual(mapCameraTarget(view,[{id:'a',q:4,r:9}],20,32),hexWorld(4,9));
 const p=hexWorld(3,10);assert.deepEqual(mapCameraTarget({...view,panX:25,panZ:-12},ships,20,32),{x:p.x+25,z:p.z-12});
});
test('whole-map reset and absent or off-board ships fall back to board centre',()=>{
 for(const focusId of [null,'missing','out'])assert.deepEqual(mapCameraTarget({...view,focusId},[...ships,{id:'out',q:99,r:99}],20,32),hexWorld(9.5,15.5));
});

import {mapUnitLayout} from '../shared/map-unit-layout.mjs';

test('same-hex pod tokens separate at full spacing and retain their original hex',()=>{
 const pods=Array.from({length:6},(_,i)=>({id:'pod-'+i,kind:'shuttle',q:4,r:5}));
 const entries=mapUnitLayout(pods,20,32);
 for(const [i,a] of entries.entries()){
  assert.deepEqual(a.anchor,hexWorld(4,5));
  assert.equal(a.unit,pods[i]);
  assert.equal(a.shared,true);
  for(const b of entries.slice(i+1))assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=16-1e-9);
 }
 assert.deepEqual(mapUnitLayout([...pods].reverse(),20,32).reverse(),entries);
});

test('a ship stays at the hex centre while its pods spread around it; markers stay anchored',()=>{
 const ship={id:'warship',q:4,r:5},pod={id:'pod',kind:'shuttle',q:4,r:5};
 const marker={id:'missile',kind:'ballistic-marker',q:4,r:5};
 const [a,b,c]=mapUnitLayout([ship,pod,marker,{id:'outside',q:-1,r:5}],20,32);
 assert.deepEqual({x:a.x,z:a.z},a.anchor);
 assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=21);
 assert.deepEqual({x:c.x,z:c.z},c.anchor);
 assert.equal(c.shared,false);
});

test('landscape framing contains every original map preset without stretching coordinates',()=>{
 const project=(q,r)=>{const p=hexWorld(q,r);return landscapePoint(p.x,p.z);};
 for(const [columns,rows] of [[20,32],[40,64],[80,128]]){
  const bounds=landscapeMapBounds(columns,rows),centre=project((columns-1)/2,(rows-1)/2),end=project(0,rows-1);
  assert.ok(Math.abs(end.z)<1e-9,'Long board axis must be horizontal');
  assert.ok(Math.abs(bounds.width/bounds.height-16/9)<1e-10);
  for(const q of [0,columns-1])for(const r of [0,rows-1]){
   const p=project(q,r),x=Math.abs(p.x-centre.x)+12,z=Math.abs(p.z-centre.z)+12;
   assert.ok(bounds.width/2>=x);assert.ok(bounds.height/2>=z);
   for(const aspect of [1,16/9,2]){
    const scale=landscapeCameraScale(columns,rows,aspect);
    assert.ok(scale*aspect/2>=x);
    assert.ok(scale/2>=z*2/Math.sqrt(5));
    assert.equal(landscapeCameraScale(columns,rows,aspect,4),scale/4);
   }
  }
 }
});
test('landscape rotation preserves distance and screen pan converts back into world coordinates',()=>{
 for(const [x,z] of [[1,0],[0,1],[-23,45],[110,-59]]){
  const p=landscapePoint(x,z),world=landscapeWorldOffset(p.x,p.z);
  assert.ok(Math.abs(Math.hypot(p.x,p.z)-Math.hypot(x,z))<1e-9);
  assert.ok(Math.abs(world.x-x)<1e-9&&Math.abs(world.z-z)<1e-9);
 }
});

test('camera orbit drag wraps azimuth, clamps elevation and preserves default reset geometry',()=>{
 const original=DEFAULT_CAMERA_ORBIT,changed=dragCameraOrbit(original,120,-100);
 assert.equal(changed.yaw,-42);assert.ok(changed.elevation<original.elevation);
 assert.equal(dragCameraOrbit(original,0,1000).elevation,88);
 assert.equal(dragCameraOrbit(original,0,-1000).elevation,15);
 assert.ok(Math.abs(dragCameraOrbit(original,360/.35,0).yaw)<1e-9);
 const centre={x:0,z:0},scale=300,p=orbitCameraPosition(centre,scale,original),expected=landscapeWorldOffset(0,scale*.65);
 assert.ok(Math.abs(p.x-expected.x)<1e-9&&Math.abs(p.z-expected.z)<1e-9&&Math.abs(p.y-scale*1.3)<1e-9);
 assert.deepEqual(original,{yaw:0,elevation:Math.atan2(2,1)*180/Math.PI});
});
test('orbit framing fits all corners at any permitted viewing angle and zoom',()=>{
 for(const [cols,rows] of [[20,32],[40,64],[80,128]])for(const yaw of [-180,-90,-45,0,37,90,179])for(const elevation of [15,45,88]){
  const orbit={yaw,elevation},aspect=16/9,scale=orbitCameraScale(cols,rows,aspect,1,orbit),centre=hexWorld((cols-1)/2,(rows-1)/2);
  const right=orbitWorldOffset(1,0,yaw),depth=orbitWorldOffset(0,1,yaw),position=orbitCameraPosition(centre,scale,orbit);
  assert.ok(position.y>0);
  for(const q of [0,cols-1])for(const r of [0,rows-1]){
   const p=hexWorld(q,r),x=p.x-centre.x,z=p.z-centre.z;
   assert.ok(Math.abs(x*right.x+z*right.z)+12<=scale*aspect/2);
   assert.ok((Math.abs(x*depth.x+z*depth.z)+12)*Math.sin(elevation*Math.PI/180)<=scale/2);
  }
  assert.equal(orbitCameraScale(cols,rows,aspect,4,orbit),scale/4);
 }
});
