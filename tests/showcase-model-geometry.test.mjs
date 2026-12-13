import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createPreviewFormation,addGlbPreview} from '../src/showcase-model-geometry.js';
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
