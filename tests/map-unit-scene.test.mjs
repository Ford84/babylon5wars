import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {reconcileSceneUnits,clearSceneUnits,makeInstancedFormation,disposeFormationInstances,fighterFormationAudit,createUnitInstancePool,unitPickId,UNIT_INSTANCE_CHUNK_SIZE} from '../src/map-unit-scene.mjs';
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

test('shared tactical unit batches preserve independent world transforms, picking and movement',()=>{
 const scene=new THREE.Scene(),{root,geometry,material}=craftTemplate(),pool=createUnitInstancePool(scene),factory=()=>root.clone(true);
 const items=['shuttle-a','shuttle-b','pod-c'].map((id,i)=>{const model=factory();model.position.set(i*30,1,20);model.rotation.y=i*Math.PI/3;scene.add(model);return {id,model,key:'same-craft',asset:factory,visualOnly:false};});
 pool.sync(items);assert.deepEqual(pool.stats(),{units:3,batches:2});assert.ok(items.every(item=>!item.model.visible));
 const batches=pool.pickMeshes(),matrix=new THREE.Matrix4();
 for(const [i,item] of items.entries()){
  const parts=[];item.model.traverse(node=>{if(node.isMesh)parts.push(node);});
  for(const [j,batch] of batches.entries()){batch.getMatrixAt(i,matrix);assert.ok(matrix.elements.every((v,k)=>Math.abs(v-parts[j].matrixWorld.elements[k])<1e-5));assert.equal(batch.geometry,geometry);assert.equal(batch.material,material);assert.equal(unitPickId({object:batch,instanceId:i}),item.id);}
  assert.equal(pool.audit(item.id).unitInstanceId,item.id);assert.deepEqual(pool.audit(item.id).unitBatchCounts,[3,3]);
 }
 const ray=new THREE.Raycaster(new THREE.Vector3(30,40,20),new THREE.Vector3(0,-1,0));
 scene.updateMatrixWorld(true);assert.equal(unitPickId(ray.intersectObjects(batches,false)[0]),'shuttle-b');
 const version=batches[0].instanceMatrix.version;pool.sync(items);assert.equal(pool.pickMeshes()[0],batches[0]);assert.equal(batches[0].instanceMatrix.version,version);
 items[1].model.position.x+=5;pool.sync(items);assert.equal(pool.pickMeshes()[0],batches[0]);assert.ok(batches[0].instanceMatrix.version>version);
 let disposed=0,shared=0;for(const batch of batches)batch.addEventListener('dispose',()=>disposed++);geometry.addEventListener('dispose',()=>shared++);
 pool.sync(items.slice(0,2));assert.equal(disposed,2);assert.equal(items[2].model.visible,true);assert.deepEqual(pool.stats(),{units:2,batches:2});
 pool.sync(items.slice(0,1));assert.equal(items[0].model.visible,true);assert.deepEqual(pool.stats(),{units:0,batches:0});assert.equal(shared,0);pool.dispose();geometry.dispose();material.dispose();
});
test('cross-unit pooling keeps factories, poses and visual-only identities isolated and falls back safely',()=>{
 const scene=new THREE.Scene(),{root,geometry,material}=craftTemplate(),pool=createUnitInstancePool(scene),a=()=>root.clone(true),b=()=>root.clone(true);
 const items=Array.from({length:8},(_,i)=>{const model=a();scene.add(model);return {id:'u'+i,model,asset:i===6?b:a,key:i===7?'other-pose':'craft',visualOnly:i>=2&&i<=3};});
 pool.sync(items);assert.deepEqual(pool.stats(),{units:6,batches:4});assert.equal(pool.pickMeshes().length,2);
 assert.equal(pool.audit('u2').unitInstanced,true);assert.equal(pool.audit('u6').unitInstanced,false);assert.equal(pool.audit('u7').unitInstanced,false);
 assert.deepEqual(pool.pickMeshes()[0].userData.unitInstanceIds,['u0','u1','u4','u5']);
 material.transparent=true;pool.sync(items);assert.deepEqual(pool.stats(),{units:0,batches:0});assert.ok(items.every(item=>item.model.visible));
 material.transparent=false;pool.sync(items);pool.dispose();assert.ok(items.every(item=>item.model.visible));assert.equal(scene.getObjectByName('Tactical Unit GPU Batches'),undefined);
 geometry.dispose();material.dispose();
});

test('capital hull detail promotion and pose changes split only the affected unit and restore shared tactical batches',()=>{
 const scene=new THREE.Scene(),{root,geometry,material}=craftTemplate(),pool=createUnitInstancePool(scene),low=()=>root.clone(true),full=()=>root.clone(true),open=()=>root.clone(true);
 const items=['a','b','c'].map((id,i)=>{const model=low();model.position.set(i*40,1,20);scene.add(model);return {id,model,asset:low,key:'hull:same',visualOnly:false};});
 pool.sync(items);assert.deepEqual(pool.stats(),{units:3,batches:2});
 const retired=pool.pickMeshes();let disposed=0;for(const batch of retired)batch.addEventListener('dispose',()=>disposed++);
 // While a full asset is pending, no factory identity has changed.
 pool.sync(items);assert.equal(pool.pickMeshes()[0],retired[0]);
 const promoted={...items[0],model:full(),asset:full};scene.add(promoted.model);promoted.model.position.copy(items[0].model.position);
 pool.sync([promoted,...items.slice(1)]);assert.equal(disposed,2);assert.equal(promoted.model.visible,true);assert.equal(pool.audit('a').unitInstanced,false);assert.deepEqual(pool.pickMeshes()[0].userData.unitInstanceIds,['b','c']);
 const pose={...items[1],model:open(),asset:open,key:'hull:same:petals-open'};scene.add(pose.model);
 pool.sync([promoted,pose,items[2]]);assert.deepEqual(pool.stats(),{units:0,batches:0});assert.equal(pose.model.visible,true);
 pool.sync(items);assert.deepEqual(pool.stats(),{units:3,batches:2});assert.ok(items.every(item=>!item.model.visible));
 pool.dispose();assert.ok(items.every(item=>item.model.visible));geometry.dispose();material.dispose();
});
test('large identical hull groups have independent frustum bounds and preserve material arrays, identity and singletons',()=>{
 const scene=new THREE.Scene(),geometry=new THREE.BoxGeometry(4,4,8),materials=[new THREE.MeshStandardMaterial(),new THREE.MeshStandardMaterial()],factory=()=>new THREE.Mesh(geometry,[...materials]),pool=createUnitInstancePool(scene);
 // Three spatial clusters: the final singleton must stay visible and independent.
 const items=Array.from({length:9},(_,i)=>{const model=factory();model.position.set(i===8?3*UNIT_INSTANCE_CHUNK_SIZE:Math.floor(i/4)*UNIT_INSTANCE_CHUNK_SIZE+(i%4)*18+20,1,20);scene.add(model);return {id:'capital-'+i,model,asset:factory,key:'hull:test',visualOnly:false};});
 pool.sync(items);assert.deepEqual(pool.stats(),{units:8,batches:2});assert.equal(items[8].model.visible,true);
 assert.deepEqual(pool.pickMeshes().map(batch=>batch.count),[4,4]);assert.deepEqual(pool.pickMeshes()[0].material,materials);
 const camera=new THREE.OrthographicCamera(-100,100,100,-100,.1,1000);camera.position.set(50,150,20);camera.up.set(0,0,-1);camera.lookAt(50,0,20);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 assert.equal(pool.pickMeshes().filter(batch=>frustum.intersectsObject(batch)).length,1);
 for(const batch of pool.pickMeshes())for(let i=0;i<batch.count;i++)assert.ok(pool.has(unitPickId({object:batch,instanceId:i})));
 const first=pool.pickMeshes()[0];items[4].model.position.x+=10;pool.sync(items);assert.equal(pool.pickMeshes()[0],first);
 pool.dispose();geometry.dispose();materials.forEach(mat=>mat.dispose());
});
