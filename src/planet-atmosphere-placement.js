import * as THREE from 'three';
// A material/mesh name is the only safe generic signal for scaling a shell.
// Do not enlarge ground or cloud textures merely because they are transparent.
function isAtmosphere(mesh){
 const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
 const named=m=>/atmospher|inner[ _.-]*glow/i.test(m?.name??'');
 // Mixed surface/shell material groups are not safe to enlarge as a unit.
 return materials.length>1?materials.every(named):/atmospher|inner[ _.-]*glow/i.test(mesh.name)||materials.every(named);
}
export function atmosphereFallback(radius,colour=0x76a9d8){
 const geometry=new THREE.SphereGeometry(radius,48,24),material=new THREE.MeshBasicMaterial({color:colour,transparent:true,opacity:.10,depthWrite:false,depthTest:true,side:THREE.BackSide});
 const mesh=new THREE.Mesh(geometry,material);mesh.name='Atmosphere Envelope Fallback';
 return {mesh,resources:[geometry,material]};
}
// Operate only on a cloned, already-centred model. Scale mesh geometry
// around the planet's world-space origin, without changing animated node
// transforms, clip bindings, shared GLB geometry, or cached materials.
export function fitPlanetAtmosphere(outer,placement,{preserveMaterials=false}={}){
 if(!placement.atmosphereRadius)return {resources:[],shells:0,fallback:false};
 outer.updateWorldMatrix(true,true);
 const origin=outer.getWorldPosition(new THREE.Vector3()),shells=[],bounds=new THREE.Box3();
 outer.traverse(m=>{if(m.isMesh&&m.geometry&&isAtmosphere(m)){shells.push(m);bounds.union(new THREE.Box3().setFromObject(m,true));}});
 const extent=shells.length?Math.max(bounds.max.x-origin.x,origin.x-bounds.min.x,bounds.max.y-origin.y,origin.y-bounds.min.y,bounds.max.z-origin.z,origin.z-bounds.min.z):0;
 if(!Number.isFinite(extent)||extent<=0){
  const proxy=atmosphereFallback(placement.atmosphereRadius/Math.abs(outer.scale.x));outer.add(proxy.mesh);
  return {resources:proxy.resources,shells:0,fallback:true};
 }
 const factor=placement.atmosphereRadius/extent,transform=new THREE.Matrix4().makeTranslation(origin.x,origin.y,origin.z).multiply(new THREE.Matrix4().makeScale(factor,factor,factor)).multiply(new THREE.Matrix4().makeTranslation(-origin.x,-origin.y,-origin.z));
 const resources=[],materials=new Map();
 const materialFor=original=>{
  if(materials.has(original))return materials.get(original);
  const m=original.clone();m.transparent=true;m.depthWrite=false;m.depthTest=true;m.alphaTest=0;m.side=THREE.DoubleSide;m.forceSinglePass=true;
  m.opacity=Math.min(original.opacity??1,.12,1.2/shells.length);
  // Retain Earth-specific limb correction on the cloned material.
  m.onBeforeCompile=original.onBeforeCompile;m.customProgramCacheKey=()=>original.customProgramCacheKey()+'-envelope';
  materials.set(original,m);resources.push(m);return m;
 };
 for(const m of shells){
  const local=m.matrixWorld.clone().invert().multiply(transform).multiply(m.matrixWorld);
  const geometry=m.geometry.clone();geometry.applyMatrix4(local);geometry.computeBoundingBox();geometry.computeBoundingSphere();m.geometry=geometry;resources.push(geometry);
  // Earth already has its own corrected atmosphere profile from PR #313.
  // Resize geometry only: preserve its opacity, face selection and shader.
  if(!preserveMaterials)m.material=Array.isArray(m.material)?m.material.map(materialFor):materialFor(m.material);
 }
 return {resources,shells:shells.length,fallback:false};
}
