import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {createMeteorSwarmTracks,sampleMeteorTrack,createMeteorSwarmObject,METEOR_SWARM_LIBRARY,METEOR_SWARM_PERIOD_SECONDS,METEOR_SWARM_LIMIT,METEOR_DETAIL_LIMIT,meteorDetailAllocations,METEOR_SOURCE_MODEL,LEGACY_METEOR_LIBRARY,createMeteorParticleSwarm,METEOR_PARTICLE_PERIOD_SECONDS} from '../src/meteor-swarm-object.js';
const library=(sceneCount=1)=>{
 const root=new THREE.Group(),geometry=new THREE.BoxGeometry(1,1,1),material=new THREE.MeshStandardMaterial();
 for(let i=0;i<sceneCount;i++){const scene=new THREE.Group(),mesh=new THREE.Mesh(geometry,material);scene.add(mesh);root.add(scene);}
 return {root,geometry,material};
};
function snapshot(object){return object.root.children.map(m=>Array.from(m.instanceMatrix.array));}
test('meteor swarm uses the dedicated asset, retains the diagnostic asteroid library and deterministic stream tracks',()=>{
 const metadata=JSON.parse(readFileSync(new URL('../public/models/terrain/asteroid-rocks.json',import.meta.url),'utf8'));
 assert.equal(LEGACY_METEOR_LIBRARY.url,'/models/terrain/asteroid-rocks.glb.gz');assert.equal(METEOR_SWARM_LIBRARY.url,'/models/terrain/meteor-rock.glb');assert.equal(METEOR_SWARM_LIBRARY.sceneLibrary,true);assert.equal(metadata.models.length,10);
 const tracks=createMeteorSwarmTracks({count:60,heading:0,seed:9,length:20,width:16,height:6});
 assert.deepEqual(tracks,createMeteorSwarmTracks({count:60,heading:0,seed:9,length:20,width:16,height:6}));
 assert.notDeepEqual(tracks,createMeteorSwarmTracks({count:60,heading:0,seed:10,length:20,width:16,height:6}));
 assert.equal(new Set(tracks.map(t=>t.scene)).size,10);
 for(const t of tracks){assert.equal(t.start[0],-10);assert.equal(t.end[0],10);assert.equal(t.start[2],t.end[2]);assert.ok(Math.abs(t.start[2])<=8&&Math.abs(t.start[1])<=3);assert.ok(t.radius>=.18&&t.radius<.74);}
 assert.throws(()=>createMeteorSwarmTracks({count:METEOR_SWARM_LIMIT+1}),/Invalid/);
});
test('individual meteors drift, tumble and shrink before seamless recycling',()=>{
 const t={...createMeteorSwarmTracks({count:1,heading:0})[0],phase:0,cycles:1};
 const period=METEOR_SWARM_PERIOD_SECONDS;
 const a=sampleMeteorTrack(t,period*.25),b=sampleMeteorTrack(t,period*.5);
 assert.ok(b.position[0]>a.position[0]);assert.notDeepEqual(a.rotation,b.rotation);
 assert.equal(sampleMeteorTrack(t,0).scale,0);assert.ok(sampleMeteorTrack(t,period*.99999).scale<.001);
 assert.deepEqual(sampleMeteorTrack(t,0),sampleMeteorTrack(t,period));
});
test('diagnostic baseline retains historical variant and proxy budgets',()=>{
 const source=library(10),tracks=createMeteorSwarmTracks({count:600});
 const swarm=createMeteorSwarmObject({source:source.root,tracks,legacyVariants:true});
 assert.equal(swarm.rockCount,600);assert.equal(swarm.detailCount,METEOR_DETAIL_LIMIT);assert.equal(swarm.proxyCount,600-METEOR_DETAIL_LIMIT);
 assert.equal(swarm.root.children.reduce((n,m)=>n+m.count,0),600);
 assert.equal(swarm.root.children.length,11);
 const initial=snapshot(swarm);swarm.update(3);assert.notDeepEqual(snapshot(swarm),initial);
 swarm.update(METEOR_SWARM_PERIOD_SECONDS-3);assert.deepEqual(snapshot(swarm),initial);
 swarm.dispose();source.geometry.dispose();source.material.dispose();
});
test('source transforms are preserved, shared resources retained, and fallback disposed exactly once',()=>{
 const source=library();source.root.position.set(4,5,6);source.root.children[METEOR_SOURCE_MODEL.scene].children[0].position.set(.2,.3,.4);
 const track={...createMeteorSwarmTracks({count:1})[0],phase:.5,rotation:[0,0,0],radius:.5};
 const swarm=createMeteorSwarmObject({source:source.root,tracks:[track]});
 const m=new THREE.Matrix4();swarm.root.children[0].getMatrixAt(0,m);
 const pos=new THREE.Vector3().setFromMatrixPosition(m),expected=sampleMeteorTrack(track,0).position;
 assert.ok(pos.distanceTo(new THREE.Vector3(...expected).add(new THREE.Vector3(.1,.15,.2)))<1e-6);
 let shared=0;source.geometry.addEventListener('dispose',()=>shared++);source.material.addEventListener('dispose',()=>shared++);
 swarm.dispose();assert.equal(shared,0);assert.equal(source.root.children.length,1);
 const fallback=createMeteorSwarmObject({tracks:createMeteorSwarmTracks({count:60})});
 assert.equal(fallback.detailCount,0);assert.equal(fallback.proxyCount,60);assert.equal(fallback.root.children.length,1);
 let freed=0;for(const r of [fallback.root.children[0],fallback.root.children[0].geometry,fallback.root.children[0].material])r.addEventListener('dispose',()=>freed++);
 const scene=new THREE.Scene();scene.add(fallback.root);fallback.dispose();fallback.dispose();fallback.update(2);
 assert.equal(freed,3);assert.equal(scene.children.length,0);source.geometry.dispose();source.material.dispose();
});
test('invalid tracks fail before allocating render resources and empty swarm is harmless',()=>{
 assert.throws(()=>createMeteorSwarmObject({tracks:[{scene:0}]}),/Invalid/);
 const swarm=createMeteorSwarmObject({tracks:[]});assert.equal(swarm.rockCount,0);assert.equal(swarm.root.children.length,0);swarm.update(1);swarm.dispose();
});

import {meteorSwarmPlan,meteorSwarmBudget} from '../shared/terrain-meteor-swarm.mjs';
import {MAP_PRESETS,boardHexes} from '../shared/battle-setup.mjs';
import {hexWorld} from '../shared/map-camera.mjs';
// Independent half-plane test for a pointy-top axial hex.
function inHex(x,z,cell){const p=hexWorld(cell.q,cell.r),dx=x-p.x,dz=z-p.z;return [dx,.5*dx+Math.sqrt(3)/2*dz,-.5*dx+Math.sqrt(3)/2*dz].every(v=>Math.abs(v)<=Math.sqrt(3)*6+1e-8);}
test('meteor plan deduplicates overlaps, separates clusters, excludes off-map cells and is deterministic',()=>{
 const map=MAP_PRESETS.standard,h={type:'meteor-swarm',hexes:[{q:3,r:4},{q:4,r:4},{q:5,r:4},{q:5,r:5},{q:8,r:8},{q:999,r:999}]},b={type:'meteor-swarm',hexes:[{q:3,r:4}]};
 const p=meteorSwarmPlan(map,[h,b,{type:'asteroid',hexes:[{q:6,r:5}]}]);
 assert.equal(p.hexCount,5);assert.equal(p.clusterCount,2);assert.equal(p.tracks.length,meteorSwarmBudget(4)+meteorSwarmBudget(1));
 assert.deepEqual(p,meteorSwarmPlan(map,[b,{...h,hexes:[...h.hexes].reverse()}]));
 assert.ok(p.tracks.some(t=>Math.hypot(t.end[0]-t.start[0],t.end[2]-t.start[2])>20),'connected tracks cross internal hex boundaries');
 for(const t of p.tracks)for(let i=0;i<=40;i++){const f=i/40,x=t.start[0]+f*(t.end[0]-t.start[0]),z=t.start[2]+f*(t.end[2]-t.start[2]);assert.ok(h.hexes.some(c=>inHex(x,z,c)),'track must stay within occupied hexes');}
 assert.equal(meteorSwarmPlan(map,[]).tracks.length,0);
});
test('irregular and holed footprints never bridge unoccupied space',()=>{
 const cells=[{q:4,r:4},{q:4,r:5},{q:5,r:5},{q:6,r:4},{q:6,r:3},{q:5,r:3}];
 const p=meteorSwarmPlan(MAP_PRESETS.standard,[{type:'meteor-swarm',hexes:cells}]);
 for(const t of p.tracks)for(let i=0;i<=80;i++){
  const f=i/80,x=t.start[0]+f*(t.end[0]-t.start[0]),z=t.start[2]+f*(t.end[2]-t.start[2]);
  for(let angle=0;angle<Math.PI*2;angle+=Math.PI/6)assert.ok(cells.some(c=>inHex(x+Math.cos(angle)*t.radius,z+Math.sin(angle)*t.radius,c)),'full rock radius stays inside swarm');
 }
});
test('meteor density falls per hex, and a full board or many isolated swarms share one global cap',()=>{
 assert.equal(meteorSwarmBudget(1),60);assert.equal(meteorSwarmBudget(4),120);assert.equal(meteorSwarmBudget(100),600);
 const map=MAP_PRESETS['inner-rect'],all=[...boardHexes(map)];
 const p=meteorSwarmPlan(map,[{type:'meteor-swarm',hexes:all}]);
 assert.equal(p.clusterCount,1);assert.equal(p.hexCount,all.length);assert.equal(p.tracks.length,METEOR_SWARM_LIMIT);
 const isolated=all.filter(c=>c.q%3===0&&c.r%3===0);
 const sparse=meteorSwarmPlan(map,[{type:'meteor-swarm',hexes:isolated}]);assert.equal(sparse.clusterCount,isolated.length);assert.equal(sparse.tracks.length,METEOR_SWARM_LIMIT);
});

test('all 600 retained meteors use exactly one shared textured source batch by default',()=>{
 const source=library(),tracks=createMeteorSwarmTracks({count:600});
 const lightweight=new THREE.IcosahedronGeometry(1,0),fieldRock=source.root.children[METEOR_SOURCE_MODEL.scene].children[0];fieldRock.geometry=lightweight;
 const swarm=createMeteorSwarmObject({source:source.root,tracks});
 assert.equal(METEOR_SOURCE_MODEL.id,'meteor-rock');assert.equal(swarm.rockCount,600);
 assert.equal(swarm.originalDetailCount,0);assert.equal(swarm.sharedTexturedCount,600);
 assert.equal(swarm.detailCount,600);assert.equal(swarm.proxyCount,0);
 assert.deepEqual(swarm.sourceScenes,[0]);assert.equal(swarm.batchCount,1);assert.equal(swarm.root.children.length,1);
 const batch=swarm.root.children[0];assert.equal(batch.count,600);assert.equal(batch.geometry,lightweight);assert.equal(batch.material,fieldRock.material);
 const initial=snapshot(swarm);swarm.update(11);assert.notDeepEqual(snapshot(swarm),initial);swarm.update(25);assert.deepEqual(snapshot(swarm),initial);
 let shared=0;lightweight.addEventListener('dispose',()=>shared++);swarm.dispose();assert.equal(shared,0);
 lightweight.dispose();source.geometry.dispose();source.material.dispose();
});
test('single source preserves exact phase and uses complete proxy fallback if the selected scene is missing',()=>{
 const source=library(),tracks=createMeteorSwarmTracks({count:240});
 const original=createMeteorSwarmObject({tracks});original.update(7);
 const textured=createMeteorSwarmObject({source:source.root,tracks,detailLimit:0});textured.update(7);
 assert.deepEqual(snapshot(textured),snapshot(original));assert.equal(textured.detailCount,240);
 source.root.remove(source.root.children[METEOR_SOURCE_MODEL.scene]);
 assert.equal(source.root.children.length,0);
 const missing=createMeteorSwarmObject({source:source.root,tracks});
 assert.equal(missing.originalDetailCount,0);assert.equal(missing.sharedTexturedCount,0);assert.equal(missing.proxyCount,240);
 assert.deepEqual(missing.sourceScenes,[]);assert.equal(missing.batchCount,1);
 for(const obj of [original,textured,missing])obj.dispose();source.geometry.dispose();source.material.dispose();
});
test('diagnostic legacy budget is distributed exactly across spatial batches',()=>{
 assert.deepEqual(meteorDetailAllocations([0,4,4,4],5),[0,2,2,1]);
 assert.deepEqual(meteorDetailAllocations([2,0,3],120),[2,0,3]);
 assert.deepEqual(meteorDetailAllocations([0,0],120),[0,0]);
 const sizes=Array.from({length:101},(_,i)=>i%9+1);
 for(const cap of [0,30,60,120]){const n=meteorDetailAllocations(sizes,cap);assert.equal(n.reduce((a,b)=>a+b,0),cap);assert.ok(n.every((v,i)=>v>=0&&v<=sizes[i]));}
});

test('dedicated meteor GLB contains one textured opaque primitive and exactly 80 triangles',()=>{
 const asset=readFileSync(new URL('../public/models/terrain/meteor-rock.glb',import.meta.url));
 assert.equal(asset.readUInt32LE(0),0x46546c67);assert.equal(asset.readUInt32LE(4),2);assert.equal(asset.readUInt32LE(8),asset.length);
 const jsonLength=asset.readUInt32LE(12),model=JSON.parse(asset.subarray(20,20+jsonLength).toString());
 assert.equal(model.scenes.length,1);assert.equal(model.nodes.length,1);assert.equal(model.meshes.length,1);assert.equal(model.meshes[0].primitives.length,1);assert.equal(model.materials.length,1);
 const primitive=model.meshes[0].primitives[0],positions=model.accessors[primitive.attributes.POSITION];
 assert.equal(primitive.mode,4);assert.equal(positions.count/3,80);assert.equal(positions.count/3,METEOR_SOURCE_MODEL.triangles);assert.equal(positions.count,model.accessors[primitive.attributes.NORMAL].count);assert.equal(positions.count,model.accessors[primitive.attributes.TEXCOORD_0].count);
 assert.equal(model.materials[0].pbrMetallicRoughness.baseColorTexture.index,0);assert.equal(model.images[0].mimeType,'image/png');assert.ok(!model.materials[0].alphaMode||model.materials[0].alphaMode==='OPAQUE');
 const bin=asset.subarray(28+jsonLength),view=model.bufferViews[positions.bufferView];let radius=0;
 for(let i=0;i<positions.count;i++){const offset=(view.byteOffset??0)+i*12;radius=Math.max(radius,Math.hypot(bin.readFloatLE(offset),bin.readFloatLE(offset+4),bin.readFloatLE(offset+8)));}
 assert.ok(Math.abs(radius-1)<1e-6);
 const image=model.bufferViews[model.images[0].bufferView],png=bin.subarray(image.byteOffset,image.byteOffset+image.byteLength);
 assert.equal(png.readUInt32BE(0),0x89504e47);assert.equal(png.readUInt32BE(16),128);assert.equal(png.readUInt32BE(20),128);
});

test('particle swarm uses one opaque depth-tested point per retained track, with fast deterministic motion and seamless recycling',()=>{
 const tracks=createMeteorSwarmTracks({count:600}),swarm=createMeteorParticleSwarm({tracks});
 const points=swarm.root.children[0],pos=points.geometry.getAttribute('position'),life=points.geometry.getAttribute('life');
 assert.equal(points.isPoints,true);assert.equal(swarm.batchCount,1);assert.equal(swarm.particleCount,600);assert.equal(pos.count,600);assert.equal(points.geometry.index,null);
 assert.equal(points.material.transparent,false);assert.equal(points.material.depthTest,true);assert.equal(points.material.depthWrite,true);
 assert.equal(swarm.periodSeconds,METEOR_SWARM_PERIOD_SECONDS/3);assert.equal(swarm.periodSeconds,METEOR_PARTICLE_PERIOD_SECONDS);
 assert.ok(points.geometry.getAttribute('size').array.every(v=>v>0&&v<.6));
 const initial=[...pos.array],initialLife=[...life.array];swarm.update(2);assert.notDeepEqual([...pos.array],initial);
 const expected=sampleMeteorTrack(tracks[0],2,swarm.periodSeconds).position;
 assert.ok(expected.every((v,i)=>Math.abs(pos.array[i]-v)<1e-5));
 swarm.update(swarm.periodSeconds-2);assert.deepEqual([...pos.array],initial);assert.deepEqual([...life.array],initialLife);
 let disposed=0;points.geometry.addEventListener('dispose',()=>disposed++);points.material.addEventListener('dispose',()=>disposed++);
 swarm.dispose();swarm.dispose();swarm.update(1);assert.equal(disposed,2);assert.equal(swarm.root.children.length,0);
 const empty=createMeteorParticleSwarm({tracks:[]});assert.equal(empty.batchCount,0);empty.dispose();
 assert.throws(()=>createMeteorParticleSwarm({tracks:[{scene:0}]}),/Invalid/);
});
