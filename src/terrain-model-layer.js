import * as THREE from 'three';
import {acquireModelAsset} from './model-loaders.js';
import {terrainModelPlan,ASTEROID_FIELD_MODEL,ASTEROID_ROCK_LIBRARY} from '../shared/terrain-models.mjs';
// Keep terrain outside the ship picking / combat token registry. The same
// authoritative hex overlay remains available even when a GLB cannot load.
const DETAIL_HEX_LIMIT=3;
function centreModel(source,diameter){
 const content=source.clone(true),pivot=new THREE.Group();pivot.add(content);pivot.updateMatrixWorld(true);
 const b=new THREE.Box3().setFromObject(pivot),c=b.getCenter(new THREE.Vector3()),size=b.getSize(new THREE.Vector3()),extent=Math.max(size.x,size.y,size.z);
 if(!Number.isFinite(extent)||extent<=0)throw Error('Invalid terrain model bounds');
 content.position.sub(c);const outer=new THREE.Group();outer.add(pivot);outer.scale.setScalar(diameter/extent);return outer;
}
function random(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
function asteroidProxy(cells){
 // The fallback is deliberately distinguishable from the supplied rock
 // asset. Instance a lightweight rock geometry to avoid hundreds of calls.
 const density=cells.length>200?24:cells.length>30?72:160;
 const geometry=new THREE.IcosahedronGeometry(1,0),material=new THREE.MeshStandardMaterial({color:0x899099,roughness:.88,metalness:.18});
 const mesh=new THREE.InstancedMesh(geometry,material,cells.length*density),dummy=new THREE.Object3D();let index=0;
 for(const cell of cells){const rng=random((cell.q+10000)*65537+cell.r+10000);for(let i=0;i<density;i++){
  const angle=rng()*Math.PI*2,r=Math.sqrt(rng())*10.3,k=.12+rng()*.48;dummy.position.set(cell.x+r*Math.cos(angle),(rng()-.5)*5,cell.z+r*Math.sin(angle));dummy.rotation.set(rng()*6.28,rng()*6.28,rng()*6.28);dummy.scale.set(k*(.7+rng()*.5),k,k*(.7+rng()*.7));dummy.updateMatrix();mesh.setMatrixAt(index++,dummy.matrix);
 }}mesh.computeBoundingSphere();return mesh;
}
function asteroidInstances(source,cells){
 source.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(source),c=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),extent=Math.max(size.x,size.z);
 if(!Number.isFinite(extent)||extent<=0)throw Error('Invalid asteroid field bounds');
 const groups=new Map();source.traverse(m=>{if(!m.isMesh||m.isSkinnedMesh)return;const key=m.geometry.uuid+':'+(Array.isArray(m.material)?m.material.map(x=>x.uuid).join(','):m.material.uuid);if(!groups.has(key))groups.set(key,{geometry:m.geometry,material:m.material,transforms:[]});groups.get(key).transforms.push(m.matrixWorld.clone());});
 const result=new THREE.Group(),norm=new THREE.Matrix4().makeScale(20/extent,20/extent,20/extent).multiply(new THREE.Matrix4().makeTranslation(-c.x,-c.y,-c.z));
 for(const {geometry,material,transforms} of groups.values()){
  const mesh=new THREE.InstancedMesh(geometry,material,cells.length*transforms.length);let i=0;
  for(const cell of cells){const rotation=((cell.q*13+cell.r*7)%6+6)%6*Math.PI/3,at=new THREE.Matrix4().makeTranslation(cell.x,0,cell.z).multiply(new THREE.Matrix4().makeRotationY(rotation)).multiply(norm);for(const transform of transforms)mesh.setMatrixAt(i++,at.clone().multiply(transform));}
  mesh.computeBoundingSphere();result.add(mesh);
 }if(!result.children.length)throw Error('No asteroid meshes');return result;
}
export function createTerrainModelLayer({scene,map,render,host}){
 const root=new THREE.Group();scene.add(root);let signature='',revision=0,disposed=false,far=0,leases=[],owned=[];
 function clear(){revision++;root.clear();for(const resource of owned)resource.dispose();owned=[];for(const lease of leases)lease.release();leases=[];far=0;}
 function proxyPlanet(p){const geometry=new THREE.SphereGeometry(p.radius,48,24),material=new THREE.MeshStandardMaterial({color:p.model.colour,roughness:1});owned.push(geometry,material);const mesh=new THREE.Mesh(geometry,material);mesh.position.set(p.x,0,p.z);root.add(mesh);return mesh;}
 function update(hazards=[]){
  const plan=terrainModelPlan(map,hazards),next=JSON.stringify(plan);if(disposed||signature===next)return;signature=next;clear();const generation=revision;let loaded=0,failed=0;
  const note=()=>{host.dataset.terrainModelsLoaded=String(loaded);host.dataset.terrainModelsUnavailable=String(failed);host.dataset.terrainAsteroidHexes=String(plan.asteroids.length);host.dataset.terrainPlanetCount=String(plan.planets.length);host.dataset.terrainIndividualAsteroidCount=String(plan.rocks.length);render();};
  const load=(model,apply)=>{const lease=acquireModelAsset(model);leases.push(lease);lease.ready.then(source=>{if(disposed||generation!==revision)return;apply(source);loaded++;note();}).catch(()=>{if(disposed||generation!==revision)return;failed++;note();});};
  for(const p of plan.planets){const fallback=proxyPlanet(p);far=Math.max(far,Math.hypot(p.x,p.z)+p.radius*2);load(p.model,source=>{const globe=centreModel(source,p.radius*2);globe.position.set(p.x,0,p.z);root.remove(fallback);root.add(globe);});}
  if(plan.rocks.length){
   const fallbacks=plan.rocks.map(p=>{
    const geometry=new THREE.IcosahedronGeometry(p.radius,1),material=new THREE.MeshStandardMaterial({color:0x899099,roughness:.88});
    owned.push(geometry,material);const mesh=new THREE.Mesh(geometry,material);mesh.position.set(p.x,0,p.z);mesh.rotation.y=p.rotation;root.add(mesh);return mesh;
   });
   load(ASTEROID_ROCK_LIBRARY,source=>{
    // Validate the scene index before replacing any fallback.
    const models=plan.rocks.map(p=>{const model=source.children[p.model.scene];if(!model)throw Error('Missing asteroid library scene');return model;});
    for(let i=0;i<models.length;i++){const p=plan.rocks[i],rock=models[i].clone(true),pivot=new THREE.Group();pivot.add(rock);pivot.position.set(p.x,0,p.z);pivot.rotation.y=p.rotation;pivot.scale.setScalar(p.radius);root.remove(fallbacks[i]);root.add(pivot);}
   });
  }
  if(plan.asteroids.length){const detailed=plan.asteroids.slice(0,DETAIL_HEX_LIMIT),rest=plan.asteroids.slice(DETAIL_HEX_LIMIT),fallback=asteroidProxy(detailed);root.add(fallback);owned.push(fallback,fallback.geometry,fallback.material);
   if(rest.length){const proxy=asteroidProxy(rest);root.add(proxy);owned.push(proxy,proxy.geometry,proxy.material);}
   load(ASTEROID_FIELD_MODEL,source=>{const instances=asteroidInstances(source,detailed);root.remove(fallback);root.add(instances);instances.traverse(o=>{if(o.isInstancedMesh)owned.push(o);});});
  }note();
 }
 return {update,farDistance:()=>far,dispose(){disposed=true;clear();scene.remove(root);}};
}
