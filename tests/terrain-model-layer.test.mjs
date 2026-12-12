import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createTerrainModelLayer,centreModel,createPlanetAnimation} from '../src/terrain-model-layer.js';
import {EARTH_RENDER_PROFILE,EARTH_RENDER_LAYER,THEIA_RENDER_PROFILE,THEIA_RENDER_LAYER,correctEarthAtmosphere} from '../src/earth-render-profile.js';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';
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
 assert.equal(urls[0],'/models/terrain/high/earth_2k.glb');
 assert.equal(f.host.dataset.terrainHighPlanetsLoaded,'1');assert.equal(f.host.dataset.terrainAnimatedPlanets,'1');
 assert.deepEqual(JSON.parse(f.host.dataset.terrainPlanetAssets),[{id:planet.id,url:urls[0]}]);
 const animations=JSON.parse(f.host.dataset.terrainPlanetAnimations);
 assert.deepEqual(animations,[{id:planet.id,modelId:planet.modelId,periodSeconds:3600,sourceDurationSeconds:2,timeScale:2/3600}]);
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
 'planet-continental':3600,'planet-gas-giant':3600,'planet-frozen':3600,
 'planet-lava':3600,'planet-barren':3600,'planet-smac':3600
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


test('split Earth shares the surface pivot, preserves shell scale and animates as one planet',async()=>{
 const urls=[],released=[];
 const f=fixture(model=>{
  urls.push(model.url);const root=source();
  if(model.url.includes('atmosphere')){const shell=root.getObjectByName('planet');shell.name='cloud';shell.scale.setScalar(1.08);root.animations=[new THREE.AnimationClip('Cloud',2,[new THREE.NumberKeyframeTrack('cloud.rotation[y]',[0,2],[0,Math.PI*4])])];}
  return {ready:Promise.resolve(root),release(){released.push(model.url);}};
 });
 const planet=newTerrainZone('planet',[],MAP_PRESETS.standard);
 f.layer.update([planet],'ultra');await settle();
 assert.deepEqual(urls,['/models/terrain/high/earth_surface_8k.glb','/models/terrain/high/earth_atmosphere_8k.glb']);
 assert.equal(f.host.dataset.terrainUltraPlanetsLoaded,'1');assert.equal(f.host.dataset.terrainAnimatedPlanets,'1');
 const [earthSpin]=JSON.parse(f.host.dataset.terrainPlanetAnimations);assert.equal(earthSpin.periodSeconds,3600);assert.equal(earthSpin.timeScale,2/3600);
 const surface=f.scene.getObjectByName('planet'),cloud=f.scene.getObjectByName('cloud');
 assert.ok(surface&&cloud);assert.equal(surface.layers.mask,1<<EARTH_RENDER_LAYER);assert.equal(cloud.layers.mask,1<<EARTH_RENDER_LAYER);assert.ok(surface.getWorldPosition(new THREE.Vector3()).distanceTo(cloud.getWorldPosition(new THREE.Vector3()))<1e-6);
 assert.ok(Math.abs(cloud.getWorldScale(new THREE.Vector3()).x/surface.getWorldScale(new THREE.Vector3()).x-1.08)<1e-6);
 f.step(0);f.step(40);assert.ok(surface.rotation.y>0);assert.ok(Math.abs(cloud.rotation.y-2*surface.rotation.y)<1e-8);
 assert.deepEqual(JSON.parse(f.host.dataset.terrainPlanetAssets),[{id:planet.id,url:urls[0],layers:[urls[1]]}]);
 f.layer.update([]);assert.equal(released.length,2);assert.equal(f.frames.size,0);f.layer.dispose();
});
test('split Earth shell failure releases both leases and falls back to the complete 2K model',async()=>{
 const urls=[],released=[];
 const f=fixture(model=>{urls.push(model.url);return {ready:model.url.includes('atmosphere')?Promise.reject(Error('missing')):Promise.resolve(source()),release(){released.push(model.url);}};});
 f.layer.update([newTerrainZone('planet',[],MAP_PRESETS.standard)],'ultra');await settle();
 assert.equal(urls.length,3);assert.match(urls[2],/earth_4k\.glb$/);
 assert.deepEqual(released,urls.slice(0,2));assert.equal(f.host.dataset.terrainPlanetFallbacks,'1');assert.equal(f.host.dataset.terrain4KPlanetsLoaded,'1');assert.equal(f.host.dataset.terrainUltraPlanetsLoaded,'0');assert.equal(f.scene.getObjectByName('planet').layers.mask,1<<EARTH_RENDER_LAYER);
 f.layer.dispose();assert.equal(released.length,3);
});

test('all Earth and Theia tiers use the appropriate isolated profile without mutating cached sources',async()=>{
 const cached=source(),f=fixture(()=>({ready:Promise.resolve(cached),release(){}}));
 const planet=newTerrainZone('planet',[],MAP_PRESETS.standard);
 f.layer.update([planet],'ultra');await settle();
 assert.equal(f.scene.getObjectByName('planet').layers.mask,1<<EARTH_RENDER_LAYER);
 assert.equal(cached.getObjectByName('planet').layers.mask,1);
 for(const quality of ['4k','high','standard']){f.layer.update([planet],quality);await settle();assert.equal(f.scene.getObjectByName('planet').layers.mask,1<<EARTH_RENDER_LAYER);}
 for(const quality of ['ultra','4k','high','standard']){f.layer.update([{...planet,modelId:'planet-frozen'}],quality);await settle();assert.equal(f.scene.getObjectByName('planet').layers.mask,1<<THEIA_RENDER_LAYER);}
 f.layer.update([{...planet,modelId:'planet-lava'}],'ultra');await settle();assert.equal(f.scene.getObjectByName('planet').layers.mask,1);
 assert.equal(THEIA_RENDER_PROFILE.exposure,2);assert.equal(THEIA_RENDER_PROFILE.sunlight,6.9742);
 assert.equal(EARTH_RENDER_PROFILE.exposure,0.9757449757449758);
 assert.equal(EARTH_RENDER_PROFILE.saturation,2);
 assert.equal(EARTH_RENDER_PROFILE.bloom,1.109);
 assert.equal(EARTH_RENDER_PROFILE.sharpen,0.8876556069903263);
 assert.equal(EARTH_RENDER_PROFILE.sunlight,1);
 assert.equal(EARTH_RENDER_PROFILE.environmentEnabled,false);
 f.layer.dispose();
});

test('precise vertex bounds normalise a rotated globe without counting atmospheric shells',()=>{
 const root=new THREE.Group(),sphere=new THREE.Mesh(new THREE.SphereGeometry(150,64,32),new THREE.MeshBasicMaterial());
 sphere.name='Object_4';sphere.rotation.set(.7,.8,.4);root.add(sphere);
 const shell=new THREE.Mesh(new THREE.SphereGeometry(165,64,32),new THREE.MeshBasicMaterial());root.add(shell);
 const {outer,content}=centreModel(root,300,[],true);
 const size=new THREE.Box3().setFromObject(content.getObjectByName('Object_4'),true);
 assert.ok(Math.abs(size.getSize(new THREE.Vector3()).x-300)<1);
 assert.ok(size.getCenter(new THREE.Vector3()).length()<1e-6);
 assert.ok(new THREE.Box3().setFromObject(outer,true).getSize(new THREE.Vector3()).x>325);
 const ice=new THREE.Group();ice.add(sphere.clone());
 const measured=centreModel(ice,300).outer;
 assert.ok(Math.abs(new THREE.Box3().setFromObject(measured,true).getSize(new THREE.Vector3()).x-300)<1);
});
test('Earth atmosphere clones only the two named materials, keeps original maps and never writes depth',()=>{
 const root=new THREE.Group(),geometry=new THREE.SphereGeometry(1,8,4),map=new THREE.Texture();
 const outer=new THREE.MeshStandardMaterial({name:'Atmosphere.002',map,alphaTest:.057}),inner=new THREE.MeshStandardMaterial({name:'Atmosphere_Inner_Glow.007',map,transparent:true}),cloud=new THREE.MeshStandardMaterial({name:'Planet.001',map,transparent:true}),surface=new THREE.MeshStandardMaterial({name:'Planet',map});
 for(const material of [outer,inner,cloud,surface])root.add(new THREE.Mesh(geometry,material));
 const copy=root.clone(true),owned=correctEarthAtmosphere(copy);
 assert.equal(owned.length,2);assert.equal(copy.children[2].material,cloud);assert.equal(copy.children[3].material,surface);
 for(const [i,opacity] of [[0,.20],[1,.10]]){
  const material=copy.children[i].material;
  assert.notEqual(material,root.children[i].material);assert.equal(material.map,map);assert.equal(material.transparent,true);assert.equal(material.alphaTest,0);assert.equal(material.depthWrite,false);assert.equal(material.opacity,opacity);
  const shader={fragmentShader:'#include <opaque_fragment>'};material.onBeforeCompile(shader);assert.match(shader.fragmentShader,/isOrthographic/);assert.match(shader.fragmentShader,/diffuseColor.a/);
 }
 assert.equal(outer.alphaTest,.057);assert.equal(outer.depthWrite,true);
 for(const material of owned)material.dispose();for(const material of [outer,inner,cloud,surface])material.dispose();geometry.dispose();map.dispose();
});

test('debris uses one leased scene library, replaces the proxy and clears on removal',async()=>{
 const urls=[],released=[];
 const f=fixture(model=>{urls.push(model.url);const library=new THREE.Group();for(let i=0;i<13;i++){const piece=new THREE.Group();piece.add(new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial()));library.add(piece);}return {ready:Promise.resolve(library),release(){released.push(model.url);}};});
 f.layer.update([{id:'d',type:'debris',hexes:[{q:3,r:4}]}]);await settle();
 assert.equal(urls[0],'/models/terrain/debris-pieces.glb.gz');
 assert.equal(f.host.dataset.terrainDebrisPieces,'8');assert.equal(f.host.dataset.terrainDebrisLoaded,'1');
 let count=0;f.scene.traverse(o=>{if(o.isInstancedMesh)count+=o.count;});assert.equal(count,8);
 f.layer.update([]);assert.equal(f.host.dataset.terrainDebrisPieces,'0');assert.equal(released.length,1);assert.equal(f.scene.children[0].children.length,0);f.layer.dispose();
});
test('unavailable debris asset leaves a bounded visible proxy',async()=>{
 const f=fixture(()=>({ready:Promise.reject(Error('missing debris asset')),release(){}}));
 f.layer.update([{id:'d',type:'debris',hexes:[{q:3,r:4}]}]);await settle();
 assert.equal(f.host.dataset.terrainDebrisLoaded,'0');assert.equal(f.host.dataset.terrainModelsUnavailable,'1');
 assert.equal(f.scene.children[0].children[0].count,8);f.layer.dispose();
});

function meteorLibrary(){
 const library=new THREE.Group(),geometry=new THREE.IcosahedronGeometry(1,0),material=new THREE.MeshBasicMaterial();
 for(let i=0;i<10;i++){const piece=new THREE.Group();piece.add(new THREE.Mesh(geometry,material));library.add(piece);}
 return {library,geometry,material};
}
const meteorZone={id:'swarm',type:'meteor-swarm',hexes:[{q:3,r:4},{q:4,r:4}]};
test('meteor swarm animates immediately, swaps to shared textured models and releases on removal',async()=>{
 const {library,geometry,material}=meteorLibrary();let resolve,leases=0,releases=0;
 const f=fixture(model=>{assert.equal(model.url,'/models/terrain/asteroid-rocks.glb.gz');leases++;return {ready:new Promise(r=>resolve=r),release(){releases++;}};});
 f.layer.update([meteorZone]);assert.equal(f.host.dataset.terrainMeteorHexes,'2');assert.equal(f.host.dataset.terrainMeteorClusters,'1');assert.equal(f.host.dataset.terrainMeteorRocks,'85');assert.equal(f.host.dataset.terrainMeteorProxy,'85');assert.equal(f.frames.size,1);
 f.step(0);f.step(40);assert.equal(f.host.dataset.terrainAnimationFrames,'1');
 resolve(library);await settle();
 assert.equal(f.host.dataset.terrainMeteorLoaded,'1');assert.equal(f.host.dataset.terrainMeteorDetailed,'85');assert.equal(f.host.dataset.terrainMeteorProxy,'0');assert.equal(f.host.dataset.terrainAnimatedPlanets,'0');assert.equal(f.frames.size,1);
 assert.equal(f.scene.children[0].children.length,1);f.layer.update([meteorZone]);assert.equal(leases,1);assert.equal(f.host.dataset.terrainAnimationFrames,'1');
 f.layer.update([]);assert.equal(releases,1);assert.equal(f.frames.size,0);assert.equal(f.scene.children[0].children.length,0);assert.equal(f.host.dataset.terrainMeteorRocks,'0');
 f.layer.dispose();geometry.dispose();material.dispose();
});
test('meteor fallback continues animating on load failure; stale completion cannot resurrect removed terrain',async()=>{
 let releases=0;const failed=fixture(()=>({ready:Promise.reject(Error('offline')),release(){releases++;}}));
 failed.layer.update([meteorZone]);await settle();assert.equal(failed.host.dataset.terrainMeteorLoaded,'0');assert.equal(failed.host.dataset.terrainModelsUnavailable,'1');assert.equal(failed.frames.size,1);failed.step(0);failed.step(40);assert.equal(failed.host.dataset.terrainAnimationFrames,'1');
 failed.layer.dispose();assert.equal(releases,1);
 const {library,geometry,material}=meteorLibrary();let resolve;
 const stale=fixture(()=>({ready:new Promise(r=>resolve=r),release(){releases++;}}));
 stale.layer.update([meteorZone]);stale.layer.update([]);resolve(library);await settle();assert.equal(stale.scene.children[0].children.length,0);assert.equal(stale.frames.size,0);assert.equal(releases,2);
 stale.layer.dispose();geometry.dispose();material.dispose();
});
