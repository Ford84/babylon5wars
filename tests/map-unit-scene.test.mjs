import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {reconcileSceneUnits,clearSceneUnits,makeInstancedFormation,disposeFormationInstances,fighterFormationAudit} from '../src/map-unit-scene.mjs';
import {FIGHTER_DISPLAY_POSITIONS} from '../shared/ship-assets.mjs';
test('movement and selection keep model identity; new assets, formations and removed units reconcile independently',()=>{
 const instances=new Map(),removed=[],created=[];
 const a={},b={},c={};const entry=(id,key,asset,x)=>({unit:{id,key,asset},x});
 const callbacks={describe:u=>({key:u.key,asset:u.asset}),create:(e,d,id)=>{const model={id};created.push(model);return {model};},update:(current,e)=>{current.model.x=e.x;},remove:current=>removed.push(current.model)};
 reconcileSceneUnits(instances,[entry('a','hull',a,0),entry('b','flight:1,2',b,1)],callbacks);
 const original=instances.get('a').model,flight=instances.get('b').model;
 reconcileSceneUnits(instances,[entry('a','hull',a,9),entry('b','flight:1,2',b,1)],callbacks);
 assert.equal(instances.get('a').model,original);assert.equal(original.x,9);assert.equal(created.length,2);assert.deepEqual(removed,[]);
 reconcileSceneUnits(instances,[entry('a','hull',a,9),entry('b','flight:1',b,1),entry('c','shuttle',c,3)],callbacks);
 assert.equal(instances.get('a').model,original);assert.notEqual(instances.get('b').model,flight);assert.deepEqual(removed,[flight]);
 const shuttle=instances.get('c').model;
 reconcileSceneUnits(instances,[entry('a','hull',c,10),entry('c','shuttle',c,4)],callbacks);
 assert.notEqual(instances.get('a').model,original);assert.equal(instances.get('c').model,shuttle);assert.equal(instances.has('b'),false);
 clearSceneUnits(instances,callbacks.remove);assert.equal(instances.size,0);assert.equal(removed.length,created.length);
});

const formationSlots=ids=>ids.map(slot=>({slot,display:FIGHTER_DISPLAY_POSITIONS[slot-1]}));
function craftTemplate(){
 const root=new THREE.Group(),pivot=new THREE.Group(),geometry=new THREE.BoxGeometry(1,1,2),material=new THREE.MeshStandardMaterial();
 root.scale.setScalar(.7);root.position.set(4,8,12);root.rotation.y=.4;
 pivot.position.set(.15,.2,.3);pivot.rotation.z=.2;root.add(pivot);
 const mesh=new THREE.Mesh(geometry,material);mesh.rotation.y=.5;pivot.add(mesh);
 const other=new THREE.Mesh(geometry,material);other.position.x=.6;pivot.add(other);
 return {root,geometry,material};
}
test('fighter formation instance transforms reproduce the original nested model at exact active slots and all six facings',()=>{
 const {root,geometry,material}=craftTemplate(),slots=formationSlots([1,3,5,6]),model=makeInstancedFormation(root.clone(true),slots);
 assert.ok(model);assert.deepEqual(fighterFormationAudit(model),{formationCount:4,fighterInstanced:true,fighterDrawBatches:2,fighterInstanceSlots:[1,3,5,6],fighterBatchCounts:[4,4]});
 const old=new THREE.Group();for(const {display} of slots){const craft=root.clone(true),[x,height,z,pitch,bank]=display;craft.position.set(x,1+height,z);craft.rotation.set(pitch,0,bank);old.add(craft);}
 const matrix=new THREE.Matrix4(),world=new THREE.Matrix4();
 for(let facing=0;facing<6;facing++){
  for(const group of [model,old]){group.position.set(17+facing,1,40);group.rotation.y=facing*Math.PI/3;group.updateMatrixWorld(true);}
  for(const [i,craft] of old.children.entries()){
   const meshes=[];craft.traverse(o=>{if(o.isMesh)meshes.push(o);});
   for(const [j,batch] of model.children.entries()){
    batch.getMatrixAt(i,matrix);world.multiplyMatrices(batch.matrixWorld,matrix);
    assert.ok(world.elements.every((v,k)=>Math.abs(v-meshes[j].matrixWorld.elements[k])<1e-5));
    assert.equal(batch.geometry,geometry);assert.equal(batch.material,material);assert.ok(batch.boundingBox&&batch.boundingSphere);
   }
  }
 }
 assert.ok(model.userData.fighterExtent>0);
 let buffers=0,shared=0;for(const batch of model.children)batch.addEventListener('dispose',()=>buffers++);geometry.addEventListener('dispose',()=>shared++);material.addEventListener('dispose',()=>shared++);
 disposeFormationInstances(model);assert.equal(buffers,2);assert.equal(shared,0);geometry.dispose();material.dispose();
});
test('instanced fighters remain selectable by owning flight without compacting destroyed slots',()=>{
 const geometry=new THREE.BoxGeometry(2,2,2),material=new THREE.MeshBasicMaterial(),template=new THREE.Mesh(geometry,material);
 const model=makeInstancedFormation(template,formationSlots([1,3,6]));model.position.set(100,1,50);model.updateMatrixWorld(true);
 const batch=model.children[0];batch.userData.shipId='flight-a';
 const ray=new THREE.Raycaster();
 for(const slot of [1,2,3,4,5,6]){
  const [x,height,z]=FIGHTER_DISPLAY_POSITIONS[slot-1];ray.set(new THREE.Vector3(100+x,50+height,50+z),new THREE.Vector3(0,-1,0));
  const hits=ray.intersectObject(batch,false);
  if([1,3,6].includes(slot)){assert.ok(hits.length);assert.equal(hits[0].object.userData.shipId,'flight-a');assert.equal(batch.userData.fighterSlots[hits[0].instanceId],slot);}else assert.equal(hits.length,0);
 }
 disposeFormationInstances(model);geometry.dispose();material.dispose();
});
test('unsupported fighter materials and non-static geometry retain the clone path',()=>{
 const {root,geometry,material}=craftTemplate();
 material.transparent=true;assert.equal(makeInstancedFormation(root.clone(true),formationSlots([1,2])),null);
 material.transparent=false;root.scale.x=-1;assert.equal(makeInstancedFormation(root.clone(true),formationSlots([1,2])),null);
 root.scale.x=1;root.add(new THREE.Points(geometry,new THREE.PointsMaterial()));assert.equal(makeInstancedFormation(root.clone(true),formationSlots([1,2])),null);
 geometry.dispose();material.dispose();root.children.at(-1).material.dispose();
});
test('formation loss and asset replacement release only the retired instance buffers',()=>{
 const {root,geometry,material}=craftTemplate(),instances=new Map();let freed=0;const asset={},replacement={};
 const callbacks={describe:u=>({key:u.slots.join(','),asset:u.asset}),create:({unit})=>{const model=makeInstancedFormation(root.clone(true),formationSlots(unit.slots));for(const mesh of model.children)mesh.addEventListener('dispose',()=>freed++);return {model};},update:({model},entry)=>model.position.x=entry.x,remove:({model})=>disposeFormationInstances(model)};
 const entry=(slots,x,assetRef=asset)=>({unit:{id:'f',slots,asset:assetRef},x});
 reconcileSceneUnits(instances,[entry([1,2,3,4,5,6],0)],callbacks);const old=instances.get('f').model;
 reconcileSceneUnits(instances,[entry([1,2,3,4,5,6],99)],callbacks);assert.equal(instances.get('f').model,old);assert.equal(freed,0);
 reconcileSceneUnits(instances,[entry([1,3,5,6],99)],callbacks);assert.notEqual(instances.get('f').model,old);assert.equal(freed,2);
 reconcileSceneUnits(instances,[entry([1,3,5,6],99,replacement)],callbacks);assert.equal(freed,4);
 clearSceneUnits(instances,callbacks.remove);assert.equal(freed,6);geometry.dispose();material.dispose();
});
