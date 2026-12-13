import * as THREE from 'three';
// Stable unit identity: reconcile visible models without recreating a WebGL renderer.
export function reconcileSceneUnits(instances,layout,{describe,create,update,remove}){
 const live=new Set();
 layout.forEach((entry,i)=>{
  const id=entry.unit.id??i,descriptor=describe(entry.unit);
  if(live.has(id))throw Error('Duplicate tactical unit ID: '+id);
  live.add(id);
  let current=instances.get(id);
  if(current&&(current.key!==descriptor.key||current.asset!==descriptor.asset)){
   remove(current);instances.delete(id);current=undefined;
  }
  if(!current){
   current={...create(entry,descriptor,id),key:descriptor.key,asset:descriptor.asset};
   instances.set(id,current);
  }
  update(current,entry,id);
 });
 for(const [id,current] of instances)if(!live.has(id)){remove(current);instances.delete(id);}
}
export function clearSceneUnits(instances,remove){
 for(const current of instances.values())remove(current);
 instances.clear();
}

// Static tactical craft: one instance buffer per template mesh, local to the
// owning flight. Geometry/material ownership stays with the factory/cache.
// The legacy slot transform overwrites template root position and rotation,
// but retains its scale and every nested mesh transform.
export function makeInstancedFormation(template,slots){
 if(!slots.length||!template.matrixAutoUpdate)return null;
 const parts=[];let supported=true;
 template.position.set(0,0,0);template.rotation.set(0,0,0);template.updateMatrixWorld(true);
 template.traverse(node=>{
  if(!node.visible||node.isSkinnedMesh||node.isInstancedMesh||node.isLine||node.isPoints||node.isSprite||node.animations?.length||node.morphTargetInfluences?.length||node.isLight){supported=false;return;}
  if(!node.isMesh)return;
  const materials=Array.isArray(node.material)?node.material:[node.material];
  if(!node.geometry||!materials.length||materials.some(mat=>!mat||mat.transparent||mat.isShaderMaterial)||node.matrixWorld.determinant()<=0||node.customDepthMaterial||node.customDistanceMaterial||node.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender||node.onAfterRender!==THREE.Object3D.prototype.onAfterRender){supported=false;return;}
  parts.push({node,matrix:node.matrixWorld.clone()});
 });
 if(!supported||!parts.length)return null;
 const group=new THREE.Group(),slotObject=new THREE.Object3D(),matrix=new THREE.Matrix4();
 const placements=slots.map(({display})=>{const [x,height,z,pitch,bank]=display;slotObject.position.set(x,1+height,z);slotObject.rotation.set(pitch,0,bank);slotObject.updateMatrix();return slotObject.matrix.clone();});
 const ids=slots.map(s=>s.slot);
 try{
  for(const {node,matrix:local} of parts){
   const batch=new THREE.InstancedMesh(node.geometry,node.material,slots.length);
   group.add(batch);
   batch.layers.mask=node.layers.mask;batch.renderOrder=node.renderOrder;batch.castShadow=node.castShadow;batch.receiveShadow=node.receiveShadow;batch.frustumCulled=node.frustumCulled;
   batch.userData={...node.userData,fighterSlots:[...ids]};
   placements.forEach((placement,i)=>batch.setMatrixAt(i,matrix.multiplyMatrices(placement,local)));
   batch.instanceMatrix.needsUpdate=true;batch.computeBoundingBox();batch.computeBoundingSphere();
  }
  group.userData.fighterInstanced=true;
  // Audit actual GPU slots, not the requested slot count. Cache local extent
  // before the flight anchor/facing is applied; no audit-only buffer clones.
  group.updateMatrixWorld(true);
  const size=new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3());
  group.userData.fighterExtent=Math.max(size.x,size.z);
  return group;
 }catch(error){disposeFormationInstances(group);throw error;}
}
export function disposeFormationInstances(model){
 if(model.userData.fighterInstanced||model.children.some(o=>o.isInstancedMesh&&Array.isArray(o.userData.fighterSlots))){
  for(const batch of model.children)if(batch.isInstancedMesh&&Array.isArray(batch.userData.fighterSlots))batch.dispose();
 }
}
export function fighterFormationAudit(model){
 const batches=model.children.filter(o=>o.isInstancedMesh&&Array.isArray(o.userData.fighterSlots));
 if(!model.userData.fighterInstanced)return {formationCount:model.children.length,fighterInstanced:false,fighterDrawBatches:0};
 const slots=[...new Set(batches.flatMap(batch=>batch.userData.fighterSlots.slice(0,batch.count)))];
 return {formationCount:slots.length,fighterInstanced:true,fighterDrawBatches:batches.length,fighterInstanceSlots:slots,fighterBatchCounts:batches.map(batch=>batch.count)};
}
