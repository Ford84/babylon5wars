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
// Stage 4 remains the comparison baseline. Change only atmosphere radiance,
// not the captured tint, opacity, geometry, surface, clouds or post-processing.
// These bounded gains are a scattering approximation, not Sketchfab constants.
export const EARTH_ATMOSPHERE_RADIANCE=Object.freeze({outer:1.25,inner:1.15});
export const EARTH_ATMOSPHERIC_MATERIAL=Object.freeze({...EARTH_CALIBRATED_MATERIAL,atmosphereRadiance:EARTH_ATMOSPHERE_RADIANCE});
// Stage 4C: neutralise disc radiance independently of the cyan-blue limb.
// These are renderer-specific candidates, not recovered Sketchfab constants.
export const EARTH_ATMOSPHERE_COLOUR=Object.freeze({
 outer:Object.freeze({centreNeutrality:.35,rimNeutrality:.08,centreWhiteGain:1.08,rimWhiteGain:1}),
 inner:Object.freeze({centreNeutrality:.78,rimNeutrality:.25,centreWhiteGain:1.18,rimWhiteGain:1.02})
});
export const EARTH_ATMOSPHERIC_COLOUR_MATERIAL=Object.freeze({...EARTH_ATMOSPHERIC_MATERIAL,atmosphereColour:EARTH_ATMOSPHERE_COLOUR});
// Stage 4E: use native Blender-derived tangent-space normals rather than
// screen-space derivatives of the smaller, quantised JPEG height map.
// Relief is encoded offline; avoid world-radius-dependent normal strength.
export const EARTH_RELIEF_MATERIAL=Object.freeze({...EARTH_ATMOSPHERIC_COLOUR_MATERIAL,relief:'normal',normalStrength:1});
// Stage 4F only: uniforms are retained across slider edits; no texture reload
// or shader recompilation is required for material values.
export const EARTH_4F_MATERIAL=Object.freeze({...EARTH_RELIEF_MATERIAL,live4F:true});
const liveEarthMaterials=new WeakMap();
function earthSampler(t,settings,maxAnisotropy){
 const mode=settings.textureFilter??2,a=mode===2?Math.max(1,Math.min(settings.anisotropy,maxAnisotropy)):1;
 const filter=mode===0?THREE.LinearMipmapNearestFilter:THREE.LinearMipmapLinearFilter;
 if(t.anisotropy!==a||t.minFilter!==filter||t.magFilter!==THREE.LinearFilter){t.anisotropy=a;t.minFilter=filter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;}
}
export function applyEarth4FMaterials(object,settings,maxAnisotropy=1){
 const seen=new Set();
 object.traverse(n=>{if(!n.isMesh)return;for(const m of (Array.isArray(n.material)?n.material:[n.material])){
  const live=liveEarthMaterials.get(m);if(!live||seen.has(m))continue;seen.add(m);
  if(live.role==='surface'){
   live.gloss.value=settings.glossiness;live.mipBias.value=settings.surfaceMipBias??0;m.normalScale.setScalar(settings.normalStrength);
   if('ior' in m)m.ior=settings.ior;if('specularIntensity' in m)m.specularIntensity=settings.specular;
   for(const t of [m.map,m.roughnessMap,m.normalMap])if(t)earthSampler(t,settings,maxAnisotropy);
  }else if(live.role==='clouds'){
   live.mipBias.value=settings.cloudMipBias??0;live.contrast.value=settings.cloudContrast??1;
   if(settings.textureFilter!==undefined&&m.alphaMap)earthSampler(m.alphaMap,settings,maxAnisotropy);
   const a=Math.min(1,EARTH_MATERIAL_CAPTURE.clouds.albedo*settings.cloudGain);m.color.setRGB(a,a,a,THREE.LinearSRGBColorSpace);
  }else{
   const cfg=EARTH_MATERIAL_CAPTURE[live.role];m.opacity=cfg.opacity*(live.role==='outer'?settings.outerOpacity:settings.innerOpacity);live.haze.value=settings.discHaze;live.illumination.value=settings.atmosphereIllumination??1;live.twilight.value=settings.terminatorSoftness??1;
  }
 }});
 return seen.size;
}
export function earthAtmosphereLuminance([r,g,b]){return .2126*r+.7152*g+.0722*b;}
export function earthAtmosphereTint(rgb,role,viewCos,calibration=EARTH_ATMOSPHERIC_COLOUR_MATERIAL){
 const cfg=calibration.atmosphereColour?.[role];if(!cfg)return rgb.slice();
 const rim=(1-THREE.MathUtils.clamp(viewCos,0,1))**1.6;
 const neutrality=THREE.MathUtils.lerp(cfg.centreNeutrality,cfg.rimNeutrality,rim);
 const whiteGain=THREE.MathUtils.lerp(cfg.centreWhiteGain,cfg.rimWhiteGain,rim);
 const y=earthAtmosphereLuminance(rgb);
 return rgb.map(channel=>THREE.MathUtils.lerp(channel,y,neutrality)*whiteGain);
}
export function earthAtmosphericResponse(sunCos,viewCos,gain=1){
 const t=THREE.MathUtils.clamp((sunCos+.22)/.77,0,1);
 return gain*t*t*(3-2*t)*(1+.35*(1-THREE.MathUtils.clamp(viewCos,0,1))**2);
}
const BASE='/models/terrain/earth-materials/',cache=new Map();
const tiers=Object.freeze({standard:1,high:2,'4k':4,ultra:8});
const roles=new Map(Object.entries(EARTH_MATERIAL_CAPTURE).filter(([,v])=>v?.name).map(([k,v])=>[v.name,k]));
export function earthMaterialRole(material){return roles.get(material?.name)??null;}
export function earthTextureTier(choice){const k=typeof choice==='number'?choice:choice?.resolution??tiers[choice?.quality??choice];if(![1,2,4,8].includes(k))throw Error('Unknown Earth texture tier');return k;}
export function earthRoughness(gloss,calibration=EARTH_CALIBRATED_MATERIAL){return 1-THREE.MathUtils.clamp(gloss,0,1)*calibration.glossiness;}
function configureTexture(t){
 t.flipY=false;t.channel=0;t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;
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
function surfaceMaterial(m,original,textures,worldRadius,calibration,ownedTextures){
 const cfg=EARTH_MATERIAL_CAPTURE.surface;
 if(!original.roughnessMap)throw Error('Missing exported Earth roughness map');
 if((original.map?.channel??0)!==0)throw Error('Unexpected Earth surface UV channel');
 m.metalness=0;m.roughness=1;
 // Exported green channel stores 1 - source gloss. Sharpen ocean highlights
 // with a bounded microsurface factor while keeping rough land rough.
 const gloss=calibration.glossiness.toFixed(16);
 m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor = 1.0 - (1.0 - roughnessFactor) * '+gloss+';');};
 m.customProgramCacheKey=()=> 'earth-sketchfab-gloss-factor-'+gloss+(calibration.relief==='normal'?'-native-normal':'');
 if(calibration.live4F){
  const uniform={value:calibration.glossiness},mipBias={value:0};liveEarthMaterials.set(m,{role:'surface',gloss:uniform,mipBias});
  m.onBeforeCompile=shader=>{shader.uniforms.earthGloss=uniform;shader.uniforms.earthSurfaceMipBias=mipBias;shader.fragmentShader='uniform float earthGloss;\nuniform float earthSurfaceMipBias;\n'+shader.fragmentShader.replace('#include <map_fragment>',THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )','texture2D( map, vMapUv, earthSurfaceMipBias )')).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor = 1.0 - (1.0 - roughnessFactor) * earthGloss;');};
  m.customProgramCacheKey=()=> 'earth-4g-gloss-mip-live';
 }
 if(calibration.relief==='normal'){
  m.bumpMap=null;m.bumpScale=0;
  m.normalMap=textures.normal;m.normalMapType=THREE.TangentSpaceNormalMap;
  m.normalScale?.setScalar(calibration.normalStrength);
 }else{
  m.normalMap=null;m.bumpMap=textures.bump;
  // Retain the captured-parameter approximation as an A/B baseline.
  m.bumpScale=cfg.bump*worldRadius/10*(calibration.bumpGain??1);
 }
 if(calibration.live4F){
  // Clone sampler state, never mutate a texture owned by the cached GLB or lease.
  // Three shares image sources and uploads only distinct sampler configurations.
  for(const key of ['map','roughnessMap','normalMap'])if(m[key]){const t=m[key].clone();ownedTextures.push(t);t.needsUpdate=true;m[key]=t;}
 }
 if('specularIntensity' in m)m.specularIntensity=cfg.specular;
 if('ior' in m)m.ior=calibration.ior;
 m.emissive?.setRGB(0,0,0);m.emissiveMap=null;
 m.transparent=false;m.opacity=1;m.alphaTest=0;m.depthWrite=true;m.depthTest=true;m.side=THREE.FrontSide;m.toneMapped=false;
}
// The source opacity UV unit is remapped to TEXCOORD_0 by glTF export:
// every shell has a constant U=.5 and a radial-shell-specific V. Do not
// substitute spherical surface UVs, or use a second UV attribute.
function atmosphereShader(m,cfg,role,calibration){
 const gain=calibration.atmosphereRadiance?.[role],colour=calibration.atmosphereColour?.[role];
 const haze={value:1},illumination={value:1},twilight={value:1};if(calibration.live4F)liveEarthMaterials.set(m,{role,haze,illumination,twilight});
 // Keep the Stage 4/4B programs available, including no-colour presets.
 const tint=colour? `
    float earthRim = pow(1.0-earthViewCos,1.6);
    float earthLuma = dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
    float earthNeutrality = mix(${colour.centreNeutrality.toFixed(6)},${colour.rimNeutrality.toFixed(6)},earthRim);
    float earthWhiteGain = mix(${colour.centreWhiteGain.toFixed(6)},${colour.rimWhiteGain.toFixed(6)},earthRim);
    earthAtmosphereTint = mix(diffuseColor.rgb,vec3(earthLuma),earthNeutrality)*earthWhiteGain;
 `:'';
 m.onBeforeCompile=shader=>{
  if(calibration.live4F){shader.uniforms.earthDiscHaze=haze;shader.uniforms.earthAtmosphereIllumination=illumination;shader.uniforms.earthTwilightSoftness=twilight;shader.fragmentShader='uniform float earthDiscHaze;\nuniform float earthAtmosphereIllumination;\nuniform float earthTwilightSoftness;\n'+shader.fragmentShader;}
  if(cfg.mask!==undefined)shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>','if (texture2D(alphaMap, vAlphaMapUv).g < alphaTest) discard;');
  if(gain!==undefined)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   // Optically thin additive radiance. The packed shell gradient already
   // represents density; do not multiply by a second Lambert cosine.
   // Smooth twilight taper and bounded oblique path length, no night fill.
   float earthScattering = 0.0;
   vec3 earthAtmosphereTint = diffuseColor.rgb;
   #if NUM_POINT_LIGHTS > 0 || NUM_DIR_LIGHTS > 0
    vec3 earthN = normalize(normal);
    vec3 earthV = isOrthographic ? vec3(0.0,0.0,1.0) : normalize(vViewPosition);
    // Point-light position and -vViewPosition are both view-space.
    // Match Three's ordinary surface/cloud illumination on the tactical map.
    #if NUM_POINT_LIGHTS > 0
     vec3 earthKey = pointLights[0].position + vViewPosition;
    #else
     vec3 earthKey = directionalLights[0].direction;
    #endif
    float earthSunCos = dot(earthN, earthKey/max(length(earthKey),0.000001));
    float earthViewCos = clamp(dot(earthN,earthV),0.0,1.0);
    float earthDay = smoothstep(${calibration.live4F?'-0.22*earthTwilightSoftness':'-0.22'},${calibration.live4F?'0.55*earthTwilightSoftness':'0.55'},earthSunCos);
    float earthPath = 1.0 + 0.35 * pow(1.0-earthViewCos,2.0);
    earthScattering = ${gain.toFixed(6)} * earthDay * earthPath;
    ${tint}
    ${calibration.live4F?'earthScattering *= earthAtmosphereIllumination * mix(earthDiscHaze,1.0,pow(1.0-earthViewCos,2.0));':''}
   #endif
   outgoingLight = earthAtmosphereTint * earthScattering;
   #include <opaque_fragment>
  `);
 };
 m.customProgramCacheKey=()=> ['earth-shell',calibration.live4F?'live4h':'fixed',role,gain===undefined?'stage4':gain.toFixed(6),colour?[colour.centreNeutrality,colour.rimNeutrality,colour.centreWhiteGain,colour.rimWhiteGain].map(v=>v.toFixed(6)).join('-'):'original-tint'].join('-');
}
function layerMaterial(m,original,role,textures,ownedTextures,calibration,maxAnisotropy){
 const cfg=EARTH_MATERIAL_CAPTURE[role];additive(m,cfg.opacity);m.alphaTest=cfg.mask??0;
 m.metalness=0;m.roughness=1;m.roughnessMap=null;m.emissive?.setRGB(0,0,0);m.emissiveMap=null;m.map=null;
 if(role==='clouds'){
  const mipBias={value:0},contrast={value:1};if(calibration.live4F)liveEarthMaterials.set(m,{role,mipBias,contrast});
  if(!original.map)throw Error('Missing exported cloud alpha texture');
  // Shared image; independent captured opacity UV transform. Sample alpha.
  const alpha=original.map.clone();ownedTextures.push(alpha);alpha.offset.x=cfg.opacityOffset;alpha.updateMatrix();
  // The original 8K alpha matches the source exactly; preserve it, with
  // hardware-bounded anisotropy on grazing-angle cloud sampling.
  alpha.anisotropy=Math.max(1,Math.min(calibration.anisotropy,maxAnisotropy));
  alpha.needsUpdate=true;m.alphaMap=alpha;
  m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>','#ifdef USE_ALPHAMAP\n diffuseColor.a *= texture2D(alphaMap, vAlphaMapUv).a;\n #endif');};
  m.customProgramCacheKey=()=> 'earth-sketchfab-cloud-alpha-v1';
  if(calibration.live4F){
   m.onBeforeCompile=shader=>{shader.uniforms.earthCloudMipBias=mipBias;shader.uniforms.earthCloudContrast=contrast;
    shader.fragmentShader='uniform float earthCloudMipBias;\nuniform float earthCloudContrast;\n'+shader.fragmentShader.replace('#include <alphamap_fragment>','#ifdef USE_ALPHAMAP\n float earthAlpha=texture2D(alphaMap,vAlphaMapUv,earthCloudMipBias).a;\n float earthP=pow(earthAlpha,earthCloudContrast),earthQ=pow(1.0-earthAlpha,earthCloudContrast);\n diffuseColor.a *= earthP/max(earthP+earthQ,0.000001);\n #endif');};
   m.customProgramCacheKey=()=> 'earth-4g-cloud-mip-contrast';
  }
  const albedo=Math.min(1,cfg.albedo*calibration.cloudAlbedoGain);
  m.color.setRGB(albedo,albedo,albedo,THREE.LinearSRGBColorSpace);
  if('specularIntensity' in m)m.specularIntensity=0;
  // Exported normal texture is constant; do not invent cloud relief.
  m.normalMap=null;m.normalScale?.set(cfg.normalStrength,cfg.normalStrength);
 }else{
  m.alphaMap=textures[role];m.color.setRGB(...cfg.rgb,THREE.LinearSRGBColorSpace).multiplyScalar(cfg.albedo);
  if('specularIntensity' in m)m.specularIntensity=1;m.normalMap=null;
  atmosphereShader(m,cfg,role,calibration);
 }
}
// Operate once on the assembled clone, including both 8K GLB parts.
export async function prepareEarthMaterials(object,choice,{worldRadius,loader=new THREE.TextureLoader(),calibration=EARTH_RELIEF_MATERIAL,maxAnisotropy=1}={}){
 if(!(worldRadius>0&&Number.isFinite(worldRadius)))throw Error('Invalid Earth radius');
 const k=earthTextureTier(choice),found=new Set();
 object.traverse(n=>{if(n.isMesh)for(const m of (Array.isArray(n.material)?n.material:[n.material])){const role=earthMaterialRole(m);if(role)found.add(role);}});
 for(const role of ['surface','clouds','outer','inner'])if(!found.has(role))throw Error('Earth material missing: '+role);
 const leases=[],clones=new Map(),textures={},ownedTextures=[];
 try{
  const relief=calibration.relief==='normal'?['normal','normal-'+k+'k.webp']:['bump','bump-'+k+'k.jpg'];
  for(const [kind,file] of [['outer','outer-alpha.png'],['inner','inner-alpha.png'],relief]){
   const lease=acquireTexture(BASE+file,loader);leases.push(lease);textures[kind]=await lease.ready;
  }
  const replace=original=>{
   const role=earthMaterialRole(original);if(!role)return original;if(clones.has(original))return clones.get(original);
   const m=original.clone();clones.set(original,m);
   if(role==='surface')surfaceMaterial(m,original,textures,worldRadius,calibration,ownedTextures);else layerMaterial(m,original,role,textures,ownedTextures,calibration,maxAnisotropy);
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
  if(role==='outer'||role==='inner'){
   const uv=n.geometry?.getAttribute('uv');const values=new Set();
   if(uv)for(let i=0;i<uv.count;i++)values.add(Math.round(uv.getY(i)*10000)/10000);
   out[role]={channel:m.alphaMap?.channel??null,uvLevels:values.size,gradient:describe(m.alphaMap),opacity:m.opacity,mask:m.alphaTest};
  }
  if(role==='surface'){out.surface=describe(m.map);out.bump=describe(m.bumpMap);out.normal=describe(m.normalMap);out.reliefMode=m.normalMap?'native-normal':'legacy-bump';out.roughness=describe(m.roughnessMap);}
  if(role==='clouds')out.cloud=describe(m.alphaMap);
 }});
 return out;
}
