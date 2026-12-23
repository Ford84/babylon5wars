import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createPreviewFormation,addGlbPreview,clonePresentationModel,prepareTacticalHull,isHorizontalStation} from '../src/showcase-model-geometry.js';
import {SMALL_CRAFT_ASSETS,FIGHTER_MODELS,modelYawCorrection,showcaseFormation,hullModel} from '../shared/ship-assets.mjs';
const tolerance=1e-8;
const approx=(a,b)=>assert.ok(Math.abs(a-b)<tolerance,a+' differs from '+b);
function checkModel(model){
 const group=new THREE.Group();
 const source=new THREE.Group();
 const geometry=new THREE.BoxGeometry(2,3,7);
 const material=new THREE.MeshBasicMaterial();
 const mesh=new THREE.Mesh(geometry,material);mesh.position.set(1,2,4);source.add(mesh);
 try{
  // Capture the original transform directly; cloning a Three.js Euler may
  // round-trip through its quaternion and introduce signed zero.
  const before={
   position:source.position.toArray(),
   rotation:source.rotation.toArray(),
   childPosition:source.children[0].position.toArray()
  };
  const {formation,addFormation}=createPreviewFormation(group,model);
  addGlbPreview({source,model,commonScale:true,group,formation,addFormation});
  assert.deepEqual(formation,showcaseFormation(model));
  assert.equal(group.children.length,formation.length);
  const yaw=modelYawCorrection(model);
  approx(group.rotation.y,formation.length===1?yaw:0);
  for(const [i,slot] of group.children.entries()){
   const [x,y,z,pitch,bank]=formation[i];assert.deepEqual(slot.position.toArray(),[x,y,z]);approx(slot.rotation.x,pitch);approx(slot.rotation.z,bank);
   const oriented=formation.length>1&&yaw?slot.children[0]:null;
   if(oriented)approx(oriented.rotation.y,yaw);
   const scaled=oriented?oriented.children[0]:slot.children[0];
   const bounds=new THREE.Box3().setFromObject(scaled);
   // Measure in isolation so slot banking cannot change the axis-aligned extent.
   const clone=scaled.clone(true);clone.position.set(0,0,0);
   const isolated=new THREE.Box3().setFromObject(clone);
   const size=isolated.getSize(new THREE.Vector3());
   approx(Math.max(size.x,size.y,size.z),model.previewSize);
   assert.ok(!bounds.isEmpty());
  }
  assert.deepEqual(source.position.toArray(),before.position);
  assert.deepEqual(source.rotation.toArray(),before.rotation);
  assert.deepEqual(source.children[0].position.toArray(),before.childPosition);
 }finally{geometry.dispose();material.dispose();}
}
test('preview geometry preserves individual and flight orientation, centring and formation positions',()=>{
 checkModel(FIGHTER_MODELS['vorlon-assault-fighter-v2-2e-sf2']);
 checkModel(FIGHTER_MODELS['vorlon-heavy-fighter-v2-2e-sf']);
 checkModel(SMALL_CRAFT_ASSETS.scion);
 checkModel(SMALL_CRAFT_ASSETS.minbariPod);
});

test('graduated ship sizes survive geometry normalisation, centring and shared mesh use',()=>{
 for(const [id,extent] of [
  ['centauri-octurion-v2-2e-sf',29.75],
  ['centauri-centaurum-v2-2e-wcr',24.5],
  ['centauri-balvarin-v2-2e-sf',19.25],
  ['centauri-primus-v3-2e-sf',21],
  ['centauri-secundus-v2-2e-sf',21],
  ['minbari-sharlin-v3-2e-sf',35],
  ['minbari-shargoti-v2-2e-sf',43.75],
  ['minbari-tigara-v2-2e-sf',24.5],
  ['vorlon-battle-destroyer-v2-2e-sf',21.875],
  ['vorlon-heavy-destroyer-v1-2e-wa',24.0625],
  ['vorlon-light-cruiser-v2-2e-sf',30.625],
  ['vorlon-heavy-cruiser-v2-2e-sf',39.375],
  ['vorlon-dreadnought-v2-2e-sf',56.875],
  ['shadow-patrol-cruiser-v1-2e-wa',28],
  ['shadow-cruiser-v2-2e-sf',35],
  ['shadow-dreadnought-v2-2e-sf',35],
  ['shadow-dreadnought-v2-2e-sf-primordial',35],
  ['shadow-battle-cruiser-v1-2e-wa',70],
  ['shadow-scout-v2-2e-sf',13.125],
  ['shadow-carrier-v2-2e-sf',43.75],
  ['shadow-carrier-v2-2e-sf-primordial',43.75]
 ]){
  const m=hullModel(id);assert.ok(m,id);approx(m.previewSize,extent);checkModel(m);
 }
});

test('fused Shadow Dreadnought uses exact original node transforms and shared mesh resources',()=>{
 const source=new THREE.Group(),geometry=new THREE.BoxGeometry(84.83999633789062,17.97743034362793,37.501747131347656),material=new THREE.MeshBasicMaterial();
 source.add(new THREE.Mesh(geometry,material));
 try{
  const m=hullModel('shadow-dreadnought-v2-2e-sf'),p=hullModel('shadow-dreadnought-v2-2e-sf-primordial');
  assert.deepEqual(m.assembly,p.assembly);
  const assembled=clonePresentationModel(source,m);
  assert.equal(assembled.children.length,2);
  assert.deepEqual(assembled.children.map(n=>n.position.toArray()),[[0,-8.268714904785156,0],[0,8.268714904785156,0]]);
  assert.deepEqual(assembled.children.map(n=>n.quaternion.toArray()),[[0,0,0,1],[0,0,1,4.371138828673793e-8]]);
  assembled.traverse(n=>{if(n.isMesh){assert.equal(n.geometry,geometry);assert.equal(n.material,material);}});
  const reference=new THREE.Group();for(const [y,q] of [[-8.268714904785156,[0,0,0,1]],[8.268714904785156,[0,0,1,4.371138828673793e-8]]]){const n=new THREE.Mesh(geometry,material);n.position.y=y;n.quaternion.fromArray(q);reference.add(n);}
  assert.deepEqual(new THREE.Box3().setFromObject(assembled),new THREE.Box3().setFromObject(reference));
  assert.equal(source.children.length,1);assert.deepEqual(source.children[0].position.toArray(),[0,0,0]);
  assert.equal(clonePresentationModel(source,hullModel('shadow-cruiser-v2-2e-sf')).children.length,1);
 }finally{geometry.dispose();material.dispose();}
});

test('Freedom Station variants are horizontal, centred and grounded at all six tactical facings',()=>{
 const source=new THREE.Group(),geometry=new THREE.BoxGeometry(20,20,2),material=new THREE.MeshBasicMaterial();
 const mesh=new THREE.Mesh(geometry,material);mesh.position.set(4,12,-3);source.add(mesh);
 try{
  for(const id of ['civilian-freedom-station','civilian-freedom-station-2243','civilian-freedom-station-2258']){
   assert.equal(isHorizontalStation(id),true);
   for(const mapSize of [14,28]){
    const prepared=prepareTacticalHull(source,{mapSize,mapRotation:[0,0,0]},isHorizontalStation(id));
    const local=new THREE.Box3().setFromObject(prepared),size=local.getSize(new THREE.Vector3());
    approx(size.x,mapSize);approx(size.z,mapSize);approx(size.y,mapSize/10);approx(local.min.y,0);
    for(let facing=0;facing<6;facing++){
     const instance=prepared.clone(true);instance.position.set(31,1,-17);instance.rotation.y=facing*Math.PI/3;
     const bounds=new THREE.Box3().setFromObject(instance),centre=bounds.getCenter(new THREE.Vector3());
     approx(centre.x,31);approx(centre.z,-17);approx(bounds.min.y,1);
    }
   }
  }
  assert.deepEqual(mesh.position.toArray(),[4,12,-3]);assert.deepEqual(source.rotation.toArray(),[0,0,0,'XYZ']);
 }finally{geometry.dispose();material.dispose();}
});
test('ordinary hull preparation retains upright orientation, scale and ground alignment',()=>{
 const source=new THREE.Group(),geometry=new THREE.BoxGeometry(2,3,7),material=new THREE.MeshBasicMaterial();
 const mesh=new THREE.Mesh(geometry,material);mesh.position.set(1,2,4);source.add(mesh);
 try{
  assert.equal(isHorizontalStation('centauri-vorchan-v3-2e-sf'),false);assert.equal(isHorizontalStation(undefined),false);
  const prepared=prepareTacticalHull(source,{mapSize:14},false);
  const bounds=new THREE.Box3().setFromObject(prepared),size=bounds.getSize(new THREE.Vector3()),centre=bounds.getCenter(new THREE.Vector3());
  approx(size.x,4);approx(size.y,6);approx(size.z,14);approx(centre.x,0);approx(centre.z,0);approx(bounds.min.y,0);
 }finally{geometry.dispose();material.dispose();}
});

import {tacticalHullModel} from '../shared/ship-assets.mjs';
import {MAP_MODEL_SCALE} from '../shared/map-unit-layout.mjs';
test('Freedom Station tactical footprint is reduced without changing showcase scale',()=>{
 for(const id of ['civilian-freedom-station','civilian-freedom-station-2258']){
  const model=tacticalHullModel({public_state:{libraryId:id}});
  assert.ok(model,id);approx(model.mapSize*MAP_MODEL_SCALE,60);
  approx(model.previewSize,hullModel(id).previewSize);
 }
});
