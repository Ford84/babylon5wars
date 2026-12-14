import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {readEarthReliefAsset,earthReliefManifest,verifyEarthReliefBytes} from '../scripts/assemble-earth-relief.mjs';
import {prepareEarthMaterials,earthTextureCacheSize,earthTextureTier,earthRoughness,describeEarthAtmosphere,earthMaterialDiagnostics,EARTH_STAGE3_MATERIAL,EARTH_CALIBRATED_MATERIAL,EARTH_ATMOSPHERIC_MATERIAL,EARTH_ATMOSPHERIC_COLOUR_MATERIAL,EARTH_RELIEF_MATERIAL,EARTH_4F_MATERIAL,applyEarth4FMaterials,earthAtmosphereLuminance,earthAtmosphereTint,earthAtmosphericResponse,EARTH_MATERIAL_CAPTURE as C} from '../src/earth-sketchfab-materials.js';
import {EARTH_RENDER_PROFILE,EARTH_STAGE3_RENDER_PROFILE,EARTH_DIRECTION_PROFILE,EARTH_LIGHT_PROFILE,earthSunInExportAxes,EARTH_4F_DEFAULT,EARTH_4F_BASELINE,EARTH_4F_FIELDS,sanitiseEarth4F,earth4FRenderProfile,EARTH_4G_DEFAULT,sanitiseEarth4G,earthRenderDimensions,EARTH_4H_DEFAULT,sanitiseEarth4H,earth4HRenderProfile,earthSolarDirection} from '../src/earth-render-profile.js';
function fixture(split=false){
 const root=new THREE.Group(),surfacePart=new THREE.Group(),atmospherePart=new THREE.Group(),mats={},meshes={};
 if(split)root.add(surfacePart,atmospherePart);
 for(const role of ['outer','inner','clouds','surface']){
  const m=new THREE.MeshPhysicalMaterial();m.name=C[role].name;m.map=new THREE.Texture();
  if(role==='surface')m.roughnessMap=new THREE.Texture();
  if(role==='clouds')m.map.offset.x=-0.28;
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),m);
  (split?(role==='surface'?surfacePart:atmospherePart):root).add(mesh);mats[role]=m;meshes[role]=mesh;
 }
 return {root,mats,meshes};
}
const loader={async loadAsync(){return new THREE.Texture();}};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
test('tier and gloss mapping',()=>{assert.equal(earthTextureTier({quality:'ultra'}),8);assert.equal(earthTextureTier('high'),2);near(earthRoughness(.8,EARTH_STAGE3_MATERIAL),1-.8*C.surface.glossiness);near(earthRoughness(.8),1-.8*EARTH_CALIBRATED_MATERIAL.glossiness);assert.throws(()=>earthTextureTier(3));});
for(const k of [1,2,4,8])test('Earth materials and immutable source geometry, '+k+'K',async()=>{
 const {root,mats,meshes}=fixture(k===8),copy=root.clone(true),loaded=[],resources=await prepareEarthMaterials(copy,k,{worldRadius:10,maxAnisotropy:16,loader:{async loadAsync(url){loaded.push(url);return new THREE.Texture();}}});
 try{
  const byRole={};copy.traverse(n=>{if(n.isMesh)for(const role of Object.keys(mats))if(n.material.name===mats[role].name)byRole[role]=n;});
  const {outer,inner,clouds:cloud,surface}=Object.fromEntries(Object.entries(byRole).map(([role,n])=>[role,n.material]));
  for(const m of [outer,inner,cloud]){assert.equal(m.blending,THREE.CustomBlending);assert.equal(m.blendDst,THREE.OneFactor);assert.equal(m.side,THREE.FrontSide);assert.equal(m.depthWrite,false);}
  near(outer.opacity,C.outer.opacity);near(outer.alphaTest,C.outer.mask);near(inner.color.b,C.inner.rgb[2]*C.inner.albedo);
  near(cloud.alphaMap.offset.x,C.clouds.opacityOffset);near(cloud.color.r,C.clouds.albedo*EARTH_CALIBRATED_MATERIAL.cloudAlbedoGain);assert.equal(cloud.alphaMap.anisotropy,8);assert.equal(mats.clouds.map.anisotropy,1);assert.equal(cloud.alphaMap.source,mats.clouds.map.source);near(mats.clouds.map.offset.x,-.28);
  assert.equal(surface.bumpMap,null);assert.equal(surface.bumpScale,0);assert.ok(surface.normalMap);assert.equal(surface.normalMap.colorSpace,THREE.NoColorSpace);assert.equal(surface.normalMap.channel,0);assert.equal(surface.normalMapType,THREE.TangentSpaceNormalMap);near(surface.normalScale.x,1);near(surface.normalScale.y,1);near(surface.ior,1.55);near(surface.specularIntensity,C.surface.specular);assert.equal(surface.roughnessMap,mats.surface.roughnessMap);assert.equal(mats.surface.bumpMap,null);
  for(const role of Object.keys(meshes))assert.equal(byRole[role].geometry,meshes[role].geometry);
  assert.equal(describeEarthAtmosphere(copy).shells,2);assert.ok(loaded.some(url=>url.endsWith('normal-'+k+'k.webp')));
  const shader={fragmentShader:'#include <roughnessmap_fragment>'};surface.onBeforeCompile(shader);assert.match(shader.fragmentShader,/0\.7500000000000000/);
 }finally{resources.forEach(r=>r.dispose());}assert.equal(earthTextureCacheSize(),0);
});
test('shared leases survive disposal of one planet',async()=>{
 let loads=0;const l={async loadAsync(){loads++;return new THREE.Texture();}};
 const a=fixture(),b=fixture();const ra=await prepareEarthMaterials(a.root,2,{worldRadius:4,loader:l});const rb=await prepareEarthMaterials(b.root,2,{worldRadius:7,loader:l});
 try{assert.equal(loads,3);assert.ok(a.meshes.surface.material.normalMap);assert.equal(a.meshes.surface.material.normalMap,b.meshes.surface.material.normalMap);assert.deepEqual(a.meshes.surface.material.normalScale.toArray(),b.meshes.surface.material.normalScale.toArray());ra.forEach(r=>r.dispose());assert.equal(earthTextureCacheSize(),3);}finally{ra.forEach(r=>r.dispose());rb.forEach(r=>r.dispose());}assert.equal(earthTextureCacheSize(),0);
});
test('failed texture load releases cache and leaves materials unchanged',async()=>{
 const {root,mats,meshes}=fixture();let loads=0;await assert.rejects(prepareEarthMaterials(root,1,{worldRadius:10,loader:{async loadAsync(){if(++loads===2)throw Error('load failed');return new THREE.Texture();}}}),/load failed/);
 assert.equal(earthTextureCacheSize(),0);assert.equal(meshes.outer.material,mats.outer);
});
test('incomplete split planet is rejected before loading textures',async()=>{
 const {root,meshes}=fixture(true);meshes.inner.removeFromParent();await assert.rejects(prepareEarthMaterials(root,8,{worldRadius:10,loader:{async loadAsync(){throw Error('unexpected texture request');}}}),/Earth material missing: inner/);
 assert.equal(earthTextureCacheSize(),0);
});

test('all six committed Earth scalar textures match the original-derived manifest',async()=>{
 const base=new URL('../public/models/terrain/earth-materials/',import.meta.url);
 const {textures}=JSON.parse(await readFile(new URL('manifest.json',base),'utf8'));
 assert.deepEqual(Object.keys(textures).sort(),['bump-1k.jpg','bump-2k.jpg','bump-4k.jpg','bump-8k.jpg','inner-alpha.png','outer-alpha.png']);
 for(const [name,expected] of Object.entries(textures)){
  const bytes=await readFile(new URL(name,base));
  assert.equal(bytes.length,expected.bytes,name);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),expected.sha256,name);
 }
});

test('inverse captured root rotation maps light into GLB axes without changing its length',()=>{
 const original=new THREE.Vector3(...C.sunSource);
 const mapped=new THREE.Vector3(...earthSunInExportAxes(C.sunSource));
 near(original.length(),mapped.length());
 const roundTrip=mapped.clone().applyAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2);
 assert.ok(roundTrip.distanceTo(original)<1e-12);
 assert.deepEqual(EARTH_DIRECTION_PROFILE.sunDirection,C.sunExportCandidate);
 const tactical=new THREE.Vector3(-Math.sqrt(3)/2,2,.5).normalize();
 assert.ok(original.dot(tactical)<0);assert.ok(mapped.dot(tactical)>0);
 assert.equal(EARTH_DIRECTION_PROFILE.sunlight,EARTH_STAGE3_RENDER_PROFILE.sunlight);
 assert.ok(EARTH_LIGHT_PROFILE.sunlight>EARTH_DIRECTION_PROFILE.sunlight);
 assert.equal(EARTH_RENDER_PROFILE.exposure,EARTH_STAGE3_RENDER_PROFILE.exposure);
 assert.equal(EARTH_RENDER_PROFILE.environmentEnabled,false);
});
test('decoded cloud dimensions and anisotropy respect hardware and do not mutate the source',async()=>{
 const {root,mats}=fixture();mats.clouds.map.image={width:4096,height:2048};
 const a=root.clone(true),res=await prepareEarthMaterials(a,4,{worldRadius:10,maxAnisotropy:4,loader});
 try{
  assert.deepEqual(earthMaterialDiagnostics(a).cloud,{width:4096,height:2048,anisotropy:4});
  assert.equal(mats.clouds.map.anisotropy,1);
  assert.equal(mats.clouds.map.offset.x,-.28);
 }finally{res.forEach(r=>r.dispose());}
});
test('Stage 3 comparison preset retains captured gloss, cloud colour and filtering',async()=>{
 const {root,meshes}=fixture(),res=await prepareEarthMaterials(root,2,{worldRadius:10,maxAnisotropy:16,calibration:EARTH_STAGE3_MATERIAL,loader});
 try{
  near(meshes.clouds.material.color.r,C.clouds.albedo);assert.equal(meshes.clouds.material.alphaMap.anisotropy,1);
  near(meshes.surface.material.ior,1.5);
  const shader={fragmentShader:'#include <roughnessmap_fragment>'};meshes.surface.material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/0\.6050085778189486/);
 }finally{res.forEach(r=>r.dispose());}
});

test('atmospheric radiance has no night fill, finite grazing response and a smooth twilight taper',()=>{
 for(const gain of Object.values(EARTH_ATMOSPHERIC_MATERIAL.atmosphereRadiance)){
  assert.equal(earthAtmosphericResponse(-1,0,gain),0);
  assert.equal(earthAtmosphericResponse(-.22,1,gain),0);
  assert.ok(earthAtmosphericResponse(0,1,gain)>0);
  assert.ok(earthAtmosphericResponse(.3,1,gain)>earthAtmosphericResponse(0,1,gain));
  near(earthAtmosphericResponse(1,1,gain),gain);
  near(earthAtmosphericResponse(1,0,gain),1.35*gain);
 }
});
test('only atmospheric shader changes; source mask, UV0, additive depth and cloud/surface programs retained',async()=>{
 const {root,mats}=fixture(true),a=root.clone(true),b=root.clone(true);
 const ra=await prepareEarthMaterials(a,8,{worldRadius:10,loader,calibration:EARTH_CALIBRATED_MATERIAL});
 const rb=await prepareEarthMaterials(b,8,{worldRadius:10,loader,calibration:EARTH_ATMOSPHERIC_COLOUR_MATERIAL});
 function roleMap(o){const out={};o.traverse(n=>{if(n.isMesh)out[n.material.name]=n.material;});return out;}
 try{
  const old=roleMap(a),now=roleMap(b);
  for(const role of ['surface','clouds'])assert.equal(now[C[role].name].customProgramCacheKey(),old[C[role].name].customProgramCacheKey());
  for(const role of ['outer','inner']){
   const mat=now[C[role].name],prior=old[C[role].name];
   assert.equal(mat.alphaMap,prior.alphaMap);assert.equal(mat.alphaMap.channel,0);
   assert.equal(mat.opacity,prior.opacity);assert.equal(mat.alphaTest,prior.alphaTest);
   assert.equal(mat.depthWrite,false);assert.equal(mat.blendDst,THREE.OneFactor);
   assert.ok(mat.color.equals(prior.color));
   const shader={fragmentShader:'#include <alphatest_fragment>\n#include <opaque_fragment>'};
   mat.onBeforeCompile(shader);
   assert.match(shader.fragmentShader,/earthScattering/);assert.match(shader.fragmentShader,/smoothstep\(-0\.22,0\.55,earthSunCos\)/);
   if(role==='outer')assert.match(shader.fragmentShader,/texture2D\(alphaMap, vAlphaMapUv\).g < alphaTest/);
   assert.equal(mats[role].alphaMap,null);
  }
 }finally{ra.forEach(x=>x.dispose());rb.forEach(x=>x.dispose());}
 assert.equal(earthTextureCacheSize(),0);
});

test('Stage 4C disc tint is more neutral at preserved luminance; cyan limb and source values retained',()=>{
 for(const role of ['outer','inner']){
  const rgb=C[role].rgb.map(v=>v*C[role].albedo);
  const disc=earthAtmosphereTint(rgb,role,1),rim=earthAtmosphereTint(rgb,role,0);
  const cfg=EARTH_ATMOSPHERIC_COLOUR_MATERIAL.atmosphereColour[role];
  const baseY=earthAtmosphereLuminance(rgb);
  near(earthAtmosphereLuminance(disc),baseY*cfg.centreWhiteGain);
  near(earthAtmosphereLuminance(rim),baseY*cfg.rimWhiteGain);
  const excess=c=>(c[2]-c[0])/earthAtmosphereLuminance(c);
  assert.ok(excess(disc)<excess(rim));assert.ok(excess(rim)>0);
  assert.ok(excess(disc)<excess(rgb));
  assert.deepEqual(earthAtmosphereTint(rgb,role,1,EARTH_ATMOSPHERIC_MATERIAL),rgb);
  assert.deepEqual(earthAtmosphereTint(rgb,role,1,EARTH_CALIBRATED_MATERIAL),rgb);
 }
});
test('Stage 4C shader uses distinct colour program and retains Stage 4B radiance, source masks and surface/clouds',async()=>{
 const {root}=fixture(true),a=root.clone(true),b=root.clone(true);
 const ra=await prepareEarthMaterials(a,8,{worldRadius:10,loader,calibration:EARTH_ATMOSPHERIC_MATERIAL});
 const rb=await prepareEarthMaterials(b,8,{worldRadius:10,loader,calibration:EARTH_ATMOSPHERIC_COLOUR_MATERIAL});
 const roles=o=>{const result={};o.traverse(n=>{if(n.isMesh)result[n.material.name]=n.material;});return result;};
 const shaderFor=m=>{const shader={fragmentShader:'#include <alphatest_fragment>\n#include <opaque_fragment>'};m.onBeforeCompile(shader);return shader.fragmentShader;};
 try{
  const old=roles(a),now=roles(b);
  assert.equal(EARTH_ATMOSPHERIC_COLOUR_MATERIAL.atmosphereRadiance,EARTH_ATMOSPHERIC_MATERIAL.atmosphereRadiance);
  for(const role of ['surface','clouds'])assert.equal(now[C[role].name].customProgramCacheKey(),old[C[role].name].customProgramCacheKey());
  for(const role of ['outer','inner']){
   const prior=old[C[role].name],mat=now[C[role].name],cfg=EARTH_ATMOSPHERIC_COLOUR_MATERIAL.atmosphereColour[role];
   assert.notEqual(mat.customProgramCacheKey(),prior.customProgramCacheKey());
   assert.ok(mat.color.equals(prior.color));assert.equal(mat.alphaMap,prior.alphaMap);
   assert.equal(mat.opacity,prior.opacity);assert.equal(mat.alphaTest,prior.alphaTest);
   assert.equal(mat.depthWrite,prior.depthWrite);assert.equal(mat.blendDst,prior.blendDst);
   assert.ok(!shaderFor(prior).includes('earthNeutrality'));
   const shader=shaderFor(mat);
   assert.ok(shader.includes('earthNeutrality = mix('+cfg.centreNeutrality.toFixed(6)+','+cfg.rimNeutrality.toFixed(6)));
   assert.ok(shader.includes('earthWhiteGain = mix('+cfg.centreWhiteGain.toFixed(6)+','+cfg.rimWhiteGain.toFixed(6)));
   assert.match(shader,/outgoingLight = earthAtmosphereTint \* earthScattering/);
  }
 }finally{ra.forEach(x=>x.dispose());rb.forEach(x=>x.dispose());}
 assert.equal(earthTextureCacheSize(),0);
});

test('all native Blender normal-map tiers and split 8K bytes match the source-derived manifest',()=>{
 assert.deepEqual(earthReliefManifest.sourceSize,[10800,5400]);
 assert.equal(earthReliefManifest.sourceSHA256,'87d3e0080f3eb62f6064f5b411a726fc3bd59b7abc8e9eb71560e881cbaafc1d');
 for(const k of [1,2,4,8]){
  const name='normal-'+k+'k.webp',entry=earthReliefManifest.textures[name],bytes=readEarthReliefAsset(name);
  assert.deepEqual(entry.size,[1024*k,512*k]);assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.equal(bytes.length,entry.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
  assert.ok(entry.cappedFraction<.001);
 }
 assert.equal(earthReliefManifest.textures['normal-8k.webp'].parts.length,4);
 assert.throws(()=>verifyEarthReliefBytes(Buffer.alloc(1),earthReliefManifest.textures['normal-8k.webp'],'broken'),/checksum mismatch/);
});
test('Stage 4E changes only relief: source maps, colour, gloss, lighting response and shell/cloud programs remain intact',async()=>{
 const a=fixture(true),b=fixture(true);
 const ra=await prepareEarthMaterials(a.root,8,{worldRadius:10,loader,calibration:EARTH_ATMOSPHERIC_COLOUR_MATERIAL});
 const rb=await prepareEarthMaterials(b.root,8,{worldRadius:1000,loader});
 try{
  const prior=a.meshes.surface.material,next=b.meshes.surface.material;
  assert.ok(prior.bumpMap);near(prior.bumpScale,C.surface.bump);assert.equal(prior.normalMap,null);
  assert.equal(next.bumpMap,null);assert.ok(next.normalMap);near(next.normalScale.x,1);near(next.normalScale.y,1);
  assert.equal(next.map,b.mats.surface.map);assert.equal(next.roughnessMap,b.mats.surface.roughnessMap);
  assert.equal(next.ior,prior.ior);assert.equal(next.specularIntensity,prior.specularIntensity);
  assert.notEqual(next.customProgramCacheKey(),prior.customProgramCacheKey());
  assert.equal(EARTH_RELIEF_MATERIAL.atmosphereColour,EARTH_ATMOSPHERIC_COLOUR_MATERIAL.atmosphereColour);
  for(const role of ['outer','inner','clouds']){
   const old=a.meshes[role].material,now=b.meshes[role].material;
   assert.equal(now.customProgramCacheKey(),old.customProgramCacheKey());
   assert.ok(now.color.equals(old.color));assert.equal(now.opacity,old.opacity);assert.equal(now.alphaTest,old.alphaTest);
  }
 }finally{ra.forEach(x=>x.dispose());rb.forEach(x=>x.dispose());}
 assert.equal(earthTextureCacheSize(),0);
});


test('Stage 4F settings bounded, defaults immutable and old profile preserved',()=>{
 const s=sanitiseEarth4F({normalStrength:50,cloudGain:-1,saturation:'2',directional:1});
 assert.equal(s.normalStrength,3);assert.equal(s.cloudGain,0);assert.equal(s.saturation,EARTH_4F_DEFAULT.saturation);
 assert.equal(Object.keys(s).length,EARTH_4F_FIELDS.length);assert.equal(earth4FRenderProfile(EARTH_4F_BASELINE).directional,false);
 assert.equal(EARTH_RENDER_PROFILE.saturation,1.55);assert.equal(earth4FRenderProfile().directional,true);
});
test('Stage 4F live calibration only changes prepared Earth clones',async()=>{
 const {root,mats,meshes}=fixture(),loader={async loadAsync(){return new THREE.Texture();}};
 const res=await prepareEarthMaterials(root,2,{worldRadius:10,calibration:EARTH_4F_MATERIAL,loader,maxAnisotropy:4});
 try{
  const s=sanitiseEarth4F({normalStrength:2.25,cloudGain:1.5,outerOpacity:.5,discHaze:.3,anisotropy:16});
  assert.equal(applyEarth4FMaterials(root,s,4),4);
  const ground=meshes.surface.material,cloud=meshes.clouds.material,outer=meshes.outer.material;
  near(ground.normalScale.x,2.25);near(cloud.color.r,C.clouds.albedo*1.5);near(outer.opacity,C.outer.opacity*.5);
  assert.notEqual(ground.map,mats.surface.map);assert.equal(ground.map.anisotropy,4);
  const shader={uniforms:{},fragmentShader:'#include <roughnessmap_fragment>'};ground.onBeforeCompile(shader);
  const haze={uniforms:{},fragmentShader:'#include <alphatest_fragment>\n#include <opaque_fragment>'};outer.onBeforeCompile(haze);
  near(haze.uniforms.earthDiscHaze.value,.3);near(shader.uniforms.earthGloss.value,s.glossiness);
  applyEarth4FMaterials(root,EARTH_4F_BASELINE,4);near(shader.uniforms.earthGloss.value,.75);near(haze.uniforms.earthDiscHaze.value,1);
  assert.equal(mats.surface.map.anisotropy,1);
 }finally{res.forEach(x=>x.dispose());}
});

test('Stage 4G keeps tactical light and bounds supersampling and mip controls',()=>{assert.equal(EARTH_4G_DEFAULT.directional,0);const s=sanitiseEarth4G({surfaceMipBias:-50,cloudContrast:100,textureTier:7,renderScale:4});assert.equal(s.surfaceMipBias,-1.5);assert.equal(s.cloudContrast,2);assert.equal(s.textureTier,8);assert.equal(s.renderScale,2);assert.deepEqual(earthRenderDimensions(1000,500,2,8192),[2000,1000]);const [w,h]=earthRenderDimensions(3840,2160,2,8192);assert.ok(w*h<=12000000);});

test('Stage 4H parallel solar direction points inward on each edge, independent of distance',()=>{
 const origin=[17,0,23];for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const centre=[17+x*100,0,23+z*100],d=earthSolarDirection(centre,origin,0,25),far=earthSolarDirection([17+x*1000,0,23+z*1000],origin,0,25);
  near(Math.hypot(...d),1);near(d[1],Math.sin(25*Math.PI/180));assert.ok(-x*d[0]-z*d[2]>.9);d.forEach((v,i)=>near(v,far[i]));
  const reverse=earthSolarDirection(centre,origin,180,25);assert.ok(x*reverse[0]+z*reverse[2]>.9);
 }
 assert.equal(earth4HRenderProfile().solarMode,1);assert.equal(earth4HRenderProfile().directional,true);assert.equal(sanitiseEarth4H({directional:0}).solarMode,0);assert.equal(sanitiseEarth4H({directional:1}).solarMode,2);assert.equal(sanitiseEarth4H({solarElevation:1000,solarMode:1}).solarElevation,80);assert.equal(EARTH_4H_DEFAULT.sunlight,2);
});
