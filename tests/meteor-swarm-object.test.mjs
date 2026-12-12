import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {createMeteorSwarmTracks,sampleMeteorTrack,createMeteorSwarmObject,METEOR_SWARM_LIBRARY,METEOR_SWARM_PERIOD_SECONDS,METEOR_SWARM_LIMIT,METEOR_DETAIL_LIMIT} from '../src/meteor-swarm-object.js';
const library=()=>{
 const root=new THREE.Group(),geometry=new THREE.BoxGeometry(1,1,1),material=new THREE.MeshStandardMaterial();
 for(let i=0;i<10;i++){const scene=new THREE.Group(),mesh=new THREE.Mesh(geometry,material);scene.add(mesh);root.add(scene);}
 return {root,geometry,material};
};
function snapshot(object){return object.root.children.map(m=>Array.from(m.instanceMatrix.array));}
test('meteor swarm uses the existing ten-scene asteroid library and deterministic stream tracks',()=>{
 const metadata=JSON.parse(readFileSync(new URL('../public/models/terrain/asteroid-rocks.json',import.meta.url),'utf8'));
 assert.equal(METEOR_SWARM_LIBRARY.url,'/models/terrain/asteroid-rocks.glb.gz');assert.equal(METEOR_SWARM_LIBRARY.sceneLibrary,true);assert.equal(metadata.models.length,10);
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
test('real scene variants are instanced, updated and bounded by detailed/proxy budgets',()=>{
 const source=library(),tracks=createMeteorSwarmTracks({count:600});
 const swarm=createMeteorSwarmObject({source:source.root,tracks});
 assert.equal(swarm.rockCount,600);assert.equal(swarm.detailCount,METEOR_DETAIL_LIMIT);assert.equal(swarm.proxyCount,600-METEOR_DETAIL_LIMIT);
 assert.equal(swarm.root.children.reduce((n,m)=>n+m.count,0),600);
 assert.equal(swarm.root.children.length,11);
 const initial=snapshot(swarm);swarm.update(3);assert.notDeepEqual(snapshot(swarm),initial);
 swarm.update(METEOR_SWARM_PERIOD_SECONDS-3);assert.deepEqual(snapshot(swarm),initial);
 swarm.dispose();source.geometry.dispose();source.material.dispose();
});
test('source transforms are preserved, shared resources retained, and fallback disposed exactly once',()=>{
 const source=library();source.root.position.set(4,5,6);source.root.children[0].children[0].position.set(.2,.3,.4);
 const track={...createMeteorSwarmTracks({count:1})[0],phase:.5,rotation:[0,0,0],radius:.5};
 const swarm=createMeteorSwarmObject({source:source.root,tracks:[track]});
 const m=new THREE.Matrix4();swarm.root.children[0].getMatrixAt(0,m);
 const pos=new THREE.Vector3().setFromMatrixPosition(m),expected=sampleMeteorTrack(track,0).position;
 assert.ok(pos.distanceTo(new THREE.Vector3(...expected).add(new THREE.Vector3(.1,.15,.2)))<1e-6);
 let shared=0;source.geometry.addEventListener('dispose',()=>shared++);source.material.addEventListener('dispose',()=>shared++);
 swarm.dispose();assert.equal(shared,0);assert.equal(source.root.children.length,10);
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
