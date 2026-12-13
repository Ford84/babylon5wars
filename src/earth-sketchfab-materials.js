import * as THREE from 'three';

// Earth (8K), ADITYA 3D, CC BY 4.0. Captured 2026-12-13 20:06:35 UTC.
// Source: 7d4d3a2df14c4b60a2b2e3546653f94a. Shader translation is an approximation.
export const EARTH_MATERIAL_CAPTURE = Object.freeze({
 outer:Object.freeze({name:'Atmosphere.002',rgb:Object.freeze([0.05908076892855483,0.1538897966216953,0.22519228147584977]),albedo:1,opacity:0.7147071505186304,mask:0.05739698481997754}),
 inner:Object.freeze({name:'Atmosphere_Inner_Glow.007',rgb:Object.freeze([0.0034898527936024493,0.1137515894451529,0.45265085909163033]),albedo:0.477969695136809,opacity:1}),
 clouds:Object.freeze({name:'Planet.001',albedo:0.361400573319718,opacity:1,opacityOffset:-0.3341805350890237,normalStrength:0.08787326817626967}),
 surface:Object.freeze({name:'Planet',bump:3.8561143241958487,glossiness:0.6050085778189486,specular:0.781745167168436}),
 sourceDuration:33.283,referenceTime:2.323026787894429,
 sunSource:Object.freeze([0.8689373845066911,-0.13111585932005898,0.4772383610329676]),
 sunExportCandidate:Object.freeze([0.8689373845066911,0.4772383610329676,0.13111585932005898]),
 outerRadiusRatio:1.1085
});
// Keep the capture immutable. These are renderer-specific calibration candidates,
// not new source material values. The previous preset supports controlled A/B.
export const EARTH_STAGE3_MATERIAL=Object.freeze({glossiness:EARTH_MATERIAL_CAPTURE.surface.glossiness,ior:1.5,cloudAlbedoGain:1,anisotropy:1});
export const EARTH_CALIBRATED_MATERIAL=Object.freeze({glossiness:.75,ior:1.55,cloudAlbedoGain:1.15,anisotropy:8});
const BASE='/models/terrain/earth-materials/',cache=new Map();
const tiers=Object.freeze({standard:1,high:2,'4k':4,ultra:8});
const roles=new Map(Object.entries(EARTH_MATERIAL_CAPTURE).filter(([,v])=>v?.name).map(([k,v])=>[v.name,k]));
export function earthMaterialRole(material){return roles.get(material?.name)??null;}
export function earthTextureTier(choice){const k=typeof choice==='number'?choice:choice?.resolution??tiers[choice?.quality??choice];if(![1,2,4,8].includes(k))throw Error('Unknown Earth texture tier');return k;}
export function earthRoughness(gloss,calibration=EARTH_CALIBRATED_MATERIAL){return 1-THREE.MathUtils.clamp(gloss,0,1)*calibration.glossiness;}
function configureTexture(t){
 t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;
 t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
// Reference-count scalar textures across instances and resolution swaps.
function acquireTexture(url,loader){
 let e=cache.get(url);
 if(!e){e={refs:0,texture:null};cache.set(url,e);
  e.ready=Promise.resolve().then(()=>loader.loadAsync(url)).then(t=>{e.texture=configureTexture(t);if(e.refs===0)t.dispose();return t;}).catch(error=>{if(cache.get(url)===e)cache.delete(url);throw error;});
 }
 e.refs++;let released=false;
 return {ready:e.ready,dispose(){if(released)return;released=true;if(--e.refs===0){if(cache.get(url)===e)cache.delete(url);e.texture?.dispose();}}};
}
export function earthTextureCacheSize(){return cache.size;}
function additive(m,opacity){
 m.transparent=true;m.opacity=opacity;m.depthWrite=false;m.depthTest=true;m.side=THREE.FrontSide;m.forceSinglePass=true;
 m.blending=THREE.CustomBlending;m.blendEquation=THREE.AddEquation;m.blendSrc=THREE.SrcAlphaFactor;m.blendDst=THREE.OneFactor;
 m.blendEquationAlpha=THREE.AddEquation;m.blendSrcAlpha=THREE.OneFactor;m.blendDstAlpha=THREE.OneMinusSrcAlphaFactor;
 m.premultipliedAlpha=false;m.toneMapped=false;
}
function surfaceMaterial(m,original,textures,worldRadius,calibration){
 const cfg=EARTH_MATERIAL_CAPTURE.surface;
 if(!original.roughnessMap)throw Error('Missing exported Earth roughness map');
 if((original.map?.channel??0)!==0)throw Error('Unexpected Earth surface UV channel');
 m.metalness=0;m.roughness=1;
 // Exported green channel stores 1 - source gloss. Sharpen ocean highlights
 // with a bounded microsurface factor while keeping rough land rough.
 const gloss=calibration.glossiness.toFixed(16);
 m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor = 1.0 - (1.0 - roughnessFactor) * '+gloss+';');};
 m.customProgramCacheKey=()=> 'earth-sketchfab-gloss-factor-'+gloss;
 m.bumpMap=textures.bump;
 // Three derivative scale is in scene units; verify this candidate in screenshots.
 m.bumpScale=cfg.bump*worldRadius/10;
 if('specularIntensity' in m)m.specularIntensity=cfg.specular;
 if('ior' in m)m.ior=calibration.ior;
 m.normalMap=null;m.emissive?.setRGB(0,0,0);m.emissiveMap=null;
 m.transparent=false;m.opacity=1;m.alphaTest=0;m.depthWrite=true;m.depthTest=true;m.side=THREE.FrontSide;m.toneMapped=false;
}
function layerMaterial(m,original,role,textures,ownedTextures,calibration,maxAnisotropy){
 const cfg=EARTH_MATERIAL_CAPTURE[role];additive(m,cfg.opacity);m.alphaTest=cfg.mask??0;
 m.metalness=0;m.roughness=1;m.roughnessMap=null;m.emissive?.setRGB(0,0,0);m.emissiveMap=null;m.map=null;
 if(role==='clouds'){
  if(!original.map)throw Error('Missing exported cloud alpha texture');
  // Shared image; independent captured opacity UV transform. Sample alpha.
  const alpha=original.map.clone();ownedTextures.push(alpha);alpha.offset.x=cfg.opacityOffset;alpha.updateMatrix();
  // The original 8K alpha matches the source exactly; preserve it, with
  // hardware-bounded anisotropy on grazing-angle cloud sampling.
  alpha.anisotropy=Math.max(1,Math.min(calibration.anisotropy,maxAnisotropy));
  alpha.needsUpdate=true;m.alphaMap=alpha;
  m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>','#ifdef USE_ALPHAMAP\n diffuseColor.a *= texture2D(alphaMap, vAlphaMapUv).a;\n #endif');};
  m.customProgramCacheKey=()=> 'earth-sketchfab-cloud-alpha-v1';
  const albedo=Math.min(1,cfg.albedo*calibration.cloudAlbedoGain);
  m.color.setRGB(albedo,albedo,albedo,THREE.LinearSRGBColorSpace);
  if('specularIntensity' in m)m.specularIntensity=0;
  // Exported normal texture is constant; do not invent cloud relief.
  m.normalMap=null;m.normalScale?.set(cfg.normalStrength,cfg.normalStrength);
 }else{
  m.alphaMap=textures[role];m.color.setRGB(...cfg.rgb,THREE.LinearSRGBColorSpace).multiplyScalar(cfg.albedo);
  if('specularIntensity' in m)m.specularIntensity=1;m.normalMap=null;
 }
 if(cfg.mask!==undefined){
  // Test original mask before independent opacity multiplier.
  m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>','if (texture2D(alphaMap, vAlphaMapUv).g < alphaTest) discard;');};
  m.customProgramCacheKey=()=> 'earth-sketchfab-raw-alpha-mask-v1';
 }
}
// Operate once on the assembled clone, including both 8K GLB parts.
export async function prepareEarthMaterials(object,choice,{worldRadius,loader=new THREE.TextureLoader(),calibration=EARTH_CALIBRATED_MATERIAL,maxAnisotropy=1}={}){
 if(!(worldRadius>0&&Number.isFinite(worldRadius)))throw Error('Invalid Earth radius');
 const k=earthTextureTier(choice),found=new Set();
 object.traverse(n=>{if(n.isMesh)for(const m of (Array.isArray(n.material)?n.material:[n.material])){const role=earthMaterialRole(m);if(role)found.add(role);}});
 for(const role of ['surface','clouds','outer','inner'])if(!found.has(role))throw Error('Earth material missing: '+role);
 const leases=[],clones=new Map(),textures={},ownedTextures=[];
 try{
  for(const [kind,file] of [['outer','outer-alpha.png'],['inner','inner-alpha.png'],['bump','bump-'+k+'k.jpg']]){
   const lease=acquireTexture(BASE+file,loader);leases.push(lease);textures[kind]=await lease.ready;
  }
  const replace=original=>{
   const role=earthMaterialRole(original);if(!role)return original;if(clones.has(original))return clones.get(original);
   const m=original.clone();clones.set(original,m);
   if(role==='surface')surfaceMaterial(m,original,textures,worldRadius,calibration);else layerMaterial(m,original,role,textures,ownedTextures,calibration,maxAnisotropy);
   m.needsUpdate=true;return m;
  };
  const assignments=[];object.traverse(n=>{if(n.isMesh)assignments.push([n,Array.isArray(n.material)?n.material.map(replace):replace(n.material)]);});
  for(const [n,m] of assignments)n.material=m;
  return [...clones.values(),...ownedTextures,...leases];
 }catch(error){for(const m of clones.values())m.dispose();for(const t of ownedTextures)t.dispose();for(const lease of leases)lease.dispose();throw error;}
}
// Gameplay coverage is represented by the authoritative hex overlay, not scaling these meshes.
export function describeEarthAtmosphere(object){
 let shells=0;object.traverse(n=>{if(n.isMesh){const mats=Array.isArray(n.material)?n.material:[n.material];if(mats.length&&mats.every(m=>['outer','inner'].includes(earthMaterialRole(m))))shells++;}});
 return {resources:[],shells,fallback:false};
}

// Read decoded source sizes, not the requested tier or an assumed GPU allocation.
export function earthMaterialDiagnostics(object){
 const out={};
 const describe=t=>{const image=t?.image;if(!image)return null;return {width:image.width??image.naturalWidth??null,height:image.height??image.naturalHeight??null,anisotropy:t.anisotropy};};
 object.traverse(n=>{if(!n.isMesh)return;for(const m of (Array.isArray(n.material)?n.material:[n.material])){
  const role=earthMaterialRole(m);
  if(role==='surface'){out.surface=describe(m.map);out.bump=describe(m.bumpMap);out.roughness=describe(m.roughnessMap);}
  if(role==='clouds')out.cloud=describe(m.alphaMap);
 }});
 return out;
}
