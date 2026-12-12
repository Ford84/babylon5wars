import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createTerrainModelLayer,centreModel,createPlanetAnimation,asteroidFieldDensity,asteroidFieldInstances} from '../src/terrain-model-layer.js';
import {MAP_PRESETS,boardHexAt} from '../shared/battle-setup.mjs';
import {newTerrainZone} from '../shared/terrain-editor.mjs';
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function source(){
 const root=new THREE.Group(),globe=new THREE.Mesh(new THREE.SphereGeometry(1,8,4),new THREE.MeshBasicMaterial());
 globe.name='planet';root.add(globe);
 root.animations=[new THREE.AnimationClip('Spin',2,[new THREE.NumberKeyframeTrack('planet.rotation[y]',[0,2],[0,Math.PI*2])])];
 return root;
}
function fixture(acquire){
 const scene=new THREE.Scene(),host={dataset:{}},frames=new Map();let sequence=0,renders=0;
 const layer=createTerrainModelLayer({scene,map:MAP_PRESETS.standard,host,acquire,render:()=>renders++,requestFrame:cb=>{frames.set(++sequence,cb);return sequence;},cancelFrame:id=>frames.delete(id),visible:()=>true});
 return {scene,host,frames,layer,step(time){const tasks=[...frames.values()];frames.clear();for(const task of tasks)task(time);},renders:()=>renders};
}
test('planet clones animate independently; centring wrapper does not overwrite animated content transforms',()=>{
 const original=source();original.position.set(4,0,0);
 const a=centreModel(original,10),b=centreModel(original,10);
 const bounds=new THREE.Box3().setFromObject(a.outer);
 assert.ok(bounds.getCenter(new THREE.Vector3()).length()<1e-6);
 assert.ok(Math.abs(bounds.getSize(new THREE.Vector3()).x-10)<1e-6);
 const spin=createPlanetAnimation(original,a.content,21600);
 spin.update(5400);
 assert.ok(Math.abs(a.content.getObjectByName('planet').rotation.y-Math.PI/2)<1e-6);
 assert.equal(b.content.getObjectByName('planet').rotation.y,0);
 assert.equal(original.getObjectByName('planet').rotation.y,0);
 spin.dispose();
});
test('terrain high quality requests actual high URL and animates only while terrain exists',async()=>{
 const urls=[],released=[];
 const f=fixture(model=>{urls.push(model.url);return {ready:Promise.resolve(source()),release(){released.push(model.url);}};});
 const planet=newTerrainZone('planet',[],MAP_PRESETS.standard);
 f.layer.update([planet]);await settle();
 assert.match(urls[0],/\/high\//);
 assert.equal(f.host.dataset.terrainHighPlanetsLoaded,'1');assert.equal(f.host.dataset.terrainAnimatedPlanets,'1');
 assert.deepEqual(JSON.parse(f.host.dataset.terrainPlanetAssets),[{id:planet.id,url:urls[0]}]);
 const animations=JSON.parse(f.host.dataset.terrainPlanetAnimations);
 assert.deepEqual(animations,[{id:planet.id,modelId:planet.modelId,periodSeconds:21600,sourceDurationSeconds:2,timeScale:2/21600}]);
 f.step(0);f.step(40);assert.equal(f.host.dataset.terrainAnimationFrames,'1');
 f.layer.update([planet],'standard');await settle();
 assert.equal(f.host.dataset.terrainPlanetQuality,'standard');assert.equal(f.host.dataset.terrainStandardPlanetsLoaded,'1');
 assert.deepEqual(JSON.parse(f.host.dataset.terrainPlanetAssets),[{id:planet.id,url:urls[1]}]);
 assert.equal(urls.length,2);assert.equal(released.length,1);
 f.layer.update([]);assert.equal(f.frames.size,0);assert.equal(released.length,2);
 f.layer.dispose();assert.equal(f.scene.children.length,0);
});
test('high failure uses standard; two failures leave the proxy, and stale loads cannot replace it',async()=>{
 let mode='fallback';const urls=[],released=[];
 const f=fixture(model=>{urls.push(model.url);return {ready:mode==='fail'||model.quality==='high'?Promise.reject(Error('missing')):Promise.resolve(source()),release(){released.push(model.url);}};});
 const planet=newTerrainZone('planet',[],MAP_PRESETS.standard);
 f.layer.update([planet]);await settle();
 assert.equal(f.host.dataset.terrainPlanetFallbacks,'1');assert.equal(f.host.dataset.terrainStandardPlanetsLoaded,'1');
 assert.deepEqual(JSON.parse(f.host.dataset.terrainPlanetAssets),[{id:planet.id,url:urls[1]}]);assert.equal(f.host.dataset.terrainModelsUnavailable,'0');assert.equal(released.length,1);
 mode='fail';f.layer.update([]);f.layer.update([planet]);await settle();
 assert.equal(f.host.dataset.terrainModelsUnavailable,'1');assert.equal(f.host.dataset.terrainAnimatedPlanets,'0');assert.equal(f.scene.children[0].children.length,1);assert.equal(f.frames.size,0);
 f.layer.dispose();
 let resolve;let count=0;
 const stale=fixture(()=>({ready:new Promise(r=>resolve=r),release(){count++;}}));
 stale.layer.update([planet]);stale.layer.update([]);resolve(source());await settle();
 assert.equal(stale.scene.children[0].children.length,0);assert.equal(count,1);assert.equal(stale.frames.size,0);stale.layer.dispose();
});

const expectedPeriods=Object.freeze({
 'planet-continental':21600,'planet-gas-giant':21600,'planet-frozen':21600,
 'planet-lava':21600,'planet-barren':21600,'planet-smac':21600
});
test('all six planets rotate at their approved periods through the real terrain layer',async()=>{
 for(const [modelId,period] of Object.entries(expectedPeriods)){
  const f=fixture(()=>({ready:Promise.resolve(source()),release(){}}));
  const planet={...newTerrainZone('planet',[],MAP_PRESETS.standard),modelId};
  // Test both quality choices, using a non-five-second synthetic source to
  // prove that the actual source duration is used rather than a fixed factor.
  for(const quality of ['high','standard']){
   f.layer.update([planet],quality);await settle();
   const [row]=JSON.parse(f.host.dataset.terrainPlanetAnimations);
   assert.equal(row.periodSeconds,period,modelId);
   assert.equal(row.sourceDurationSeconds,2,modelId);
   assert.equal(row.timeScale,2/period,modelId);
   for(let i=0;i<=25;i++)f.step(i*40);
   const actual=f.scene.getObjectByName('planet').rotation.y;
   assert.ok(Math.abs(actual-2*Math.PI/period)<1e-6,modelId+' '+quality+' '+actual);
  }
  f.layer.update([]);
  assert.deepEqual(JSON.parse(f.host.dataset.terrainPlanetAnimations),[]);
  f.layer.dispose();
 }
});
test('five-second planet and cloud tracks retain their relative motion at the slower rate',()=>{
 const original=source(),clouds=new THREE.Object3D();clouds.name='clouds';original.add(clouds);
 original.animations=[new THREE.AnimationClip('Orbit',5,[
  new THREE.NumberKeyframeTrack('planet.rotation[y]',[0,5],[0,Math.PI*2]),
  new THREE.NumberKeyframeTrack('clouds.rotation[y]',[0,5],[0,Math.PI*4])
 ])];
 const {content}=centreModel(original,10),spin=createPlanetAnimation(original,content,21600);
 assert.equal(spin.timeScale,5/21600);spin.update(5400);
 assert.ok(Math.abs(content.getObjectByName('planet').rotation.y-Math.PI/2)<1e-6);
 assert.ok(Math.abs(content.getObjectByName('clouds').rotation.y-Math.PI)<1e-6);
 spin.update(16200);
 assert.ok(Math.abs(content.getObjectByName('planet').rotation.y)<1e-6);
 assert.ok(Math.abs(content.getObjectByName('clouds').rotation.y)<1e-6);
 spin.dispose();
 assert.equal(original.animations[0].duration,5);
 assert.equal(original.getObjectByName('planet').rotation.y,0);
});

function rockLibrary(){
 const root=new THREE.Group();
 for(let i=0;i<10;i++){
  const scene=new THREE.Group(),mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({map:new THREE.Texture()}));
  scene.add(mesh);root.add(scene);
 }
 return root;
}
const fieldCells=n=>Array.from({length:n},(_,i)=>boardHexAt(MAP_PRESETS.standard,Math.floor(i/32),i%32));
const field=n=>({id:'field',type:'asteroid',hexes:fieldCells(n)});
test('all field sizes retain textured instances with adaptive density and no three-hex cutoff',async()=>{
 const library=rockLibrary(),rock=library.children[9].children[0],urls=[],released=[];
 const f=fixture(model=>{urls.push(model.url);return {ready:Promise.resolve(library),release(){released.push(model.url);}};});
 for(const n of [1,3,4,12,25,75,150,640]){
  f.layer.update([field(n)]);await settle();
  assert.equal(f.host.dataset.terrainTexturedAsteroidHexes,String(n));
  assert.equal(f.host.dataset.terrainAsteroidInstances,String(n*asteroidFieldDensity(n)));
  assert.equal(f.host.dataset.terrainAsteroidBatches,'1');
  assert.equal(f.host.dataset.terrainModelsUnavailable,'0');
  const batches=[];f.scene.traverse(o=>{if(o.isInstancedMesh)batches.push(o);});
  assert.equal(batches.length,1);const mesh=batches[0];
  assert.equal(mesh.count,n*asteroidFieldDensity(n));assert.equal(mesh.geometry,rock.geometry);assert.equal(mesh.material,rock.material);assert.equal(mesh.material.map,rock.material.map);
 }
 assert.ok(urls.every(url=>url==='/models/terrain/asteroid-rocks.glb.gz'));
 f.layer.update([]);assert.equal(released.length,urls.length);assert.equal(f.host.dataset.terrainTexturedAsteroidHexes,'0');assert.equal(f.scene.children[0].children.length,0);
 f.layer.dispose();
});
test('adaptive density is bounded for large fields, with stable per-hex transforms and varied rotations',()=>{
 assert.deepEqual([1,5,6,20,21,50,51,100,101,640,10240].map(asteroidFieldDensity),[48,48,32,32,20,20,12,12,11,1,1]);
 const library=rockLibrary(),cells=[{q:3,r:4,x:100,z:200},{q:4,r:5,x:120,z:230}];
 const a=asteroidFieldInstances(library,cells),b=asteroidFieldInstances(library,[...cells].reverse());
 const m=new THREE.Matrix4(),n=new THREE.Matrix4(),position=new THREE.Vector3();
 a.group.children[0].getMatrixAt(0,m);b.group.children[0].getMatrixAt(b.density,n);assert.deepEqual(m.elements,n.elements);
 position.setFromMatrixPosition(m);assert.ok(Math.hypot(position.x-100,position.z-200)<=9.001);
 a.group.children[0].getMatrixAt(1,n);assert.notDeepEqual(m.elements,n.elements);
 for(const g of [a.group,b.group])g.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
});
test('field asset failure keeps a proxy on every hex; stale loads do not restore removed fields',async()=>{
 let resolve,release=0;
 const f=fixture(()=>({ready:Promise.reject(Error('missing')),release(){release++;}}));
 f.layer.update([field(12)]);await settle();
 assert.equal(f.host.dataset.terrainTexturedAsteroidHexes,'0');assert.equal(f.host.dataset.terrainModelsUnavailable,'1');
 assert.equal(f.scene.children[0].children[0].count,12*asteroidFieldDensity(12));assert.equal(release,1);f.layer.dispose();
 const stale=fixture(()=>({ready:new Promise(r=>resolve=r),release(){release++;}}));
 stale.layer.update([field(12)]);stale.layer.update([]);resolve(rockLibrary());await settle();
 assert.equal(stale.scene.children[0].children.length,0);assert.equal(stale.host.dataset.terrainTexturedAsteroidHexes,'0');assert.equal(release,2);stale.layer.dispose();
});
