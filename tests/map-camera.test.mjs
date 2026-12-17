import test from 'node:test';
import assert from 'node:assert/strict';
import {mapCameraTarget,hexWorld,landscapeMapBounds,landscapeCameraScale,landscapePoint,landscapeWorldOffset,DEFAULT_CAMERA_ORBIT,dragCameraOrbit,orbitWorldOffset,orbitCameraScale,orbitCameraPosition,cameraTargetHeight,shipFacingOrbit,landscapeBoardFrame,zoomMapView,releaseMapFocus,MAP_ZOOM_LIMITS} from '../shared/map-camera.mjs';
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

test('same-hex pods stack vertically in stable order and retain their original hex',()=>{
 const pods=Array.from({length:6},(_,i)=>({id:'pod-'+i,kind:'shuttle',q:4,r:5}));
 const entries=mapUnitLayout(pods,20,32);
 for(const [i,a] of entries.entries()){
  assert.deepEqual(a.anchor,hexWorld(4,5));
  assert.deepEqual({x:a.x,z:a.z},a.anchor);
  assert.equal(a.unit,pods[i]);
  assert.equal(a.shared,true);
  assert.equal(a.stackIndex,i);
  if(i)assert.ok(a.stackHeight>entries[i-1].stackHeight);
 }
 assert.deepEqual(mapUnitLayout([...pods].reverse(),20,32).reverse(),entries);
});

test('a ship sits below its pods and markers stay anchored',()=>{
 const ship={id:'warship',q:4,r:5},pod={id:'pod',kind:'shuttle',q:4,r:5};
 const marker={id:'missile',kind:'ballistic-marker',q:4,r:5};
 const [a,b,c]=mapUnitLayout([ship,pod,marker,{id:'outside',q:-1,r:5}],20,32);
 assert.deepEqual({x:a.x,z:a.z},a.anchor);
 assert.deepEqual({x:b.x,z:b.z},a.anchor);
 assert.equal(a.stackHeight,0);
 assert.ok(b.stackHeight> a.stackHeight);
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
 assert.equal(dragCameraOrbit(original,0,-1000).elevation,0);
 assert.ok(Math.abs(dragCameraOrbit(original,360/.35,0).yaw)<1e-9);
 const centre={x:0,z:0},scale=300,p=orbitCameraPosition(centre,scale,original),expected=landscapeWorldOffset(0,scale*.65);
 assert.ok(Math.abs(p.x-expected.x)<1e-9&&Math.abs(p.z-expected.z)<1e-9&&Math.abs(p.y-scale*1.3)<1e-9);
 assert.deepEqual(original,{yaw:0,elevation:Math.atan2(2,1)*180/Math.PI});
});
test('orbit framing fits all corners at any permitted viewing angle and zoom',()=>{
 for(const [cols,rows] of [[20,32],[40,64],[80,128]])for(const yaw of [-180,-90,-45,0,37,90,179])for(const elevation of [0,15,45,88]){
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

import {MAP_PRESETS,boardContains,boardHexAt,boardHexes,boardCentre} from '../shared/battle-setup.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';
test('rectangular boards preserve the hex lattice, cell count, near-vertical staggered edges and legacy bounds',()=>{
 for(const name of ['standard','outer','inner']){
  const old=MAP_PRESETS[name],map=MAP_PRESETS[name+'-rect'],cells=[...boardHexes(map)],frame=landscapeBoardFrame(map),oldFrame=landscapeBoardFrame(old);
  assert.equal(cells.length,map.columns*map.rows);
  assert.equal(new Set(cells.map(p=>p.q+','+p.r)).size,cells.length);
  assert.ok(cells.every(p=>boardContains(map,p)));
  assert.ok(frame.width<oldFrame.width);
  const project=p=>{const h=hexWorld(p.q,p.r);return landscapePoint(h.x,h.z);};
  const edge=Array.from({length:map.columns},(_,q)=>project(boardHexAt(map,q,0)).x);
  assert.ok(Math.max(...edge)-Math.min(...edge)<=Math.sqrt(3)*6+1e-8);
  for(let q=0;q<map.columns;q++){
   const a=boardHexAt(map,q,0),b=boardHexAt(map,q,map.rows-1);
   assert.equal(boardContains(map,{q,r:a.r-1}),false);
   assert.equal(boardContains(map,{q,r:b.r+1}),false);
   assert.equal(boardContains(old,{q,r:0}),true);
   const p=project(a);
   for(let f=0;f<6;f++){const n=project(advanceHex(a,f));assert.ok(Math.abs(Math.hypot(n.x-p.x,n.z-p.z)-Math.sqrt(3)*12)<1e-8);}
  }
  const c=boardCentre(map),centre=hexWorld(c.q,c.r),bounds=landscapeMapBounds(map.columns,map.rows,16/9,map.shape);
  const o=landscapePoint(centre.x,centre.z);
  for(const p of cells){const v=project(p);assert.ok(Math.abs(v.x-o.x)+12<=bounds.width/2);assert.ok(Math.abs(v.z-o.z)+12<=bounds.height/2);}
  const edgeShip={...boardHexAt(map,0,map.rows-1),id:'edge'};
  assert.equal(mapUnitLayout([edgeShip],map.columns,map.rows,map.shape).length,1);
  assert.deepEqual(mapCameraTarget({...view,focusId:'edge'},[edgeShip],map.columns,map.rows,map.shape),hexWorld(edgeShip.q,edgeShip.r));
 }
});
test('zero elevation is genuinely horizontal and selected ship facing aligns the line of sight',()=>{
 const centre={x:17,z:29};
 for(let f=0;f<6;f++){
  const orbit=shipFacingOrbit(f),p=orbitCameraPosition(centre,100,orbit,1200);
  assert.equal(orbit.elevation,0);assert.equal(p.y,cameraTargetHeight(orbit));
  const n=advanceHex({q:0,r:0},f),v=hexWorld(n.q,n.r),dx=centre.x-p.x,dz=centre.z-p.z;
  assert.ok(Math.abs(dx*v.z-dz*v.x)<1e-7);assert.ok(dx*v.x+dz*v.z>0);
  assert.ok(Math.hypot(dx,dz)>=1199.99);
 }
});

import {isMapLongPress} from '../src/map-scs-gesture.mjs';
test('ship sheet long press requires a stationary touch and at least 500 ms',()=>{
 const press={pointerType:'touch',startedAt:100,startX:30,startY:40,moved:false};
 assert.equal(isMapLongPress(press,30,40,599),false);
 assert.equal(isMapLongPress(press,32,41,600),true);
 assert.equal(isMapLongPress(press,35,40,900),false);
 assert.equal(isMapLongPress({...press,moved:true},30,40,900),false);
 assert.equal(isMapLongPress({...press,pointerType:'mouse'},30,40,900),false);
 assert.equal(isMapLongPress(null,30,40,900),false);
});

test('3D zoom spans .05 to 120 and never implicitly locks selection',()=>{const v={...view,focusId:null};assert.equal(zoomMapView(v,.0001).zoom,MAP_ZOOM_LIMITS.min);assert.equal(zoomMapView(v,1000).zoom,MAP_ZOOM_LIMITS.max);assert.equal(zoomMapView(v,2).focusId,null);assert.equal(zoomMapView(view,2).focusId,'a');});
test('releasing focus preserves camera target and stops following moving ship',()=>{const free=releaseMapFocus(view,ships,20,32);assert.equal(free.focusId,null);const a=mapCameraTarget(free,ships,20,32),b=mapCameraTarget(view,ships,20,32);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<1e-8);assert.deepEqual(mapCameraTarget(free,[{id:'a',q:8,r:8}],20,32),a);});
