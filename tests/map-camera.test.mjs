import test from 'node:test';
import assert from 'node:assert/strict';
import {mapCameraTarget,hexWorld,landscapeMapBounds,landscapeCameraScale} from '../shared/map-camera.mjs';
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
 for(const [columns,rows] of [[20,32],[40,64],[80,128]]){
  const bounds=landscapeMapBounds(columns,rows),far=hexWorld(columns-1,rows-1),centre=hexWorld((columns-1)/2,(rows-1)/2);
  assert.ok(Math.abs(bounds.width/bounds.height-16/9)<1e-10);
  assert.ok(bounds.width/2>=far.x-centre.x+12);
  assert.ok(bounds.height/2>=far.z-centre.z+12);
  for(const aspect of [1,16/9,2]){
   const scale=landscapeCameraScale(columns,rows,aspect);
   assert.ok(scale*aspect/2>=far.x-centre.x+12);
   assert.ok(scale/2>=(far.z-centre.z+12)*2/Math.sqrt(5));
   assert.equal(landscapeCameraScale(columns,rows,aspect,4),scale/4);
  }
 }
});
