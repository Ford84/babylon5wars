import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createTerrainModelLayer,centreModel,createPlanetAnimation,asteroidFieldDensity,asteroidFieldInstances,individualAsteroidInstances} from '../src/terrain-model-layer.js';
import {EARTH_RENDER_PROFILE,EARTH_STAGE3_RENDER_PROFILE,EARTH_RENDER_LAYER,THEIA_RENDER_PROFILE,THEIA_RENDER_LAYER,correctEarthAtmosphere} from '../src/earth-render-profile.js';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';
import {newTerrainZone,placeMoonInstance,paintTerrainHexes} from '../shared/terrain-editor.mjs';
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function source(){
 const root=new THREE.Group(),globe=new THREE.Mesh(new THREE.SphereGeometry(1,8,4),new THREE.MeshBasicMaterial());
 globe.name='planet';root.add(globe);
 root.animations=[new THREE.AnimationClip('Spin',2,[new THREE.NumberKeyframeTrack('planet.rotation[y]',[0,2],[0,Math.PI*2])])];
 return root;
}
// The legacy fixtures supply geometry and clips, not a GLB material set.
 // Equip synthetic Earth assets with the same material roles and exercise the
 // real reconstruction using an injected texture loader. Keep source() generic.
function earthFixtureAsset(source,model){
 const root=source.clone(true);root.animations=source.animations;
 const mesh=root.getObjectByName('cloud')??root.getObjectByName('planet');
 if(!mesh?.isMesh)return root;
 const atmospherePart=model.url.includes('earth_atmosphere_8k'),surfacePart=model.url.includes('earth_surface_8k');
 function make(name){const material=new THREE.MeshPhysicalMaterial();material.name=name;material.map=new THREE.Texture();if(name==='Planet')material.roughnessMap=new THREE.Texture();return material;}
 mesh.material=make(atmospherePart?'Planet.001':'Planet');
 if(!surfacePart){
  for(const [name,scale] of [['Atmosphere.002',1.08],['Atmosphere_Inner_Glow.007',1.04],...(!atmospherePart?[['Planet.001',1.013]]:[])]){
   const shell=new THREE.Mesh(mesh.geometry,make(name));shell.name=name;shell.scale.setScalar(scale);root.add(shell);
  }
 }
 // Supply the solid surface name used by the real centred Earth asset,
 // without renaming the animated planet node or changing its bounds.
 if(!atmospherePart){const tag=new THREE.Group();tag.name='Object_4';const parent=mesh.parent;parent.add(tag);tag.add(mesh);}
 return root;
}
function fixture(acquire,graphics=null,{initialTime=0,maxTextureSize=Infinity,maxAnisotropy=1,legacyMeteorVariants=false,map=MAP_PRESETS.standard}={}){
 const acquireFixture=model=>{
  const lease=acquire(model);
  return model.url.includes('/earth_')&&model.url.endsWith('.glb')?{ready:lease.ready.then(s=>earthFixtureAsset(s,model)),release:()=>lease.release()}:lease;
 };
 const scene=new THREE.Scene(),host={dataset:{}},frames=new Map();let sequence=0,renders=0,now=initialTime,shown=true;
 const visibilityTarget=new EventTarget();
 const layer=createTerrainModelLayer({visibilityTarget,scene,map,host,acquire:acquireFixture,earthTextureLoader:{async loadAsync(){return new THREE.Texture();}},graphics,maxTextureSize,maxAnisotropy,legacyMeteorVariants,render:()=>renders++,requestFrame:cb=>{frames.set(++sequence,cb);return sequence;},cancelFrame:id=>frames.delete(id),visible:()=>shown,clock:()=>now});
 return {scene,host,frames,layer,show(value){shown=value;visibilityTarget.dispatchEvent(new Event('visibilitychange'));},step(time){now=time;const tasks=[...frames.values()];frames.clear();for(const task of tasks)task(time);},renders:()=>renders};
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
test('Luna rendered sphere remains centred and calibrated to 125% of nominal diameter at every tier and animated pose',async()=>{
 const original=source(),globe=original.getObjectByName('planet');
 // Simulate an imported transform growing and moving the moon during its spin.
 // The presentation layer must enforce the calibrated visual diameter, not the source scale.
 original.animations=[new THREE.AnimationClip('Moon pose',2,[
  new THREE.NumberKeyframeTrack('planet.rotation[y]',[0,2],[0,Math.PI*2]),
  new THREE.VectorKeyframeTrack('planet.scale',[0,1,2],[1,1,1,12,12,12,1,1,1]),
  new THREE.VectorKeyframeTrack('planet.position',[0,1,2],[0,0,0,30,4,-20,0,0,0])
 ])];
 const f=fixture(()=>({ready:Promise.resolve(original),release(){}}));
 const centre={q:8,r:8},ring=[centre,{q:9,r:8},{q:9,r:7},{q:8,r:7},{q:7,r:8},{q:7,r:9},{q:8,r:9}];
 try{
  for(const [quality,tier] of [['standard',1],['high',2],['4k',4],['ultra',8]]){
   for(const hexes of [[centre],ring]){
    const moon={...newTerrainZone('moon',[],MAP_PRESETS.standard),id:'luna-fit',modelId:'planet-moon',hexes};
    f.layer.update([moon],quality);await settle();
    assert.equal(f.host.dataset.terrainModelsUnavailable,'0');
    assert.equal(JSON.parse(f.host.dataset.terrainPlanetAssets)[0].url,'/models/terrain/high/luna_'+tier+'k.glb');
    const [diagnostic]=JSON.parse(f.host.dataset.terrainMoonBounds);
    const radius=hexes.length===1?9:9+12*Math.sqrt(3),expectedCentre=new THREE.Vector3(Math.sqrt(3)*12*(centre.q+centre.r/2),0,18*centre.r);
    assert.ok(Math.abs(diagnostic.footprintDiameter-2*radius)<1e-5);
    assert.ok(Math.abs(diagnostic.targetDiameter-2*radius*1.25)<1e-5);
    assert.ok(Math.abs(diagnostic.actualDiameter-2*radius*1.25)<1e-5);
    for(const seconds of [0,900,1800,2700]){
     f.step(seconds*1000);
     const rendered=f.scene.getObjectByName('planet');
     rendered.updateWorldMatrix(true,true);
     const sphere=rendered.geometry.boundingSphere.clone().applyMatrix4(rendered.matrixWorld);
     assert.ok(Math.abs(sphere.radius-radius*1.25)<1e-5,quality+' '+hexes.length+' '+seconds);
     assert.ok(sphere.center.distanceTo(expectedCentre)<1e-5);
    }
   }
  }
  assert.equal(globe.scale.x,1,'shared cached source is unchanged');
 }finally{f.layer.dispose();}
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
   const start=quality==='high'?0:1000;for(let i=0;i<=25;i++)f.step(start+i*40);
   const actual=f.scene.getObjectByName('planet').rotation.y;
   assert.ok(Math.abs(actual-2*Math.PI*(start+1000)/1000/period)<1e-6,modelId+' '+quality+' '+actual);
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
 assert.equal(EARTH_STAGE3_RENDER_PROFILE.saturation,2);assert.equal(EARTH_RENDER_PROFILE.saturation,1.55);
 assert.equal(EARTH_STAGE3_RENDER_PROFILE.bloom,1.109);assert.equal(EARTH_RENDER_PROFILE.bloom,.45);
 assert.equal(EARTH_RENDER_PROFILE.sharpen,0.8876556069903263);
 assert.equal(EARTH_STAGE3_RENDER_PROFILE.sunlight,1);assert.equal(EARTH_RENDER_PROFILE.sunlight,2);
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

import {dustModelPlan,dustBudget,DUST_LIMITS,DUST_PERIOD_SECONDS} from '../shared/terrain-dust.mjs';
import {createDustCloudObject} from '../src/dust-cloud-object.js';
import {boardHexAt} from '../shared/battle-setup.mjs';
test('dust groups connected axial cells, ignores other hazards, and scatters deterministically',()=>{
 const map=MAP_PRESETS.standard,h={type:'dust',hexes:[{q:3,r:4},{q:4,r:3},{q:8,r:8},{q:999,r:999}]},b={type:'dust',hexes:[{q:3,r:4}]};
 const p=dustModelPlan(map,[h,b,{type:'debris',hexes:[{q:4,r:4}]}]);
 assert.equal(p.hexCount,3);assert.equal(p.clusterCount,2);
 assert.equal(p.wisps.length,dustBudget(2).wisps+dustBudget(1).wisps);
 assert.equal(p.grains.length,dustBudget(2).grains+dustBudget(1).grains);
 assert.deepEqual(p,dustModelPlan(map,[b,{...h,hexes:[...h.hexes].reverse()}]));
 for(const particle of [...p.wisps,...p.grains])assert.ok(['3,4','4,3','8,8'].includes(particle.q+','+particle.r));
 assert.ok(dustBudget(7).grains<7*dustBudget(1).grains);
});
test('dust caps both batches across a full large board',()=>{
 const map=MAP_PRESETS.inner,hexes=[];
 for(let q=0;q<map.columns;q++)for(let r=0;r<map.rows;r++)hexes.push(boardHexAt(map,q,r));
 const p=dustModelPlan(map,[{type:'dust',hexes}]);
 assert.equal(p.hexCount,hexes.length);assert.equal(p.clusterCount,1);
 assert.ok(p.wisps.length<=DUST_LIMITS.wisps&&p.grains.length<=DUST_LIMITS.grains);
});
test('dust object batches particles, loops exactly and disposes resources once',()=>{
 const p=dustModelPlan(MAP_PRESETS.standard,[{type:'dust',hexes:[{q:3,r:4}]}]),cloud=createDustCloudObject(p);
 assert.equal(cloud.root.children.length,2);
 let disposed=0;
 for(const [i,mesh] of cloud.root.children.entries()){
  assert.equal(mesh.geometry.instanceCount,i===0?p.wisps.length:p.grains.length);
  assert.equal(mesh.material.depthWrite,false);assert.equal(mesh.material.depthTest,true);
  mesh.geometry.addEventListener('dispose',()=>disposed++);mesh.material.addEventListener('dispose',()=>disposed++);
 }
 cloud.update(DUST_PERIOD_SECONDS/4);assert.ok(Math.abs(cloud.root.children[0].material.uniforms.uCycle.value-Math.PI/2)<1e-9);
 cloud.update(DUST_PERIOD_SECONDS*3/4);assert.equal(cloud.root.children[0].material.uniforms.uCycle.value,0);
 cloud.dispose();cloud.dispose();assert.equal(disposed,4);assert.equal(cloud.root.children.length,0);
});
test('dust terrain schedules animation without GLB loads, retains planet diagnostics and clears on removal',()=>{
 const f=fixture(()=>{throw Error('dust must not fetch models');});
 const h={id:'dust',type:'dust',hexes:[{q:3,r:4},{q:4,r:4}]};
 f.layer.update([h]);
 assert.equal(f.host.dataset.terrainDustHexes,'2');assert.equal(f.host.dataset.terrainDustClusters,'1');
 assert.equal(f.host.dataset.terrainAnimatedPlanets,'0');assert.equal(f.frames.size,1);
 f.step(0);f.step(40);assert.equal(f.host.dataset.terrainAnimationFrames,'1');
 f.layer.update([h]);assert.equal(f.host.dataset.terrainAnimationFrames,'1');
 f.layer.update([]);assert.equal(f.frames.size,0);assert.equal(f.host.dataset.terrainDustGrains,'0');assert.equal(f.scene.children[0].children.length,0);
 f.layer.dispose();
});

import {darkMatterModelPlan} from '../shared/terrain-dust.mjs';
import {createDarkMatterCloudObject} from '../src/dust-cloud-object.js';
import {atmosphericPlanetPlacement,planetGlobePlacement,terrainModelPlan,planetaryEdgeHexes,PLANETOID_MODELS,planetModelChoices} from '../shared/terrain-models.mjs';
import {boardHexes} from '../shared/battle-setup.mjs';
import {hexWorld} from '../shared/map-camera.mjs';
import {fitPlanetAtmosphere} from '../src/planet-atmosphere-placement.js';
test('dark matter forms deterministic deeper purple clouds with fewer grains than dust',()=>{
 const map=MAP_PRESETS.standard,h={type:'dark-matter-cloud',hexes:[{q:3,r:4},{q:4,r:3},{q:8,r:8},{q:999,r:999}]},overlap={type:'dark-matter-cloud',hexes:[{q:3,r:4}]},dust={type:'dust',hexes:h.hexes};
 const p=darkMatterModelPlan(map,[h,overlap,dust]),d=dustModelPlan(map,[dust]);
 assert.equal(p.hexCount,3);assert.equal(p.clusterCount,2);assert.ok(p.wisps.length>d.wisps.length);assert.ok(p.grains.length<d.grains.length);
 assert.deepEqual(p,darkMatterModelPlan(map,[overlap,{...h,hexes:[...h.hexes].reverse()}]));
 assert.ok(p.wisps.every(w=>Math.abs(w.y)<=7));
 assert.ok(p.wisps.length<=DUST_LIMITS.wisps&&p.grains.length<=DUST_LIMITS.grains);
 const cloud=createDarkMatterCloudObject(p),normal=createDustCloudObject(d);
 assert.equal(cloud.root.name,'Dark Matter Cloud');assert.equal(cloud.root.children.length,2);
 assert.ok(cloud.root.children[0].material.uniforms.uOpacity.value>normal.root.children[0].material.uniforms.uOpacity.value);
 assert.equal(cloud.root.children[0].material.uniforms.uColour.value.getHex(),0x51445f);
 assert.equal(cloud.root.children[0].material.depthWrite,false);
 cloud.update(30);assert.ok(Math.abs(cloud.root.children[0].material.uniforms.uCycle.value-Math.PI/2)<1e-9);
 cloud.update(90);assert.equal(cloud.root.children[0].material.uniforms.uCycle.value,0);
 cloud.dispose();normal.dispose();
});
test('dark matter uses the terrain animation scheduler without requesting models or unit positions',()=>{
 const f=fixture(()=>{throw Error('cloud must not request GLBs');});
 const dark={id:'dm',type:'dark-matter-cloud',hexes:[{q:3,r:4},{q:4,r:4}]},dust={id:'dust',type:'dust',hexes:[{q:8,r:8}]};
 f.layer.update([dark,dust]);assert.equal(f.host.dataset.terrainDarkMatterHexes,'2');assert.equal(f.host.dataset.terrainDarkMatterClusters,'1');
 assert.equal(f.host.dataset.terrainDustHexes,'1');assert.equal(f.host.dataset.terrainAnimatedPlanets,'0');assert.equal(f.frames.size,1);
 f.step(0);f.step(40);assert.equal(f.host.dataset.terrainAnimationFrames,'1');
 f.layer.update([]);assert.equal(f.host.dataset.terrainDarkMatterHexes,'0');assert.equal(f.frames.size,0);assert.equal(f.scene.children[0].children.length,0);f.layer.dispose();
});
test('enlarged atmospheric placement clears every playable cell and covers linked cells on every board shape',()=>{
 for(const map of Object.values(MAP_PRESETS))for(const edge of ['top','bottom','left','right']){
  const body={...newTerrainZone('planet',[],map),boardEdge:edge,curvature:2};
  // Compute the canonical edge first, independent of atmospheric placement.
  const surface=planetaryEdgeHexes(map,edge,2);body.hexes=surface;
  const occupied=new Set(surface.map(c=>c.q+','+c.r)),clear=[...boardHexes(map)].filter(c=>!occupied.has(c.q+','+c.r));
  const linked={type:'atmosphere',bodyId:body.id,hexes:[clear[0],clear.at(-1)]};
  const standard=planetGlobePlacement(map,body),partial=atmosphericPlanetPlacement(map,body,[linked]);
  assert.ok(partial.radius>=standard.radius);assert.equal(partial.atmosphereMode,'edge');assert.equal(partial.atmosphereHexCount,2);
  const full=atmosphericPlanetPlacement(map,body,[{...linked,hexes:clear}]);assert.equal(full.atmosphereMode,'full');
  for(const c of clear){const p=hexWorld(c.q,c.r),d=Math.hypot(p.x-full.x,p.z-full.z);assert.ok(d>=full.radius+Math.sqrt(3)*6-1e-6);assert.ok(d+12<=full.atmosphereRadius+1e-6);}
  assert.deepEqual(atmosphericPlanetPlacement(map,body,[{...linked,bodyId:'other'}]),standard);
  assert.equal(terrainModelPlan(map,[body,linked]).planets.find(o=>o.id===body.id).atmosphereMode,'edge');
 }
});
test('atmospheric shell fitting preserves original animation transforms and cached geometry/materials',()=>{
 const original=source(),material=new THREE.MeshBasicMaterial({color:0x76a9d8,transparent:true,opacity:.6});material.name='Atmosphere.002';
 const shell=new THREE.Mesh(new THREE.SphereGeometry(1.1,16,8),material);shell.name='Animated atmosphere';original.add(shell);
 const c=centreModel(original,20),copy=c.content.getObjectByName(shell.name);c.outer.position.set(30,0,-20);c.outer.updateWorldMatrix(true,true);
 const previousGeometry=copy.geometry,previousScale=copy.scale.clone(),previousPosition=copy.position.clone();
 const fit=fitPlanetAtmosphere(c.outer,{atmosphereRadius:30});
 assert.equal(fit.shells,1);assert.equal(fit.fallback,false);
 assert.notEqual(copy.geometry,previousGeometry);assert.notEqual(copy.material,material);assert.equal(material.opacity,.6);
 assert.equal(shell.geometry,previousGeometry);assert.deepEqual(copy.scale,previousScale);assert.deepEqual(copy.position,previousPosition);
 assert.equal(copy.material.depthWrite,false);
 const size=new THREE.Box3().setFromObject(copy,true).getSize(new THREE.Vector3());assert.ok(Math.abs(size.x-60)<1e-4);
 for(const r of fit.resources)r.dispose();
 const bare=centreModel(source(),20),fallback=fitPlanetAtmosphere(bare.outer,{atmosphereRadius:30});assert.equal(fallback.fallback,true);assert.equal(fallback.shells,0);assert.ok(bare.outer.getObjectByName('Atmosphere Envelope Fallback'));
 for(const r of fallback.resources)r.dispose();
});
test('linked atmosphere uses existing planet assets, preserves rotation, and clears on removal',async()=>{
 const f=fixture(()=>({ready:Promise.resolve(source()),release(){}})),body=newTerrainZone('planet',[],MAP_PRESETS.standard),zone={id:'atmo',type:'atmosphere',bodyId:body.id,hexes:[...boardHexes(MAP_PRESETS.standard)],thickness:1};
 f.layer.update([body,zone]);await settle();
 assert.equal(f.host.dataset.terrainAtmospherePlanets,'1');assert.equal(f.host.dataset.terrainAnimatedPlanets,'1');
 const [fit]=JSON.parse(f.host.dataset.terrainAtmosphereEnvelopes);assert.equal(fit.mode,'full');assert.equal(fit.fallback,false);assert.ok(fit.shells>=2);assert.ok(fit.atmosphereRadius>fit.radius);
 const globe=f.scene.getObjectByName('planet'),shell=f.scene.getObjectByName('Atmosphere.002');assert.ok(Math.abs(shell.getWorldScale(new THREE.Vector3()).x/globe.getWorldScale(new THREE.Vector3()).x-1.08)<1e-6,'Earth visual shell is not enlarged to rules radius');
 f.layer.update([body]);await settle();assert.equal(f.host.dataset.terrainAtmospherePlanets,'0');assert.deepEqual(JSON.parse(f.host.dataset.terrainAtmosphereEnvelopes),[]);
 f.layer.dispose();assert.equal(f.frames.size,0);
});

import {gravityFlowPlan,gravityTarget,gravityCandidates,gravityDistanceTo,GRAVITY_FLOW_LIMIT,GRAVITY_FLOW_PERIOD} from '../shared/terrain-gravity-flow.mjs';
import {createGravityFlowObject} from '../src/gravity-flow-object.js';
import {BLACK_HOLE_MODEL} from '../shared/terrain-models.mjs';
import {createBlackHoleFallback,prepareBlackHoleMaterials,BLACK_HOLE_PERIOD} from '../src/black-hole-object.js';
import {advanceHex} from '../shared/movement-rules.mjs';
test('gravity visual directions agree with rule candidates for edge, linked body and point',()=>{
 const map=MAP_PRESETS.standard,hexes=[{q:5,r:7},{q:6,r:7},{q:7,r:7},{q:5,r:7}],body=newTerrainZone('black-hole',[],map);
 const fields=[{id:'edge',type:'gravity',edge:1,strength:1,hexes},{id:'body',type:'gravity',bodyId:body.id,strength:4,hexes},{id:'point',type:'gravity',source:{q:9,r:8},strength:8,hexes}];
 const hazards=[body,...fields],plan=gravityFlowPlan(map,hazards);
 assert.equal(plan.hexCount,3);assert.equal(plan.fieldCount,3);assert.deepEqual(plan,gravityFlowPlan(map,[...hazards].reverse()));
 for(const t of plan.tracks){const target=gravityTarget(map,fields.find(f=>f.id===t.fieldId),hazards),cell={q:t.q,r:t.r},next=advanceHex(cell,t.direction);
 assert.ok(gravityCandidates(target,cell).some(c=>c.direction===t.direction));assert.ok(gravityDistanceTo(target,next)<gravityDistanceTo(target,cell));assert.ok(Math.abs(t.y)<=4);}
 assert.ok(plan.tracks.filter(t=>t.fieldId==='point').every(t=>t.cycles>1));
 assert.equal(gravityFlowPlan(map,[{...fields[0],bodyId:'missing'}]).tracks.length,0);
 const large=gravityFlowPlan(map,[0,1,2].map(i=>({id:'large'+i,type:'gravity',edge:i,strength:20,hexes:[...boardHexes(map)]})));
 assert.ok(large.tracks.length<=GRAVITY_FLOW_LIMIT);
});
test('gravity streams loop, dispose and toggle independently without asset requests',()=>{
 const field={id:'g',type:'gravity',edge:1,strength:3,hexes:[{q:5,r:7},{q:6,r:7}]},plan=gravityFlowPlan(MAP_PRESETS.standard,[field]),obj=createGravityFlowObject(plan),mesh=obj.root.children[0];
 assert.equal(mesh.geometry.instanceCount,plan.tracks.length);assert.equal(mesh.material.depthWrite,false);
 assert.ok(mesh.material.uniforms.uWidth.value>=2.5);assert.ok(mesh.material.uniforms.uLengthScale.value>1);
 obj.update(GRAVITY_FLOW_PERIOD/4);assert.equal(mesh.material.uniforms.uCycle.value,.25);obj.update(GRAVITY_FLOW_PERIOD*3/4);assert.equal(mesh.material.uniforms.uCycle.value,0);
 let disposed=0;mesh.geometry.addEventListener('dispose',()=>disposed++);mesh.material.addEventListener('dispose',()=>disposed++);obj.dispose();obj.dispose();assert.equal(disposed,2);
 const f=fixture(()=>{throw Error('gravity must not request a model');});f.layer.update([field]);assert.equal(f.host.dataset.terrainGravityHexes,'2');assert.equal(f.frames.size,1);
 f.layer.setGravityVisible(false);assert.equal(f.scene.children[0].getObjectByName('Gravity Well Flow').visible,false);f.layer.setGravityVisible(true);
 f.layer.update([]);assert.equal(f.frames.size,0);f.layer.dispose();
});
test('black hole fallback animates and swaps to supplied model without modifying cached materials',async()=>{
 const fallback=createBlackHoleFallback(10),ring=fallback.root.children[1].children[0];assert.equal(BLACK_HOLE_PERIOD,24);fallback.update(BLACK_HOLE_PERIOD/4);assert.notEqual(ring.material.uniforms.uAngle.value,0);fallback.update(BLACK_HOLE_PERIOD*3/4);assert.equal(ring.material.uniforms.uAngle.value,0);fallback.dispose();
 const src=source(),horizon=src.getObjectByName('planet');horizon.name='Object_5';src.animations=[new THREE.AnimationClip('DiskRotation',2,[new THREE.NumberKeyframeTrack('Object_5.rotation[y]',[0,2],[0,Math.PI*2])])];
 const disc=new THREE.Mesh(new THREE.RingGeometry(1.1,4.34,16),new THREE.MeshBasicMaterial({transparent:true,opacity:.8}));src.add(disc);
 const c=centreModel(src,20,[],'Object_5'),materials=prepareBlackHoleMaterials(c.outer);assert.equal(disc.material.opacity,.8);assert.equal(materials.length,1);assert.equal(materials[0].depthWrite,false);for(const m of materials)m.dispose();
 let resolve,release=0;const f=fixture(model=>{assert.equal(model.url,BLACK_HOLE_MODEL.url);return {ready:new Promise(r=>resolve=r),release(){release++;}};});
 const body=newTerrainZone('black-hole',[],MAP_PRESETS.standard);f.layer.update([body]);assert.ok(f.scene.children[0].getObjectByName('Black Hole Fallback'));
 resolve(src);await settle();assert.equal(f.host.dataset.terrainBlackHolesLoaded,'1');assert.equal(f.host.dataset.terrainAnimatedPlanets,'0');assert.equal(f.scene.children[0].getObjectByName('Black Hole Fallback'),undefined);
 f.layer.update([]);assert.equal(release,1);assert.equal(f.frames.size,0);f.layer.dispose();
});
test('missing black hole asset retains independent gravity and fallback',async()=>{
 const f=fixture(()=>({ready:Promise.reject(Error('missing')),release(){}})),body=newTerrainZone('black-hole',[],MAP_PRESETS.standard);
 f.layer.update([body,{id:'g',type:'gravity',bodyId:body.id,strength:2,hexes:[{q:5,r:7}]}]);await settle();
 assert.equal(f.host.dataset.terrainBlackHolesLoaded,'0');assert.ok(f.scene.children[0].getObjectByName('Black Hole Fallback'));assert.ok(f.scene.children[0].getObjectByName('Gravity Well Flow'));f.layer.dispose();
});

import {BLACK_HOLE_RENDER_PROFILE,BLACK_HOLE_RENDER_LAYER,markPlanetRenderLayer} from '../src/earth-render-profile.js';
test('black hole capture profile is isolated and preserves original named emissive material settings',()=>{
 const p=BLACK_HOLE_RENDER_PROFILE;assert.equal(p.exposure,2);assert.equal(p.bloom,.23284823284823286);assert.equal(p.bloomThreshold,0);assert.equal(p.bloomRadius,1);assert.equal(p.saturation,.9757449757449758);assert.equal(p.sunlight,0);
 const original=new THREE.MeshStandardMaterial({transparent:true,opacity:.5684423869190546});original.name='AccretionDisk_Emissive';
 const group=new THREE.Group(),mesh=new THREE.Mesh(new THREE.PlaneGeometry(),original);group.add(mesh);
 const resources=prepareBlackHoleMaterials(group);markPlanetRenderLayer(group,'blackHole');assert.equal(mesh.layers.mask,1<<BLACK_HOLE_RENDER_LAYER);assert.equal(mesh.material.emissiveIntensity,5.9891421266896625);assert.equal(mesh.material.opacity,.5684423869190546);assert.equal(original.emissiveIntensity,1);assert.equal(original.opacity,.5684423869190546);
 resources.forEach(m=>m.dispose());original.dispose();mesh.geometry.dispose();
});

import {energyCloudPlan,ENERGY_CLOUD_LIMITS,STORM_PERIOD_SECONDS} from '../shared/terrain-energy-clouds.mjs';
import {createNebulaObject,createElectromagneticStormObject} from '../src/energy-cloud-objects.js';
const energyCells=[{q:8,r:12},{q:9,r:12},{q:9,r:13}];
test('local cloud plans deduplicate, clip to board, respect schedules and ignore global storm backgrounds',()=>{
 const map=MAP_PRESETS.standard,nebula={id:'n',type:'nebula',hexes:[...energyCells,{q:999,r:999},{q:12,r:15}]},storm={id:'s',type:'electromagnetic-storm',hexes:energyCells,turns:[2,4]};
 const hazards=[nebula,{...nebula,id:'overlap',hexes:[energyCells[0]]},storm,{id:'battlefield-storm:1',type:'electromagnetic-storm',hexes:[{q:1,r:1}]}];
 const active=energyCloudPlan(map,hazards,2),quiet=energyCloudPlan(map,hazards,3);
 assert.equal(active.nebula.hexCount,4);assert.equal(active.nebula.clusterCount,2);
 assert.equal(active.storm.hexCount,3);assert.equal(active.storm.configuredHexCount,3);assert.equal(active.storm.clusterCount,1);
 assert.ok(active.storm.arcs.length>0);assert.equal(quiet.storm.hexCount,0);assert.equal(quiet.storm.configuredHexCount,3);assert.equal(quiet.storm.arcs.length,0);
 assert.deepEqual(active.nebula,quiet.nebula);assert.deepEqual(active,energyCloudPlan(map,[...hazards].reverse(),2));assert.deepEqual(active,energyCloudPlan(map,hazards,null));
 for(const w of active.nebula.wisps)assert.ok(Math.abs(w.y)<=11);
 for(const a of active.storm.arcs){
  const p=hexWorld(a.q,a.r);
  for(const [x,y,z] of a.points){assert.ok(Math.hypot(x-p.x,z-p.z)<=Math.sqrt(3)*6);assert.ok(Math.abs(y)<=7);}
 }
});
test('clouds and lightning have independent board caps and deterministic animation',()=>{
 const map=MAP_PRESETS['inner-rect'],hexes=[...boardHexes(map)],p=energyCloudPlan(map,[{id:'n',type:'nebula',hexes},{id:'s',type:'electromagnetic-storm',hexes}]);
 assert.equal(p.nebula.wisps.length,ENERGY_CLOUD_LIMITS.nebulaWisps);assert.equal(p.storm.wisps.length,ENERGY_CLOUD_LIMITS.stormWisps);assert.equal(p.storm.arcs.length,ENERGY_CLOUD_LIMITS.stormArcs);
 const nebula=createNebulaObject(p.nebula),storm=createElectromagneticStormObject(p.storm),bolt=storm.root.getObjectByName('Ambient Lightning');
 assert.equal(bolt.isMesh,true);assert.equal(bolt.isLineSegments,undefined);
 const vertices=p.storm.arcs.reduce((n,a)=>n+a.points.length*2,0),indices=p.storm.arcs.reduce((n,a)=>n+(a.points.length-1)*6,0);
 assert.equal(bolt.geometry.attributes.position.count,vertices);
 assert.equal(bolt.geometry.index.count,indices);
 assert.equal(bolt.geometry.attributes.aTangent.count,vertices);
 assert.equal(bolt.geometry.attributes.aSide.count,vertices);
 assert.ok(bolt.material.uniforms.uWidth.value>=3);
 assert.ok(p.nebula.wisps.every(w=>w.size>=23));assert.ok(p.storm.wisps.every(w=>w.size>=16));
 assert.ok(nebula.root.children.every(c=>c.children[0].material.uniforms.uOpacity.value>=.45));
 assert.ok(storm.root.children[0].children.every(c=>c.children[0].material.uniforms.uOpacity.value>=.25));
 assert.equal(bolt.material.depthWrite,false);assert.equal(bolt.material.depthTest,true);
 storm.update(3);assert.equal(bolt.material.uniforms.uCycle.value,.25);storm.update(STORM_PERIOD_SECONDS-3);assert.equal(bolt.material.uniforms.uCycle.value,0);
 const mesh=nebula.root.children[0].children[0];nebula.update(30);assert.ok(Math.abs(mesh.material.uniforms.uCycle.value-Math.PI/2)<1e-8);
 let disposed=0;bolt.geometry.addEventListener('dispose',()=>disposed++);bolt.material.addEventListener('dispose',()=>disposed++);storm.dispose();storm.dispose();assert.equal(disposed,2);nebula.dispose();
});
test('placed energy clouds coexist and use the terrain scheduler; inactive turns suppress lightning',()=>{
 const f=fixture(()=>{throw Error('energy clouds must not request external models');}),hazards=[{id:'n',type:'nebula',hexes:energyCells},{id:'s',type:'electromagnetic-storm',hexes:energyCells,turns:[2]}];
 f.layer.update(hazards,'high',2);assert.equal(f.host.dataset.terrainNebulaHexes,'3');assert.equal(f.host.dataset.terrainStormHexes,'3');assert.equal(f.frames.size,1);
 const root=f.scene.children[0];assert.ok(root.getObjectByName('Nebula Volume'));assert.ok(root.getObjectByName('Electromagnetic Storm Volume'));f.step(0);f.step(40);
 assert.equal(f.host.dataset.terrainAnimationFrames,'1');f.layer.update(hazards,'high',2);assert.equal(f.host.dataset.terrainAnimationFrames,'1');
 f.layer.update(hazards,'high',3);assert.equal(f.host.dataset.terrainStormHexes,'0');assert.equal(f.host.dataset.terrainStormConfiguredHexes,'3');assert.equal(root.getObjectByName('Electromagnetic Storm Volume'),undefined);assert.ok(root.getObjectByName('Nebula Volume'));
 f.layer.update([]);assert.equal(f.frames.size,0);assert.equal(root.children.length,0);f.layer.dispose();
});

import {rapidsModelPlan,RAPIDS_PERIOD_SECONDS,RAPIDS_RIBBON_LIMIT,RAPIDS_CHUNK_HEXES} from '../shared/terrain-hyperspace-rapids.mjs';
import {createHyperspaceRapidsObject} from '../src/hyperspace-rapids-object.js';
import {hyperspaceMapObjects} from '../shared/hyperspace-map-objects.mjs';
const rapidsObject=(id,hexes,flowDirection=1,severity=4)=>({id,kind:'zone',hyperspaceKind:'rapids',hexes,flowDirection,severity});
test('rapids use public scenario metadata without ship-specific resistance or label parsing',()=>{
 const s={scenario:{hyperspaceRapids:[{id:'r',hexes:[{q:8,r:12}],flowDirection:5,severity:7,resistanceByOwner:{private:2}}]}};
 const [p]=hyperspaceMapObjects(s);assert.equal(p.hyperspaceKind,'rapids');assert.equal(p.flowDirection,5);assert.equal(p.severity,7);assert.equal(p.resistanceByOwner,undefined);
 assert.notEqual(p.hexes,s.scenario.hyperspaceRapids[0].hexes);
 const plan=rapidsModelPlan(MAP_PRESETS.standard,[{...p,label:'unrelated text'}]);assert.equal(plan.hexCount,1);assert.equal(plan.fieldCount,1);
 assert.deepEqual(plan,rapidsModelPlan(MAP_PRESETS.standard,[p]));
 assert.equal(rapidsModelPlan(MAP_PRESETS.standard,[{...p,hyperspaceKind:undefined}]).tracks.length,0);
});
test('rapids ribbons align with all six authoritative flow directions',()=>{
 const map=MAP_PRESETS.standard,p={q:9,r:15},a=hexWorld(p.q,p.r);
 for(let d=0;d<6;d++){
  const next=advanceHex(p,d),b=hexWorld(next.q,next.r),length=Math.hypot(b.x-a.x,b.z-a.z);
  const plan=rapidsModelPlan(map,[rapidsObject('r',[p,next],d,4)]);
  assert.equal(plan.hexCount,2);assert.equal(plan.chunkCount,1);
  for(const t of plan.tracks){assert.ok(Math.abs(t.dx-(b.x-a.x)/length)<1e-9);assert.ok(Math.abs(t.dz-(b.z-a.z)/length)<1e-9);assert.ok(Math.abs(t.length-2*length)<1e-9);assert.ok(Math.abs(t.y)<=4.5);}
 }
});
test('rapids stay within contiguous painted runs and share lane phase at chunk boundaries',()=>{
 const map=MAP_PRESETS.standard,start={q:3,r:5},d=Array.from({length:6},(_,i)=>i).find(i=>advanceHex(start,i).q===start.q+1&&advanceHex(start,i).r===start.r);
 assert.notEqual(d,undefined);
 const run=Array.from({length:12},(_,i)=>({q:3+i,r:5})),isolated={q:17,r:5};
 const cells=[...run,isolated,run[0],{q:999,r:999}],p=rapidsModelPlan(map,[rapidsObject('r',cells,d,10)]);
 assert.equal(p.hexCount,13);assert.equal(p.chunkCount,3);
 const lane=p.tracks.filter(t=>t.lane===0),first=lane[0],second=lane[1];
 assert.equal(first.hexes.length,RAPIDS_CHUNK_HEXES);assert.equal(first.tail,false);assert.equal(second.head,false);assert.equal(second.tail,true);
 assert.equal(first.phase,second.phase);assert.equal(first.width,second.width);assert.equal(first.y,second.y);
 assert.ok(Math.abs(first.x+first.dx*first.length/2-(second.x-second.dx*second.length/2))<1e-8);
 assert.ok(Math.abs(first.z+first.dz*first.length/2-(second.z-second.dz*second.length/2))<1e-8);
 assert.equal(lane[2].hexes.length,1);assert.ok(lane[2].head&&lane[2].tail);
 assert.deepEqual(p,rapidsModelPlan(map,[rapidsObject('r',[...cells].reverse(),d,10)]));
});
test('rapids severity changes speed, turbulence, density and intensity; board cap is deterministic',()=>{
 const map=MAP_PRESETS.standard,hexes=[{q:8,r:12},{q:9,r:12}],weak=rapidsModelPlan(map,[rapidsObject('r',hexes,1,1)]),strong=rapidsModelPlan(map,[rapidsObject('r',hexes,1,10)]);
 assert.ok(strong.tracks.length>weak.tracks.length);assert.ok(strong.tracks[0].cycles>weak.tracks[0].cycles);assert.ok(strong.tracks[0].intensity>weak.tracks[0].intensity);assert.ok(strong.tracks[0].turbulence>weak.tracks[0].turbulence);
 const huge=MAP_PRESETS['inner-rect'],cells=[...boardHexes(huge)],p=rapidsModelPlan(huge,[rapidsObject('r',cells,1,10)]);
 assert.equal(p.hexCount,cells.length);assert.ok(p.tracks.length<=RAPIDS_RIBBON_LIMIT);assert.ok(p.tracks.length>0);
 assert.deepEqual(p,rapidsModelPlan(huge,[rapidsObject('r',[...cells].reverse(),1,10)]));
});
test('rapids renderer is a batched 3D strip with exact loop and resource cleanup',()=>{
 const p=rapidsModelPlan(MAP_PRESETS.standard,[rapidsObject('r',[{q:8,r:12}],1,6)]),obj=createHyperspaceRapidsObject(p),mesh=obj.root.children[0];
 assert.equal(mesh.geometry.instanceCount,p.tracks.length);assert.equal(mesh.geometry.attributes.aOrigin.count,p.tracks.length);assert.equal(mesh.material.depthWrite,false);assert.equal(mesh.material.depthTest,true);
 obj.update(3);assert.equal(mesh.material.uniforms.uCycle.value,.25);obj.update(RAPIDS_PERIOD_SECONDS-3);assert.equal(mesh.material.uniforms.uCycle.value,0);
 let disposed=0;mesh.geometry.addEventListener('dispose',()=>disposed++);mesh.material.addEventListener('dispose',()=>disposed++);obj.dispose();obj.dispose();assert.equal(disposed,2);
});
test('rapids integrate with terrain scheduler, update from projected objects, and require no asset loads',()=>{
 const f=fixture(()=>{throw Error('rapids must not acquire models');}),objects=[rapidsObject('r',[{q:8,r:12},{q:9,r:12}],1,4)];
 f.layer.update([],'high',1,objects);assert.equal(f.host.dataset.terrainRapidsHexes,'2');assert.equal(f.host.dataset.terrainRapidsFields,'1');assert.ok(Number(f.host.dataset.terrainRapidsRibbons)>0);
 const root=f.scene.children[0],obj=root.getObjectByName('Hyperspace Rapids');assert.ok(obj);assert.equal(f.frames.size,1);
 f.step(0);f.step(40);assert.equal(f.host.dataset.terrainAnimationFrames,'1');
 f.layer.update([],'high',2,structuredClone(objects));assert.equal(root.getObjectByName('Hyperspace Rapids'),obj);
 f.layer.update([],'high',2,[{...objects[0],severity:10,flowDirection:4}]);assert.notEqual(root.getObjectByName('Hyperspace Rapids'),obj);
 f.layer.update([],'high',2,[]);assert.equal(f.host.dataset.terrainRapidsHexes,'0');assert.equal(root.children.length,0);assert.equal(f.frames.size,0);f.layer.dispose();
});

import {waveformModelPlan,WAVEFORM_PERIOD_SECONDS,WAVEFORM_HEIGHT,WAVEFORM_SEGMENT_LIMIT,WAVEFORM_CHUNK_HEXES} from '../shared/terrain-hyperspace-waveforms.mjs';
import {createHyperspaceWaveformObject} from '../src/hyperspace-waveform-object.js';
const waveformObject=(id,hexes,speed=0,direction=1)=>({id,kind:'zone',hyperspaceKind:'waveform',hexes,speed,direction});
test('waveform projection uses live state, not the original scenario geometry',()=>{
 const s={scenario:{hyperspaceWaveforms:[{id:'w',hexes:[{q:2,r:10}],speed:2,direction:1}]},hyperspaceWaveformState:{fields:[{id:'w',hexes:[{q:4,r:10}],speed:2,direction:1}]}};
 const [w]=hyperspaceMapObjects(s);assert.equal(w.hyperspaceKind,'waveform');assert.equal(w.speed,2);assert.equal(w.direction,1);assert.deepEqual(w.hexes,[{q:4,r:10}]);assert.notEqual(w.hexes,s.hyperspaceWaveformState.fields[0].hexes);
 const [p]=waveformModelPlan(MAP_PRESETS.standard,[w]).segments;assert.deepEqual({x:p.x,z:p.z},hexWorld(4,10));assert.equal(p.moveX,1);assert.equal(p.moveZ,0);
});
test('waveform plan joins all three row axes without seams and keeps movement direction independent',()=>{
 const map=MAP_PRESETS.standard;
 for(let d=0;d<3;d++){
  const cells=[{q:3,r:15}];for(let i=1;i<12;i++)cells.push(advanceHex(cells.at(-1),d));
  const obj=waveformObject('w',cells,3,(d+2)%6),p=waveformModelPlan(map,[obj]),[a,b]=p.segments;
  assert.equal(p.hexCount,12);assert.equal(p.segmentCount,2);assert.equal(a.hexes.length,WAVEFORM_CHUNK_HEXES);assert.equal(a.head,true);assert.equal(a.tail,false);assert.equal(b.head,false);assert.equal(b.tail,true);
  assert.equal(a.phase,b.phase);assert.ok(Math.abs(a.x+a.dx*a.length/2-b.x+b.dx*b.length/2)<1e-8);assert.ok(Math.abs(a.z+a.dz*a.length/2-b.z+b.dz*b.length/2)<1e-8);
  assert.ok(Math.abs(a.offset+a.length/2-b.offset+b.length/2)<1e-8);
  const step=advanceHex({q:0,r:0},obj.direction),move=hexWorld(step.q,step.r),len=Math.hypot(move.x,move.z);
  assert.ok(Math.abs(a.moveX-move.x/len)<1e-9);assert.ok(Math.abs(a.moveZ-move.z/len)<1e-9);
  assert.deepEqual(p,waveformModelPlan(map,[{...obj,hexes:[...cells].reverse()}]));
 }
});
test('waveforms clip to both board shapes, preserve gaps and reject non-straight rows',()=>{
 for(const map of [MAP_PRESETS.standard,MAP_PRESETS['standard-rect']]){
  const first=boardHexAt(map,0,5),cells=[{q:-1,r:first.r},first,{q:1,r:first.r},{q:3,r:first.r},{q:3,r:first.r}],p=waveformModelPlan(map,[waveformObject('w',cells)]);
  assert.equal(p.hexCount,3);assert.equal(p.segments.length,2);assert.deepEqual(p.segments.map(x=>x.hexes.length),[2,1]);assert.ok(p.segments.every(x=>x.head&&x.tail));
 }
 const map=MAP_PRESETS.standard;
 assert.equal(waveformModelPlan(map,[waveformObject('bad',[{q:2,r:3},{q:3,r:4}])]).segments.length,0);
 assert.equal(waveformModelPlan(map,[waveformObject('off',[{q:-2,r:0}])]).segments.length,0);
 const p=waveformModelPlan(map,[waveformObject('a',[{q:4,r:10},{q:4,r:11}]),waveformObject('b',[{q:4,r:10},{q:5,r:10}])]);
 assert.equal(p.fieldCount,2);assert.equal(p.hexCount,3);assert.equal(p.segments.length,2);
 const huge=MAP_PRESETS['inner-rect'],fields=Array.from({length:32},(_,q)=>waveformObject('row'+q,Array.from({length:128},(_,i)=>boardHexAt(huge,q,i))));
 assert.equal(waveformModelPlan(huge,fields).segments.length,WAVEFORM_SEGMENT_LIMIT);
});
test('waveform surfaces loop, direction markers only appear on moving fields, resources dispose once',()=>{
 const map=MAP_PRESETS.standard,cells=[{q:4,r:10},{q:4,r:11}],staticObj=createHyperspaceWaveformObject(waveformModelPlan(map,[waveformObject('static',cells)]));
 assert.equal(staticObj.root.children.length,2);assert.equal(staticObj.root.getObjectByName('Waveform Travel Direction'),undefined);staticObj.dispose();
 const plan=waveformModelPlan(map,[waveformObject('moving',cells,2,1)]),obj=createHyperspaceWaveformObject(plan),fold=obj.root.children[0],ridge=obj.root.children[1],markers=obj.root.children[2];
 assert.equal(fold.geometry.instanceCount,1);assert.equal(ridge.geometry.instanceCount,1);assert.equal(fold.geometry.attributes.aShape.getW(0),WAVEFORM_HEIGHT);
 assert.equal(fold.material.depthWrite,false);assert.equal(ridge.material.depthTest,true);assert.equal(markers.geometry.attributes.position.count,6);
 obj.update(3);assert.equal(fold.material.uniforms.uCycle.value,.25);assert.equal(ridge.material.uniforms.uCycle.value,.25);obj.update(WAVEFORM_PERIOD_SECONDS-3);assert.equal(fold.material.uniforms.uCycle.value,0);
 let count=0;for(const mesh of obj.root.children){mesh.geometry.addEventListener('dispose',()=>count++);mesh.material.addEventListener('dispose',()=>count++);}obj.dispose();obj.dispose();assert.equal(count,6);
});
test('waveform renderer relocates on authoritative updates and releases resources when leaving the board',()=>{
 const f=fixture(()=>{throw Error('waveform must not request models');}),w=waveformObject('w',[{q:4,r:10},{q:4,r:11}],2,1);
 f.layer.update([],'high',1,[w]);const root=f.scene.children[0],obj=root.getObjectByName('Hyperspace Waveforms'),before=JSON.parse(f.host.dataset.terrainWaveformPlacement);
 assert.ok(obj);assert.equal(f.host.dataset.terrainWaveformHexes,'2');assert.equal(f.frames.size,1);f.step(0);f.step(40);assert.equal(f.host.dataset.terrainAnimationFrames,'1');
 f.layer.update([],'high',2,[structuredClone(w)]);assert.equal(root.getObjectByName('Hyperspace Waveforms'),obj);
 f.layer.update([],'high',2,[{...w,hexes:w.hexes.map(p=>advanceHex(advanceHex(p,1),1))}]);
 const after=JSON.parse(f.host.dataset.terrainWaveformPlacement);assert.notEqual(root.getObjectByName('Hyperspace Waveforms'),obj);assert.ok(Math.abs(after[0].x-before[0].x-Math.sqrt(3)*24)<1e-8);assert.equal(after[0].z,before[0].z);
 f.layer.update([],'high',3,[{...w,hexes:[{q:100,r:10}]}]);assert.equal(f.host.dataset.terrainWaveformHexes,'0');assert.equal(root.children.length,0);assert.equal(f.frames.size,0);f.layer.dispose();
});

import {whirlpoolModelPlan,WHIRLPOOL_PERIOD_SECONDS,WHIRLPOOL_STREAM_LIMIT,WHIRLPOOL_BANDS} from '../shared/terrain-hyperspace-whirlpool.mjs';
import {createHyperspaceWhirlpoolObject} from '../src/hyperspace-whirlpool-object.js';
import {whirlpoolRange,whirlpoolStep} from '../shared/hyperspace-hazards.mjs';
const whirlpoolObject=(centre={q:9,r:15},clockwise=true)=>({id:'hyperspace:vortex',kind:'zone',hyperspaceKind:'whirlpool',centre,clockwise,hexes:[centre]});
test('whirlpool uses public singularity and rotation, not label or hidden unit state',()=>{
 const w={id:'vortex',centre:{q:9,r:15},clockwise:false},s={scenario:{hyperspaceWhirlpool:w},hyperspaceWhirlpoolState:{preTurn:1,postTurn:1}};
 const [o]=hyperspaceMapObjects(s);assert.equal(o.hyperspaceKind,'whirlpool');assert.equal(o.clockwise,false);assert.deepEqual(o.centre,w.centre);assert.notEqual(o.centre,w.centre);assert.equal(o.preTurn,undefined);
 assert.equal(hyperspaceMapObjects({scenario:s.scenario}).length,0);
 assert.deepEqual(whirlpoolModelPlan(MAP_PRESETS.standard,[o]),whirlpoolModelPlan(MAP_PRESETS.standard,[{...o,label:'not a direction'}]));
 assert.equal(whirlpoolModelPlan(MAP_PRESETS.standard,[whirlpoolObject({q:-1,r:0})]).centre,null);
});
test('whirlpool coverage is exact for all board shapes and all three range bands',()=>{
 for(const map of Object.values(MAP_PRESETS)){
  const centre=boardHexAt(map,Math.floor(map.columns/2),Math.floor(map.rows/2)),o=whirlpoolObject(centre),p=whirlpoolModelPlan(map,[o]),counts=[0,0,0];
  const expected=[...boardHexes(map)].filter(c=>{const r=whirlpoolRange(c,o);if(r<1||r>50)return false;counts[r<=10?0:r<=30?1:2]++;return true;});
  assert.equal(p.hexCount,expected.length);assert.deepEqual(p.bandCounts,counts);assert.deepEqual(p.cells.map(c=>({q:c.q,r:c.r})),expected);
  assert.ok(p.cells.every(c=>c.range===whirlpoolRange(c,o)&&c.band===(c.range<=10?0:c.range<=30?1:2)));
  assert.ok(p.streams.length<=WHIRLPOOL_STREAM_LIMIT);assert.ok(p.boundaries.every(b=>b.band>=0&&b.band<3&&Math.abs(Math.hypot(b.from[0]-b.to[0],b.from[2]-b.to[2])-12)<1e-8));
  if(map.columns===80)assert.ok(counts.every(c=>c>0));
 }
 assert.deepEqual(WHIRLPOOL_BANDS,[10,30,50]);
});
test('whirlpool streams follow the exact tangential and inward rule steps in either rotation',()=>{
 const map=MAP_PRESETS.standard;
 for(const clockwise of [true,false]){
  const o=whirlpoolObject({q:9,r:15},clockwise),p=whirlpoolModelPlan(map,[o]);
  assert.deepEqual(p,whirlpoolModelPlan(map,[structuredClone(o)]));assert.ok(p.streams.some(s=>s.inward));assert.ok(p.streams.some(s=>!s.inward));
  for(const s of p.streams){
   const a=hexWorld(s.q,s.r),next=whirlpoolStep(s,o.centre,{clockwise,inward:s.inward}),b=hexWorld(next.q,next.r),len=Math.hypot(b.x-a.x,b.z-a.z);
   assert.ok(len>0);assert.ok(Math.abs(s.dx-(b.x-a.x)/len)<1e-9);assert.ok(Math.abs(s.dz-(b.z-a.z)/len)<1e-9);assert.ok(Math.abs(s.y)<=6.5);
   if(s.inward)assert.ok(whirlpoolRange(next,o)<s.range);
  }
 }
 const clockwise=whirlpoolModelPlan(map,[whirlpoolObject()]),anti=whirlpoolModelPlan(map,[whirlpoolObject({q:9,r:15},false)]);
 assert.deepEqual(clockwise.cells,anti.cells);assert.notDeepEqual(clockwise.streams,anti.streams);
 assert.ok(clockwise.streams.filter(s=>s.band===0).every(s=>s.cycles===6&&s.intensity===.78));
});
test('whirlpool core, spiral field and streams share an exact loop, with optional range boundaries',()=>{
 const p=whirlpoolModelPlan(MAP_PRESETS.standard,[whirlpoolObject()]),o=createHyperspaceWhirlpoolObject(p);
 const ground=o.root.getObjectByName('Whirlpool Spiral Field'),ribbons=o.root.getObjectByName('Whirlpool Directional Streams'),core=o.root.getObjectByName('Whirlpool Singularity'),boundaries=o.root.getObjectByName('Whirlpool Influence Boundaries');
 assert.equal(ground.geometry.instanceCount,p.cells.length);assert.equal(ribbons.geometry.instanceCount,p.streams.length);assert.equal(core.position.x,p.centre.x);assert.equal(core.position.z,p.centre.z);assert.equal(core.material.uniforms.uSpin.value,1);assert.equal(core.material.depthWrite,false);
 assert.equal(boundaries.geometry.attributes.position.count,p.boundaries.length*2);o.setBoundariesVisible(false);assert.equal(boundaries.visible,false);o.setBoundariesVisible(true);assert.equal(boundaries.visible,true);
 o.update(6);for(const mesh of [ground,ribbons,core])assert.equal(mesh.material.uniforms.uCycle.value,.25);o.update(WHIRLPOOL_PERIOD_SECONDS-6);assert.equal(ground.material.uniforms.uCycle.value,0);
 let disposed=0;for(const child of o.root.children){child.geometry.addEventListener('dispose',()=>disposed++);child.material.addEventListener('dispose',()=>disposed++);}o.dispose();o.dispose();assert.equal(disposed,10);
 const reversed=createHyperspaceWhirlpoolObject(whirlpoolModelPlan(MAP_PRESETS.standard,[whirlpoolObject({q:9,r:15},false)]));assert.equal(reversed.root.getObjectByName('Whirlpool Spiral Field').material.uniforms.uSpin.value,-1);assert.equal(reversed.root.getObjectByName('Whirlpool Singularity').material.uniforms.uSpin.value,-1);reversed.dispose();
});
test('whirlpool integrates with terrain scheduler and preserves boundary preference on rebuild',()=>{
 const f=fixture(()=>{throw Error('whirlpool must not load assets');}),o=whirlpoolObject();
 f.layer.update([],'high',1,[o]);const root=f.scene.children[0],first=root.getObjectByName('Hyperspace Whirlpool');
 assert.ok(first);assert.equal(f.host.dataset.terrainWhirlpoolDirection,'clockwise');assert.ok(Number(f.host.dataset.terrainWhirlpoolHexes)>0);assert.equal(f.frames.size,1);
 f.step(0);f.step(40);assert.equal(f.host.dataset.terrainAnimationFrames,'1');
 f.layer.setWhirlpoolBoundariesVisible(false);assert.equal(first.getObjectByName('Whirlpool Influence Boundaries').visible,false);
 f.layer.update([],'high',2,[structuredClone(o)]);assert.equal(root.getObjectByName('Hyperspace Whirlpool'),first);
 f.layer.update([],'high',2,[{...o,clockwise:false}]);const second=root.getObjectByName('Hyperspace Whirlpool');assert.notEqual(second,first);assert.equal(f.host.dataset.terrainWhirlpoolDirection,'anticlockwise');assert.equal(second.getObjectByName('Whirlpool Influence Boundaries').visible,false);
 f.layer.update([],'high',3,[]);assert.equal(f.host.dataset.terrainWhirlpoolHexes,'0');assert.equal(root.children.length,0);assert.equal(f.frames.size,0);f.layer.dispose();
});

import {makeBlackHoleField} from '../shared/black-hole-battlefield.mjs';
import {terrainDisplayObjects} from '../shared/terrain-models.mjs';
test('black hole map places one model at its lethal central hex with automatic full-board gravity',()=>{
 const map=MAP_PRESETS.standard,h=makeBlackHoleField(map,4),p=terrainModelPlan(map,[h]),[body]=p.planets;
 assert.equal(p.planets.length,1);assert.equal(body.model.id,BLACK_HOLE_MODEL.id);assert.deepEqual({x:body.x,z:body.z},hexWorld(h.source.q,h.source.r));assert.equal(body.radius,Math.sqrt(3)*6);
 const display=terrainDisplayObjects([h]);assert.equal(display.find(o=>o.kind==='black-hole').hexes.length,1);assert.equal(display.find(o=>o.kind==='gravity').overlay,false);
 const f=fixture(()=>({ready:Promise.reject(Error('fallback')),release(){}}));f.layer.update([h]);
 assert.equal(f.host.dataset.terrainBlackHoles,'1');assert.equal(f.host.dataset.terrainGravityHexes,'640');assert.ok(Number(f.host.dataset.terrainGravityStreams)>0);
 const root=f.scene.children[0],fallback=root.getObjectByName('Black Hole Fallback');assert.ok(fallback);assert.equal(fallback.position.x,body.x);assert.equal(fallback.position.z,body.z);
 f.layer.update([]);assert.equal(f.host.dataset.terrainGravityHexes,'0');assert.equal(root.children.length,0);assert.equal(f.frames.size,0);f.layer.dispose();
});

function meteorLibrary(){
 const library=new THREE.Group(),geometry=new THREE.IcosahedronGeometry(1,0),material=new THREE.MeshBasicMaterial();
 for(let i=0;i<10;i++){const piece=new THREE.Group();piece.add(new THREE.Mesh(geometry,material));library.add(piece);}
 return {library,geometry,material};
}
const meteorZone={id:'swarm',type:'meteor-swarm',hexes:[{q:3,r:4},{q:4,r:4}]};
test('diagnostic meteor baseline animates immediately, swaps to shared textured models and releases on removal',async()=>{
 const {library,geometry,material}=meteorLibrary();let resolve,leases=0,releases=0;
 const f=fixture(model=>{assert.equal(model.url,'/models/terrain/asteroid-rocks.glb.gz');leases++;return {ready:new Promise(r=>resolve=r),release(){releases++;}};},null,{legacyMeteorVariants:true});
 f.layer.update([meteorZone]);assert.equal(f.host.dataset.terrainMeteorHexes,'2');assert.equal(f.host.dataset.terrainMeteorClusters,'1');assert.equal(f.host.dataset.terrainMeteorRocks,'85');assert.equal(f.host.dataset.terrainMeteorProxy,'85');assert.equal(f.frames.size,1);
 f.step(0);f.step(40);assert.equal(f.host.dataset.terrainAnimationFrames,'1');
 resolve(library);await settle();
 assert.equal(f.host.dataset.terrainMeteorLoaded,'1');assert.equal(f.host.dataset.terrainMeteorDetailed,'85');assert.equal(f.host.dataset.terrainMeteorProxy,'0');assert.equal(f.host.dataset.terrainAnimatedPlanets,'0');assert.equal(f.frames.size,1);
 assert.equal(f.scene.children[0].children.length,1);f.layer.update([meteorZone]);assert.equal(leases,1);assert.equal(f.host.dataset.terrainAnimationFrames,'1');
 f.layer.update([]);assert.equal(releases,1);assert.equal(f.frames.size,0);assert.equal(f.scene.children[0].children.length,0);assert.equal(f.host.dataset.terrainMeteorRocks,'0');
 f.layer.dispose();geometry.dispose();material.dispose();
});
test('meteor fallback continues animating on load failure; stale completion cannot resurrect removed terrain',async()=>{
 let releases=0;const failed=fixture(()=>({ready:Promise.reject(Error('offline')),release(){releases++;}}),null,{legacyMeteorVariants:true});
 failed.layer.update([meteorZone]);await settle();assert.equal(failed.host.dataset.terrainMeteorLoaded,'0');assert.equal(failed.host.dataset.terrainModelsUnavailable,'1');assert.equal(failed.frames.size,1);failed.step(0);failed.step(40);assert.equal(failed.host.dataset.terrainAnimationFrames,'1');
 failed.layer.dispose();assert.equal(releases,1);
 const {library,geometry,material}=meteorLibrary();let resolve;
 const stale=fixture(()=>({ready:new Promise(r=>resolve=r),release(){releases++;}}),null,{legacyMeteorVariants:true});
 stale.layer.update([meteorZone]);stale.layer.update([]);resolve(library);await settle();assert.equal(stale.scene.children[0].children.length,0);assert.equal(stale.frames.size,0);assert.equal(releases,2);
 stale.layer.dispose();geometry.dispose();material.dispose();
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
  assert.equal(f.host.dataset.terrainModelsUnavailable,'0');
  const batches=[];f.scene.traverse(o=>{if(o.isInstancedMesh)batches.push(o);});
  const cells=terrainModelPlan(MAP_PRESETS.standard,[field(n)]).asteroids;
  const expectedChunks=n<=32?1:new Set(cells.map(c=>Math.floor(c.x/192)+':'+Math.floor(c.z/192))).size;
  assert.equal(batches.length,expectedChunks);assert.equal(f.host.dataset.terrainAsteroidBatches,String(expectedChunks));
  assert.equal(batches.reduce((sum,m)=>sum+m.count,0),n*asteroidFieldDensity(n));
  for(const mesh of batches){assert.equal(mesh.geometry,rock.geometry);assert.equal(mesh.material,rock.material);assert.equal(mesh.material.map,rock.material.map);assert.ok(mesh.boundingSphere&&mesh.boundingBox);}
 }
 assert.ok(urls.every(url=>url==='/models/terrain/asteroid-rocks.glb.gz'));
 f.layer.update([]);assert.equal(released.length,urls.length);assert.equal(f.host.dataset.terrainTexturedAsteroidHexes,'0');assert.equal(f.scene.children[0].children.length,0);
 f.layer.dispose();
});
test('adaptive density is bounded for large fields, with stable per-hex transforms and varied rotations',()=>{
 assert.deepEqual([1,5,6,20,21,50,51,100,101,640,10240].map(hexCount=>asteroidFieldDensity(hexCount)),[48,48,32,32,20,20,12,12,11,1,1]);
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
 assert.equal(f.scene.children[0].children[0].children[0].count,12*asteroidFieldDensity(12));assert.equal(release,1);f.layer.dispose();
 const stale=fixture(()=>({ready:new Promise(r=>resolve=r),release(){release++;}}));
 stale.layer.update([field(12)]);stale.layer.update([]);resolve(rockLibrary());await settle();
 assert.equal(stale.scene.children[0].children.length,0);assert.equal(stale.host.dataset.terrainTexturedAsteroidHexes,'0');assert.equal(release,2);stale.layer.dispose();
});

test('asteroid fields respect tactical density and performance proxy-only mode',async()=>{
 const library=rockLibrary(),urls=[];
 const acquire=model=>{urls.push(model.url);return {ready:Promise.resolve(library),release(){}};};
 const balanced=fixture(acquire,{density:.5,detailed:true,loads:1,fps:24,animateAt:100});
 balanced.layer.update([field(12)]);await settle();
 assert.equal(balanced.host.dataset.terrainTexturedAsteroidHexes,'12');assert.equal(balanced.host.dataset.terrainAsteroidInstances,'192');assert.equal(urls.length,1);balanced.layer.dispose();
 const performance=fixture(acquire,{density:.25,detailed:false,loads:1,fps:15,animateAt:100});
 performance.layer.update([field(12)]);await settle();
 assert.equal(performance.host.dataset.terrainTexturedAsteroidHexes,'0');assert.equal(performance.host.dataset.terrainModelsUnavailable,'0');assert.equal(urls.length,1);
 const batches=[];performance.scene.traverse(o=>{if(o.isInstancedMesh)batches.push(o);});assert.equal(batches.length,1);assert.equal(batches[0].count,96);performance.layer.dispose();
});

// Orthographic camera mirrors the tactical renderer; off-screen position and
// projected physical-pixel size can be tested independently of wall time.
function celestialCamera(span,x=0){const c=new THREE.OrthographicCamera(-span/2,span/2,span/2,-span/2,.1,1e7);c.position.set(x,10000,0);c.lookAt(x,0,0);c.updateProjectionMatrix();c.updateMatrixWorld();return c;}
const celestialGraphics={density:.5,detailed:true,loads:1,fps:24,animateAt:100};
const moon={id:'clock-moon',type:'moon',modelId:'planet-barren',hexes:[{q:5,r:7}]};
const closeAngle=(object,expected)=>assert.ok(Math.abs(object.rotation.y-expected)<1e-5,object.rotation.y+' != '+expected);
test('celestial clock advances at one hour despite distant/off-camera views, hidden time and terrain rebuild',async()=>{
 const f=fixture(()=>({ready:Promise.resolve(source()),release(){}}),celestialGraphics);
 f.layer.setView(celestialCamera(100000,1000000),800,600);
 f.layer.update([moon]);await settle();assert.equal(f.host.dataset.terrainActiveAnimations,'1');
 f.step(0);f.step(900000);closeAngle(f.scene.getObjectByName('planet'),Math.PI/2);
 f.show(false);assert.equal(f.frames.size,0);f.step(1800000);f.show(true);f.step(2700000);closeAngle(f.scene.getObjectByName('planet'),Math.PI*1.5);f.step(2700100);
 closeAngle(f.scene.getObjectByName('planet'),2*Math.PI*2700.1/3600);
 f.layer.update([moon],'standard');await settle();closeAngle(f.scene.getObjectByName('planet'),2*Math.PI*2700.1/3600);
 f.layer.setView(celestialCamera(100000),800,600);f.step(3600000);f.step(3600100);
 closeAngle(f.scene.getObjectByName('planet'),2*Math.PI*.1/3600);
 f.layer.dispose();assert.equal(f.frames.size,0);
 const recreated=fixture(()=>({ready:Promise.resolve(source()),release(){}}),celestialGraphics,{initialTime:900000});
 recreated.layer.update([moon]);await settle();closeAngle(recreated.scene.getObjectByName('planet'),Math.PI/2);recreated.layer.dispose();
});
test('planet texture LOD retains the current textured object during a load, shares the clock and releases old assets',async()=>{
 const urls=[],released=[];let resolve;const f=fixture(model=>{urls.push(model.url);return {ready:model.quality==='standard'?new Promise(r=>resolve=r):Promise.resolve(source()),release(){released.push(model.url);}};},celestialGraphics);
 f.layer.setView(celestialCamera(40),800,600);f.layer.update([moon],'high');await settle();
 const old=f.scene.getObjectByName('planet');assert.match(urls[0],/high/);
 f.step(0);f.step(900000);f.layer.setView(celestialCamera(10000),800,600);await settle();
 assert.equal(urls.length,2);assert.equal(f.scene.getObjectByName('planet'),old);
 f.step(1800000);resolve(source());await settle();assert.notEqual(f.scene.getObjectByName('planet'),old);closeAngle(f.scene.getObjectByName('planet'),Math.PI);
 assert.equal(f.host.dataset.terrainStandardPlanetsLoaded,'1');assert.equal(f.host.dataset.terrainHighPlanetsLoaded,'0');assert.equal(released.length,1);
 f.layer.setView(celestialCamera(40),800,600);await settle();assert.equal(f.host.dataset.terrainHighPlanetsLoaded,'1');closeAngle(f.scene.getObjectByName('planet'),Math.PI);
 f.layer.dispose();assert.equal(released.length,3);
});
test('black hole fallback and loaded disc retain the same continuous 24-second clock alongside one-hour moons',async()=>{
 const src=source();src.getObjectByName('planet').name='Object_5';src.animations=[new THREE.AnimationClip('Disc',24,[new THREE.NumberKeyframeTrack('Object_5.rotation[y]',[0,24],[0,Math.PI*2])])];
 // Keep the delayed black-hole GLB pending while the moon loads independently.
 // A single load slot serialises both assets and leaves the moon unanimated until resolve().
 let resolve;const f=fixture(model=>({ready:model.id===BLACK_HOLE_MODEL.id?new Promise(r=>resolve=r):Promise.resolve(source()),release(){}}),{...celestialGraphics,loads:2,detailed:false,fps:15});
 f.layer.setView(celestialCamera(100000,1000000),800,600);
 const hole=newTerrainZone('black-hole',[],MAP_PRESETS.standard);
 const phases=()=>JSON.parse(f.host.dataset.terrainCelestialPhases);
 const phase=id=>phases().find(row=>row.id===id);
 f.layer.update([hole,moon]);await settle();
 assert.equal(typeof resolve,'function');assert.equal(f.host.dataset.terrainBlackHolesLoaded,'0');assert.equal(f.host.dataset.terrainAnimatedPlanets,'1');
 assert.ok(f.scene.getObjectByName('Black Hole Fallback'));assert.ok(f.scene.getObjectByName('planet'));
 f.step(0);f.step(6000);
 assert.equal(phase(hole.id).periodSeconds,24);assert.equal(phase(hole.id).phase,.25);
 assert.equal(phase(moon.id).periodSeconds,3600);assert.ok(Math.abs(phase(moon.id).phase-6/3600)<1e-12);
 assert.equal(f.host.dataset.terrainCelestialSampleSeconds,'6');
 const ring=f.scene.getObjectByName('Black Hole Fallback').children[1].children[0];
 assert.ok(Math.abs(ring.material.uniforms.uAngle.value-Math.PI*3)<1e-10);
 resolve(src);await settle();closeAngle(f.scene.getObjectByName('Object_5'),Math.PI/2);
 f.show(false);assert.equal(f.frames.size,0);f.step(12000);f.show(true);f.step(18000);
 closeAngle(f.scene.getObjectByName('Object_5'),Math.PI*1.5);assert.equal(phase(hole.id).phase,.75);
 f.step(24000);closeAngle(f.scene.getObjectByName('Object_5'),0);
 f.step(30000);closeAngle(f.scene.getObjectByName('Object_5'),Math.PI/2);
 assert.equal(f.host.dataset.terrainBlackHolesLoaded,'1');assert.equal(phase(moon.id).periodSeconds,3600);
 closeAngle(f.scene.getObjectByName('planet'),2*Math.PI*30/3600);
 f.layer.dispose();assert.equal(f.frames.size,0);
 const recreated=fixture(()=>({ready:Promise.resolve(src),release(){}}),celestialGraphics,{initialTime:30000});
 recreated.layer.update([hole]);await settle();closeAngle(recreated.scene.getObjectByName('Object_5'),Math.PI/2);recreated.layer.dispose();
});

test('failed celestial LOD keeps the high texture and does not retry while inside its hysteresis band',async()=>{
 const urls=[],released=[];const f=fixture(model=>{urls.push(model.url);return {ready:model.quality==='standard'?Promise.reject(Error('missing standard')):Promise.resolve(source()),release(){released.push(model.url);}};},celestialGraphics);
 f.layer.setView(celestialCamera(40),800,600);f.layer.update([moon],'high');await settle();const old=f.scene.getObjectByName('planet');
 f.layer.setView(celestialCamera(10000),800,600);await settle();assert.equal(f.scene.getObjectByName('planet'),old);assert.equal(f.host.dataset.terrainModelsUnavailable,'0');assert.equal(urls.length,2);assert.equal(released.length,1);
 // 216 px, between enter/exit limits. Retain desired low LOD without a retry.
 f.layer.setView(celestialCamera(50),800,600);await settle();assert.equal(urls.length,2);
 f.step(0);f.step(900000);closeAngle(old,Math.PI/2);
 f.layer.dispose();assert.equal(released.length,2);
});

function placedRock(id,index,centre,rotation=0,radius=0){return {id,type:'asteroid',modelId:'asteroid-'+String(index+1).padStart(2,'0'),asteroidCentre:centre,asteroidRadius:radius,asteroidRotation:rotation,hexes:[centre]};}
test('individual asteroid GPU matrices reproduce the old clone placement for all ten variants and nested meshes',()=>{
 const library=rockLibrary();library.position.set(5,6,7);library.rotation.y=.23;
 const nested=new THREE.Group();nested.position.set(.17,.31,-.22);nested.rotation.z=.3;const first=library.children[0];const child=first.children[0];first.remove(child);nested.add(child);first.add(nested);first.scale.setScalar(.9);first.position.x=.4;
 const extra=child.clone();extra.position.z=.8;nested.add(extra);
 const rocks=Array.from({length:10},(_,i)=>({model:{scene:i},x:i*20,z:30-i,radius:10+i,rotation:i*.37}));
 rocks.push({...rocks[0],x:44,z:88,rotation:1.2,radius:19});
 const {group,count,batches}=individualAsteroidInstances(library,rocks);
 assert.equal(count,11);assert.equal(batches,11); // ten variants plus second primitive on variant zero
 const matrix=new THREE.Matrix4();
 let batchIndex=0;
 for(let scene=0;scene<10;scene++){
  const matches=rocks.filter(p=>p.model.scene===scene),clones=matches.map(p=>{const pivot=new THREE.Group();pivot.position.set(p.x,0,p.z);pivot.rotation.y=p.rotation;pivot.scale.setScalar(p.radius);pivot.add(library.children[scene].clone(true));pivot.updateMatrixWorld(true);const meshes=[];pivot.traverse(m=>{if(m.isMesh)meshes.push(m);});return meshes;});
  for(let j=0;j<clones[0].length;j++){
   const batch=group.children[batchIndex++];assert.equal(batch.count,matches.length);assert.equal(batch.geometry,clones[0][j].geometry);assert.equal(batch.material,clones[0][j].material);
   for(let i=0;i<matches.length;i++){batch.getMatrixAt(i,matrix);assert.ok(matrix.elements.every((v,k)=>Math.abs(v-clones[i][j].matrixWorld.elements[k])<1e-5),'placement '+scene+' '+i);}
  }
 }
 group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
});
test('large asteroid fields cull spatial chunks independently without changing density or seeded matrices',()=>{
 const library=rockLibrary(),cells=Array.from({length:40},(_,i)=>({q:i,r:0,x:(i%2)*1000+Math.floor(i/2)%5*10,z:Math.floor(i/10)*20}));
 const a=asteroidFieldInstances(library,cells,.5),b=asteroidFieldInstances(library,[...cells].reverse(),.5);
 assert.equal(a.batches,2);assert.equal(a.count,40*asteroidFieldDensity(40,.5));assert.equal(a.count,b.count);
 const matrices=group=>{const all=[],m=new THREE.Matrix4();for(const mesh of group.children)for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,m);all.push(m.elements.join(','));}return all.sort();};
 assert.deepEqual(matrices(a.group),matrices(b.group));
 const c=celestialCamera(200),frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
 a.group.updateMatrixWorld(true);assert.equal(a.group.children.filter(mesh=>frustum.intersectsObject(mesh)).length,1);
 for(const group of [a.group,b.group])group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
});
test('individual asteroids retain every placement, use shared variant geometry, dispose buffers and preserve proxies on failure',async()=>{
 const lib=rockLibrary(),map=MAP_PRESETS.standard,rocks=[placedRock('a',0,boardHexAt(map,5,6),35),placedRock('b',0,boardHexAt(map,8,9),210,1),placedRock('c',9,boardHexAt(map,12,12),90)];
 const releases=[],f=fixture(model=>({ready:Promise.resolve(lib),release(){releases.push(model.url);}}));
 f.layer.update(rocks);await settle();assert.equal(f.host.dataset.terrainIndividualAsteroidsLoaded,'3');assert.equal(f.host.dataset.terrainIndividualAsteroidBatches,'2');
 const batches=[];f.scene.traverse(o=>{if(o.isInstancedMesh)batches.push(o);});assert.deepEqual(batches.map(m=>m.count),[2,1]);assert.equal(batches[0].geometry,lib.children[0].children[0].geometry);assert.equal(batches[1].material,lib.children[9].children[0].material);
 let disposed=0,sharedDisposed=0;for(const m of batches)m.addEventListener('dispose',()=>disposed++);batches[0].geometry.addEventListener('dispose',()=>sharedDisposed++);
 f.layer.update([]);assert.equal(disposed,2);assert.equal(sharedDisposed,0);assert.equal(releases.length,1);assert.equal(f.host.dataset.terrainIndividualAsteroidsLoaded,'0');f.layer.dispose();
 const missing=new THREE.Group(),bad=fixture(()=>({ready:Promise.resolve(missing),release(){}}));bad.layer.update(rocks);await settle();assert.equal(bad.host.dataset.terrainModelsUnavailable,'1');assert.equal(bad.host.dataset.terrainIndividualAsteroidsLoaded,'0');assert.equal(bad.scene.children[0].children[0].children[0].count,3);bad.layer.dispose();
 const low=fixture(()=>{throw Error('performance must not load asteroid asset');},{density:.25,detailed:false,loads:1,fps:15,animateAt:100});low.layer.update(rocks);await settle();assert.equal(low.scene.children[0].children[0].children[0].count,3);assert.equal(low.host.dataset.terrainModelsUnavailable,'0');low.layer.dispose();
 let resolve,release=0;const stale=fixture(()=>({ready:new Promise(r=>resolve=r),release(){release++;}}));stale.layer.update(rocks);stale.layer.update([]);resolve(lib);await settle();assert.equal(stale.scene.children[0].children.length,0);assert.equal(release,1);stale.layer.dispose();
});

test('tactical meteor swarms use asset-free particles across all retained spatial batches',async()=>{
 const map=MAP_PRESETS.standard,zone={id:'large-meteor',type:'meteor-swarm',hexes:[...boardHexes(map)]};
 for(const [graphics,rocks] of [
  [null,600],
  [{density:1,detailed:true,loads:2,fps:30,animateAt:100},600],
  [{density:.5,detailed:true,loads:1,fps:24,animateAt:100},300],
  [{density:.25,detailed:false,loads:1,fps:15,animateAt:100},150]
 ]){
  let requests=0;const f=fixture(()=>{requests++;throw Error('Particles must not request a model');},graphics);
  f.layer.update([zone]);await settle();
  assert.equal(Number(f.host.dataset.terrainMeteorRocks),rocks);assert.equal(Number(f.host.dataset.terrainMeteorParticles),rocks);
  assert.equal(f.host.dataset.terrainMeteorRenderer,'particles');assert.equal(f.host.dataset.terrainMeteorLoaded,'0');
  assert.equal(f.host.dataset.terrainMeteorDetailed,'0');assert.equal(f.host.dataset.terrainMeteorOriginalDetailed,'0');assert.equal(f.host.dataset.terrainMeteorSharedTextured,'0');assert.equal(f.host.dataset.terrainMeteorProxy,'0');
  assert.deepEqual(JSON.parse(f.host.dataset.terrainMeteorSourceScenes),[]);
  const points=[],meshes=[];f.scene.traverse(o=>{if(o.isPoints)points.push(o);if(o.isMesh)meshes.push(o);});
  assert.equal(points.reduce((n,o)=>n+o.geometry.getAttribute('position').count,0),rocks);assert.equal(meshes.length,0);
  assert.equal(Number(f.host.dataset.terrainMeteorBatches),points.length);if(graphics)assert.ok(points.length>1);else assert.equal(points.length,1);
  assert.ok(points.every(o=>o.material.depthTest&&o.material.depthWrite&&!o.material.transparent));assert.equal(requests,0);
  let disposed=0;for(const o of points){o.geometry.addEventListener('dispose',()=>disposed++);o.material.addEventListener('dispose',()=>disposed++);}
  f.layer.update([]);assert.equal(disposed,points.length*2);assert.equal(f.scene.children[0].children.length,0);assert.equal(f.host.dataset.terrainMeteorParticles,'0');f.layer.dispose();
 }
});
test('asteroid field retains its textured asset while meteor swarm is asset-free particles',async()=>{
 const asteroids=rockLibrary(),urls=[];
 const f=fixture(model=>{urls.push(model.url);return {ready:Promise.resolve(asteroids),release(){}};});
 f.layer.update([field(12),meteorZone]);await settle();
 assert.deepEqual(urls,['/models/terrain/asteroid-rocks.glb.gz']);
 const batches=[],points=[];f.scene.traverse(o=>{if(o.isInstancedMesh)batches.push(o);if(o.isPoints)points.push(o);});
 assert.equal(points.reduce((n,o)=>n+o.geometry.getAttribute('position').count,0),85);
 assert.equal(batches.filter(o=>o.geometry===asteroids.children[9].children[0].geometry).reduce((n,o)=>n+o.count,0),12*asteroidFieldDensity(12));
 f.layer.dispose();
});
test('Earth skips unsupported 8K requests on a 4K-capable GPU and reports actual fallback',async()=>{
 const urls=[],f=fixture(model=>{urls.push(model.url);return {ready:Promise.resolve(source()),release(){}};},null,{maxTextureSize:4096,maxAnisotropy:4});
 try{
  f.layer.update([newTerrainZone('planet',[],MAP_PRESETS.standard)],'ultra');await settle();
  assert.deepEqual(urls,['/models/terrain/high/earth_4k.glb']);
  assert.equal(f.host.dataset.terrain4KPlanetsLoaded,'1');assert.equal(f.host.dataset.terrainPlanetFallbacks,'1');
  const [d]=JSON.parse(f.host.dataset.earthTextureDiagnostics);
  assert.equal(d.requestedQuality,'ultra');assert.equal(d.loadedQuality,'4k');assert.equal(d.resolution,4);assert.equal(d.deviceMaxTextureSize,4096);assert.equal(d.fallback,true);
  f.layer.update([]);assert.deepEqual(JSON.parse(f.host.dataset.earthTextureDiagnostics),[]);
 }finally{f.layer.dispose();}
});

test('close proximity disc meets bottom edge at large display scale without a source marker',()=>{
 for(const map of Object.values(MAP_PRESETS)){
  const h=makeBlackHoleField(map,3,'black-hole-close'),p=terrainModelPlan(map,[h]).planets.find(o=>o.model.id===BLACK_HOLE_MODEL.id);
  assert.equal(p.model.id,BLACK_HOLE_MODEL.id);assert.ok(p.radius>Math.sqrt(3)*6*5);
  const start=map.shape==='rectangular'?Math.floor((map.columns-1)/2):0,a=hexWorld(0,start),b=hexWorld(0,start+map.rows-1);
  const mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2};
  assert.ok(Math.abs(Math.hypot(p.x-mid.x,p.z-mid.z)-p.discRadius-Math.sqrt(3)*6)<1e-6);
  assert.ok(!terrainDisplayObjects([h]).some(o=>o.kind==='black-hole'));
 }
});

test('five Luna instances share one cached model but preserve distinct world bounds on resize, removal and quality change',async()=>{
 const map=MAP_PRESETS.standard,original=source(),first={...newTerrainZone('moon',[],map),modelId:'planet-moon'};
 let state={zones:[first],selectedId:first.id};
 const centres=[{q:3,r:3},{q:10,r:4},{q:4,r:14},{q:13,r:17},{q:10,r:27}];
 for(const [radius,centre] of centres.entries())state=placeMoonInstance(map,state.zones,state.selectedId,centre,radius);
 const f=fixture(()=>({ready:Promise.resolve(original),release(){}}));
 async function verify(zones,quality){
  f.layer.update(zones,quality);await settle();
  const plan=terrainModelPlan(map,zones).planets;
  const bounds=JSON.parse(f.host.dataset.terrainMoonBounds),assets=JSON.parse(f.host.dataset.terrainPlanetAssets);
  assert.equal(f.host.dataset.terrainModelsUnavailable,'0');
  assert.equal(Number(f.host.dataset.terrainPlanetCount),plan.length);
  assert.equal(bounds.length,plan.length);assert.equal(assets.length,plan.length);
  assert.equal(Number(f.host.dataset.terrainAnimatedPlanets),plan.length);
  for(const body of plan){
   const b=bounds.find(x=>x.id===body.id);assert.ok(b,body.id);
   assert.ok(Math.abs(b.footprintDiameter-2*body.radius)<1e-5,body.id);
    assert.ok(Math.abs(b.targetDiameter-2*body.radius*1.25)<1e-5,body.id);
    assert.ok(Math.abs(b.actualDiameter-2*body.radius*1.25)<1e-5,body.id);
   assert.ok(b.centre.every((v,i)=>Math.abs(v-[body.x,0,body.z][i])<1e-5),body.id);
  }
  const meshes=[];f.scene.traverse(o=>{if(o.isMesh&&o.name==='planet')meshes.push(o);});
  assert.equal(meshes.length,plan.length);assert.equal(new Set(meshes.map(m=>m.uuid)).size,plan.length);
  assert.ok(meshes.every(m=>m.geometry===original.getObjectByName('planet').geometry));
  assert.ok(assets.every(a=>a.url.endsWith(quality==='high'?'luna_2k.glb':'luna_1k.glb')));
 }
 try{
  await verify(state.zones,'high');f.step(900000);
  const edited=state.zones.map((h,i)=>i===2?{...h,hexes:paintTerrainHexes(map,[],centres[2],1)}:h);
  await verify(edited,'standard');
  await verify(edited.filter((_,i)=>i!==1),'standard');
  assert.equal(original.getObjectByName('planet').scale.x,1);
 }finally{f.layer.dispose();}
});

test('every planetoid shares its cached geometry but preserves five independent animated clones at two qualities',async()=>{
 const map=MAP_PRESETS.standard,centres=[{q:3,r:3},{q:10,r:4},{q:4,r:14},{q:13,r:17},{q:10,r:27}];
 for(const model of Object.values(PLANETOID_MODELS)){
  const original=source(),draft={...newTerrainZone('moon',[],map),modelId:model.id};
  let state={zones:[draft],selectedId:draft.id};
  for(const [radius,centre] of centres.entries())state=placeMoonInstance(map,state.zones,state.selectedId,centre,radius);
  const f=fixture(()=>({ready:Promise.resolve(original),release(){}}));
  try{
   for(const quality of ['high','standard']){
    f.layer.update(state.zones,quality);await settle();
    const plan=terrainModelPlan(map,state.zones).planets,assets=JSON.parse(f.host.dataset.terrainPlanetAssets),animations=JSON.parse(f.host.dataset.terrainPlanetAnimations);
    assert.equal(f.host.dataset.terrainModelsUnavailable,'0',model.id);
    assert.equal(assets.length,5,model.id);assert.equal(animations.length,5,model.id);
    assert.ok(assets.every(a=>a.url===planetModelChoices(model,quality)[0].url),model.id);
    assert.ok(animations.every(a=>a.modelId===model.id&&a.periodSeconds===3600),model.id);
    const meshes=[];f.scene.traverse(o=>{if(o.isMesh&&o.name==='planet')meshes.push(o);});
    assert.equal(meshes.length,5,model.id);assert.equal(new Set(meshes.map(m=>m.uuid)).size,5,model.id);
    for(const body of plan){
     const mesh=meshes.find(m=>m.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(body.x,0,body.z))<1e-5);
     assert.ok(mesh,model.id+' '+body.id);
     assert.ok(mesh.geometry===original.getObjectByName('planet').geometry);
     const expectedRadius=body.radius*(model.id==='planet-moon'?1.25:1);
      assert.ok(Math.abs(mesh.getWorldScale(new THREE.Vector3()).x-expectedRadius)<1e-5,model.id+' '+body.id);
    }
   }
   f.layer.update(state.zones.slice(1),'standard');await settle();
   assert.equal(Number(f.host.dataset.terrainAnimatedPlanets),4,model.id);
  }finally{f.layer.dispose();}
 }
});

test('Tirrith and its moon load without animation frames, including quality changes and GPU fallback',async()=>{
 const urls=[],released=[];
 const f=fixture(model=>{
  urls.push(model.url);const asset=source();
  if(model.id==='planet-tirrith')asset.animations=[];
  return {ready:Promise.resolve(asset),release(){released.push(model.url);}};
 },null,{map:MAP_PRESETS.tirrith_system,maxTextureSize:2048});
 const moon={id:'tirrith-moon',type:'moon',modelId:'planet-moon',hexes:[{q:8,r:105}]};
 try{
  for(const quality of ['standard','ultra','high']){
   f.layer.update([],quality);await settle();
   assert.equal(f.host.dataset.terrainModelsLoaded,'4');
   assert.equal(f.host.dataset.tirrithInstallationsLoaded,'2');
   assert.equal(f.host.dataset.terrainModelsUnavailable,'0');
   assert.equal(f.host.dataset.terrainAnimatedPlanets,'0');
   assert.equal(f.frames.size,0);
   const assets=JSON.parse(f.host.dataset.terrainPlanetAssets);
   assert.equal(assets.find(a=>a.id==='tirrith-background').url,'/models/terrain/tirrith_'+(quality==='standard'?'low':'medium')+'.glb');
   const pose=f.scene.getObjectByName('planet').rotation.y;
   f.step(3600000);assert.equal(f.scene.getObjectByName('planet').rotation.y,pose);
  }
  assert.ok(!urls.some(u=>u.includes('tirrith_high')||u.includes('luna_8k')||u.includes('luna_4k')));
 }finally{f.layer.dispose();}
 assert.equal(released.length,urls.length);
 assert.equal(f.frames.size,0);
});

test('fixed installation models use calibrated world anchors, extent and yaw',async()=>{
 const f=fixture(()=>({ready:Promise.resolve(source()),release(){}}),null,{map:MAP_PRESETS.tirrith_system});
 try{
  f.layer.update([],'standard');await settle();
  const rows=JSON.parse(f.host.dataset.tirrithInstallations);
  assert.equal(rows.length,2);
  for(const row of rows){
   let object;f.scene.traverse(o=>{if(o.userData.tirrithInstallationId===row.id)object=o;});
   assert.ok(object,row.id);
   assert.deepEqual(object.position.toArray(),[row.x,0,row.z]);
   assert.equal(object.rotation.y,row.yaw);
   const size=new THREE.Box3().setFromObject(object,true).getSize(new THREE.Vector3());
   assert.ok(Math.abs(Math.max(size.x,size.y,size.z)-row.diameter)<1e-5);
  }
  assert.equal(f.frames.size,0);
 }finally{f.layer.dispose();}
});


test('live gate retains its visible installation model while the assigned station is not duplicated',async()=>{
 const f=fixture(()=>({ready:Promise.resolve(source()),release(){}}),null,{map:MAP_PRESETS.tirrith_system});
 try{
  f.layer.update([],'standard',null,[],[
   {id:'assigned-station',public_state:{libraryId:'civilian-freedom-station-2258'}},
   {id:'tirrith-jump-gate',fixedGate:true}
  ]);
  await settle();
  const ids=[];f.scene.traverse(o=>{if(o.userData.tirrithInstallationId)ids.push(o.userData.tirrithInstallationId);});
  assert.deepEqual(ids,['tirrith-jump-gate']);
 }finally{f.layer.dispose();}
});
