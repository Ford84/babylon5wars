import * as THREE from 'three';
import {modelYawCorrection,glbPreviewExtent,showcaseFormation} from '../shared/ship-assets.mjs';

// Geometry, local orientation, centring, and formation placement only.
// No camera, event handlers, modal lifecycle or asset leases here.
export function createPreviewFormation(group,model){
    const formation=showcaseFormation(model);
    const countLabel=formation.length>1?' · '+formation.length+' craft':'';
    const addFormation=object=>{
      for(const [x,y,z,pitch=0,bank=0] of formation){
        const slot=new THREE.Group();
        slot.position.set(x,y,z);slot.rotation.set(pitch,0,bank);
        const yaw=formation.length>1?modelYawCorrection(model):0;
        if(yaw){const oriented=new THREE.Group();oriented.rotation.y=yaw;oriented.add(object.clone(true));slot.add(oriented);}else slot.add(object.clone(true));
        group.add(slot);
      }
    };
 return {formation,countLabel,addFormation};
}
// Build a per-vessel scene hierarchy without copying the leased geometry or materials.
// Transforms are GLTF-local, applied before either viewer or map normalisation.
export function clonePresentationModel(source,model){
 if(!model.assembly)return source.clone(true);
 const group=new THREE.Group();
 for(const part of model.assembly){
  const instance=new THREE.Group();
  instance.position.fromArray(part.translation);
  instance.quaternion.fromArray(part.rotation);
  instance.add(source.clone(true));
  group.add(instance);
 }
 return group;
}
export function addGlbPreview({source,model,commonScale,group,formation,addFormation}){
 const object=clonePresentationModel(source,model);if(model.previewRotation)object.rotation.set(...model.previewRotation);const bounds=new THREE.Box3().setFromObject(object),size=bounds.getSize(new THREE.Vector3()),centre=bounds.getCenter(new THREE.Vector3());const scale=(model.previewSize||28)/glbPreviewExtent(model,size);if(commonScale){const pivot=new THREE.Group();pivot.add(object);pivot.position.copy(centre.negate());const scaled=new THREE.Group();scaled.add(pivot);scaled.scale.setScalar(scale);addFormation(scaled);}else{object.position.copy(centre.multiplyScalar(-scale));object.scale.setScalar(scale);addFormation(object);}group.rotation.y=formation.length===1?modelYawCorrection(model):0;
}

 // Tactical hull orientation must precede bounds and ground alignment.
export function isHorizontalStation(id){return /^civilian-freedom-station(?:-2243|-2258)?$/.test(id||'');}
export function prepareTacticalHull(source,model,stationHorizontal=false){
 const object=clonePresentationModel(source,model),pivot=new THREE.Group(),orientation=new THREE.Group();
 pivot.add(orientation);orientation.add(object);
 if(model.mapRotation)object.rotation.set(...model.mapRotation);
 if(stationHorizontal)orientation.rotation.x=-Math.PI/2;
 pivot.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(pivot),size=bounds.getSize(new THREE.Vector3()),centre=bounds.getCenter(new THREE.Vector3());
 const extent=Math.max(size.x,size.y,size.z);
 if(!Number.isFinite(extent)||extent<=0)throw new Error('Invalid hull model bounds');
 pivot.position.set(-centre.x,-bounds.min.y,-centre.z);
 const group=new THREE.Group();group.add(pivot);group.scale.setScalar((model.mapSize||14)/extent);
 return group;
}
