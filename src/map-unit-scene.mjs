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

// Pool identical static unit factories while preserving independent unit
// anchors, rings, world transforms and pick IDs. Hidden source clones retain
// the existing audit and lifecycle; only the GPU batches are rendered.
function unitStaticParts(model){
 if(!model.visible||!model.matrixAutoUpdate)return null;
 model.updateWorldMatrix(true,true);
 const parts=[];let supported=true;
 model.traverse(node=>{
  if(!node.visible||node.isSkinnedMesh||node.isInstancedMesh||node.isLine||node.isPoints||node.isSprite||node.animations?.length||node.morphTargetInfluences?.length||node.isLight){supported=false;return;}
  if(!node.isMesh)return;
  const materials=Array.isArray(node.material)?node.material:[node.material];
  if(!node.geometry||!materials.length||materials.some(mat=>!mat||mat.transparent||mat.isShaderMaterial)||node.matrixWorld.determinant()<=0||node.customDepthMaterial||node.customDistanceMaterial||node.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender||node.onAfterRender!==THREE.Object3D.prototype.onAfterRender){supported=false;return;}
  parts.push(node);
 });
 return supported&&parts.length?parts:null;
}
const sameMaterials=(a,b)=>a===b||Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((mat,i)=>mat===b[i]);
const matchingPart=(a,b)=>a.geometry===b.geometry&&sameMaterials(a.material,b.material)&&a.layers.mask===b.layers.mask&&a.renderOrder===b.renderOrder&&a.castShadow===b.castShadow&&a.receiveShadow===b.receiveShadow&&a.frustumCulled===b.frustumCulled;
export function unitPickId(hit){
 const ids=hit.object.userData.unitInstanceIds;
 return ids?ids[hit.instanceId]:hit.object.userData.shipId;
}
export const UNIT_INSTANCE_CHUNK_SIZE=384;
export function spatialUnitGroups(items){
 if(items.length<=8)return [{chunk:'all',items}];
 const chunks=new Map(),position=new THREE.Vector3();
 for(const item of items){
  position.setFromMatrixPosition(item.model.matrixWorld);
  const chunk=Math.floor(position.x/UNIT_INSTANCE_CHUNK_SIZE)+':'+Math.floor(position.z/UNIT_INSTANCE_CHUNK_SIZE);
  if(!chunks.has(chunk))chunks.set(chunk,[]);
  chunks.get(chunk).push(item);
 }
 return [...chunks].map(([chunk,items])=>({chunk,items}));
}
export function createUnitInstancePool(scene){
 const root=new THREE.Group();root.name='Tactical Unit GPU Batches';scene.add(root);
 let groups=[],pooled=new Map(),pickMeshes=[];
 function remove(group){for(const batch of group.batches){batch.removeFromParent();batch.dispose();}}
 function restore(){for(const {model} of pooled.values())model.visible=true;}
 function sync(candidates){
  restore();
  const buckets=new Map(),next=[],used=new Set(),result=new Map(),picks=[];
  for(const candidate of candidates){
   const {model,asset,key,visualOnly}=candidate;
   if(!asset)continue;
   const parts=unitStaticParts(model);if(!parts)continue;
   if(!buckets.has(asset))buckets.set(asset,new Map());
   const keys=buckets.get(asset),k=JSON.stringify([key,!!visualOnly]);
   if(!keys.has(k))keys.set(k,[]);
   keys.get(k).push({...candidate,parts});
  }
  root.updateWorldMatrix(true,false);
  const inverse=root.matrixWorld.clone().invert(),matrix=new THREE.Matrix4();
  for(const [asset,keys] of buckets)for(const [baseKey,all] of keys)for(const {chunk,items} of spatialUnitGroups(all)){
   const key=JSON.stringify([baseKey,chunk]);
   if(items.length<2)continue;
   const first=items[0].parts;
   if(items.some(item=>item.parts.length!==first.length||item.parts.some((part,i)=>!matchingPart(first[i],part))))continue;
   let group=groups.find(g=>g.asset===asset&&g.key===key&&g.models.length===items.length&&g.models.every((model,i)=>model===items[i].model)&&g.ids.every((id,i)=>id===items[i].id)&&g.parts.length===first.length&&g.parts.every((part,i)=>matchingPart(part,first[i])));
   if(!group){
    const batches=[];
    try{
     for(const part of first){
      const batch=new THREE.InstancedMesh(part.geometry,part.material,items.length);batches.push(batch);
      batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);batch.layers.mask=part.layers.mask;batch.renderOrder=part.renderOrder;batch.castShadow=part.castShadow;batch.receiveShadow=part.receiveShadow;batch.frustumCulled=part.frustumCulled;
      batch.userData.unitInstanceIds=items.map(item=>item.id);
     }
     group={asset,key,models:items.map(item=>item.model),ids:items.map(item=>item.id),parts:first,batches,matrices:first.map(()=>[])};
     root.add(...batches);
    }catch(error){for(const batch of batches)batch.dispose();throw error;}
   }
   used.add(group);next.push(group);
   for(const [j,batch] of group.batches.entries()){
    let changed=false;
    for(const [i,item] of items.entries()){
     matrix.multiplyMatrices(inverse,item.parts[j].matrixWorld);
     const cached=group.matrices[j][i];
     if(!cached||!cached.equals(matrix)){batch.setMatrixAt(i,matrix);group.matrices[j][i]=matrix.clone();changed=true;}
    }
    if(changed){batch.instanceMatrix.needsUpdate=true;batch.computeBoundingBox();batch.computeBoundingSphere();}
    if(!items[0].visualOnly)picks.push(batch);
   }
   for(const [i,item] of items.entries()){
    item.model.visible=false;
    result.set(item.id,{model:item.model,batches:group.batches,index:i});
   }
  }
  for(const group of groups)if(!used.has(group))remove(group);
  groups=next;pooled=result;pickMeshes=picks;
 }
 return {sync,has:id=>pooled.has(id),pickMeshes:()=>pickMeshes,
  audit(id){const entry=pooled.get(id);return entry?{unitInstanced:true,unitInstanceIndex:entry.index,unitBatchCount:entry.batches.length,unitBatchCounts:entry.batches.map(batch=>batch.count),unitInstanceId:entry.batches[0].userData.unitInstanceIds[entry.index]}:{unitInstanced:false};},
  stats:()=>({units:pooled.size,batches:groups.reduce((sum,g)=>sum+g.batches.length,0)}),
  dispose(){restore();for(const group of groups)remove(group);groups=[];pooled=new Map();pickMeshes=[];root.removeFromParent();}
 };
}
