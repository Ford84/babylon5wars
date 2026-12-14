import * as THREE from 'three';
import {createMeteorParticleSwarm} from '../../src/meteor-swarm-object.js';
import {createEarthRenderPass,markEarthRenderLayer,markPlanetRenderLayer,correctEarthAtmosphere,EARTH_STAGE3_RENDER_PROFILE,EARTH_DIRECTION_PROFILE,EARTH_LIGHT_PROFILE,EARTH_RENDER_PROFILE,EARTH_4F_DEFAULT,EARTH_4F_BASELINE,earth4FRenderProfile,EARTH_4G_DEFAULT,earth4GRenderProfile,EARTH_4H_DEFAULT,earth4HRenderProfile} from '../../src/earth-render-profile.js';

import {prepareEarthMaterials,earthMaterialDiagnostics,EARTH_MATERIAL_CAPTURE,EARTH_STAGE3_MATERIAL,EARTH_CALIBRATED_MATERIAL,EARTH_ATMOSPHERIC_MATERIAL,EARTH_ATMOSPHERIC_COLOUR_MATERIAL,EARTH_RELIEF_MATERIAL,earthMaterialRole,EARTH_4F_MATERIAL,applyEarth4FMaterials} from '../../src/earth-sketchfab-materials.js';
import {acquireModelAsset} from '../../src/model-loaders.js';
import {centreModel,createPlanetAnimation} from '../../src/terrain-model-layer.js';

// A synthetic WebGL depth/colour check independent of the actual GLB.
export function checkEarthPass(){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true});
 renderer.setSize(64,64);renderer.setClearColor(0,0);
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,20);camera.position.z=5;camera.lookAt(0,0,0);
 const g=new THREE.PlaneGeometry(1,1),earthMaterial=new THREE.MeshBasicMaterial({color:0x3070d0}),frontMaterial=new THREE.MeshBasicMaterial({color:0xff2200}),backMaterial=new THREE.MeshBasicMaterial({color:0x00ff00});
 const earth=new THREE.Mesh(g,earthMaterial);earth.scale.set(2,2,1);markEarthRenderLayer(earth);scene.add(earth);
 const front=new THREE.Mesh(g,frontMaterial);front.position.set(.5,0,1);scene.add(front);
 const back=new THREE.Mesh(g,backMaterial);back.position.set(-.5,0,-1);scene.add(back);
 const pass=createEarthRenderPass(renderer,scene,camera);
 const pixel=(x,y)=>{const a=new Uint8Array(4),gl=renderer.getContext();gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);return [...a];};
 try{
  pass.render(false);const baseline={front:pixel(40,32),back:pixel(24,32)};
  pass.render(true);const processed={front:pixel(40,32),back:pixel(24,32),outside:pixel(2,2)};
  pass.render(false);const restored={front:pixel(40,32),back:pixel(24,32)};
  return {baseline,processed,restored,error:renderer.getContext().getError(),mask:camera.layers.mask};
 }finally{pass.dispose();g.dispose();earthMaterial.dispose();frontMaterial.dispose();backMaterial.dispose();renderer.dispose();}
}

 // Both profiles must render together, not merely report successful loads.
 // Orbit through the original fixed-key night side and compare Theia's
 // actual readback with and without Earth in the same framebuffer.
export function checkTwoPlanetPass(){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true});
 renderer.setSize(128,96);renderer.setClearColor(0,0);
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-4,4,3,-3,.1,40);
 const geometry=new THREE.SphereGeometry(1,48,32);
 const earth=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0x79945e,roughness:1}));earth.position.x=-1.6;markEarthRenderLayer(earth);scene.add(earth);
 const ice=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0x3c91b9,roughness:1}));ice.position.x=1.6;markPlanetRenderLayer(ice,'theia');scene.add(ice);
 const shell=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({name:'Atmosphere.002',color:0x2266cc,alphaTest:.057}));shell.scale.setScalar(1.03);earth.add(shell);markEarthRenderLayer(shell);
 const sourceShellMaterial=shell.material,owned=correctEarthAtmosphere(earth);
 const pass=createEarthRenderPass(renderer,scene,camera);
 function pixel(object){
  const uv=object.getWorldPosition(new THREE.Vector3()).project(camera),a=new Uint8Array(4);
  renderer.getContext().readPixels(Math.floor((uv.x+1)*64),Math.floor((uv.y+1)*48),1,1,renderer.getContext().RGBA,renderer.getContext().UNSIGNED_BYTE,a);return [...a];
 }
 const samples=[];
 try{
  // Retain the two original opposite views; additionally measure the
  // illuminated and dark hemispheres along the key's YZ projection. Keeping
  // X zero separates the two globes in every view instead of overlapping them.
  const [,sy,sz]=EARTH_RENDER_PROFILE.sunDirection;
  const keyYZ=new THREE.Vector3(0,sy,sz).normalize().multiplyScalar(10);
  const views=[
   ['forward',new THREE.Vector3(0,0,10)],
   ['reverse',new THREE.Vector3(0,0,-10)],
   ['day',keyYZ],
   ['night',keyYZ.clone().negate()]
  ];
  for(const [view,position] of views){
   camera.position.copy(position);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
   pass.render({earth:true,theia:true});const both={earth:pixel(earth),ice:pixel(ice)};
   pass.render({earth:false,theia:true});const iceOnly=pixel(ice),earthAbsent=pixel(earth);
   pass.render({earth:true,theia:false});const earthOnly=pixel(earth);
   samples.push({view,both,iceOnly,earthOnly,earthAbsent});
  }
  return {samples,error:renderer.getContext().getError(),mask:camera.layers.mask};
 }finally{pass.dispose();for(const m of owned)m.dispose();geometry.dispose();earth.material.dispose();ice.material.dispose();sourceShellMaterial.dispose();renderer.dispose();}
}

// Render the actual 2K model at a fixed phase, framing and resolution, changing
// only one calibration group at a time. The full split 8K path is tested separately.
export async function compareEarthCalibration(){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 const size=512;renderer.setSize(size,size);renderer.setClearColor(0,0);
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-12,12,12,-12,.1,100);
 const lease=acquireModelAsset({url:'/models/terrain/high/earth_2k.glb',format:'glb'});
 const materialLight={...EARTH_STAGE3_MATERIAL,glossiness:EARTH_CALIBRATED_MATERIAL.glossiness,ior:EARTH_CALIBRATED_MATERIAL.ior};
 const variants=[
  ['stage3',EARTH_STAGE3_RENDER_PROFILE,EARTH_STAGE3_MATERIAL],
  ['direction',EARTH_DIRECTION_PROFILE,EARTH_STAGE3_MATERIAL],
  ['light-specular',EARTH_LIGHT_PROFILE,materialLight],
  ['clouds',EARTH_LIGHT_PROFILE,EARTH_CALIBRATED_MATERIAL],
  ['final',EARTH_RENDER_PROFILE,EARTH_CALIBRATED_MATERIAL],
  // Keep the Stage 4C lighting, colour and surface maps fixed during
  // this strength sweep; compare the baked source-derived relief last.
  ...[0,.1,.25,.5,.75,1].map(gain=>['relief-bump-'+Math.round(100*gain),EARTH_RENDER_PROFILE,{...EARTH_ATMOSPHERIC_COLOUR_MATERIAL,bumpGain:gain}]),
  ['relief-native-normal',EARTH_RENDER_PROFILE,EARTH_RELIEF_MATERIAL],
  ['stage4f-post-only',earth4FRenderProfile(EARTH_4F_DEFAULT),EARTH_RELIEF_MATERIAL],
  ['stage4f-combined',earth4FRenderProfile(EARTH_4F_DEFAULT),EARTH_4F_MATERIAL],
  ['stage4g-sampling',earth4GRenderProfile(EARTH_4G_DEFAULT),EARTH_4F_MATERIAL]
 ];
 const samples=[],gl=renderer.getContext();
 function sample(view){
  const pixels=new Uint8Array(size*size*4);gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  const values=[];let clipped=0,detail=0,n=0;
  for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
   if(Math.hypot(x-size/2,y-size/2)>size*9.6/24)continue;
   const i=4*(y*size+x),l=(j)=>.2126*pixels[j]+.7152*pixels[j+1]+.0722*pixels[j+2],v=l(i);
   values.push(v);if(Math.max(pixels[i],pixels[i+1],pixels[i+2])>=254)clipped++;
   detail+=Math.abs(v-l(i+4));n++;
  }
  values.sort((a,b)=>a-b);
  return {view,mean:values.reduce((s,v)=>s+v,0)/values.length,p10:values[Math.floor(values.length*.1)],p90:values[Math.floor(values.length*.9)],clippedFraction:clipped/n,horizontalDetail:detail/n,image:renderer.domElement.toDataURL('image/png')};
 }
 try{
  const source=await lease.ready;
  for(const [name,profile,calibration] of variants){
   const {outer,content}=centreModel(source,20,[],true);
   const spin=createPlanetAnimation(source,content,3600),resources=[];
   let pass;
   try{
    spin.seek(3600*EARTH_MATERIAL_CAPTURE.referenceTime/EARTH_MATERIAL_CAPTURE.sourceDuration);
    resources.push(...await prepareEarthMaterials(outer,2,{worldRadius:10,calibration,maxAnisotropy:renderer.capabilities.getMaxAnisotropy()}));
    if(calibration.live4F)applyEarth4FMaterials(outer,name==='stage4g-sampling'?EARTH_4G_DEFAULT:EARTH_4F_DEFAULT,renderer.capabilities.getMaxAnisotropy());
    markEarthRenderLayer(outer);scene.add(outer);pass=createEarthRenderPass(renderer,scene,camera,{earthProfile:profile});
    // Inverse root-transformed Sketchfab camera direction; matched phase,
    // not a pixel-exact recreation of the cropped user screenshot.
    camera.position.set(-.00099,-.000065,1).normalize().multiplyScalar(40);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
    pass.render(true);const reference=sample('reference-direction');
    camera.position.set(-Math.sqrt(3)/2,2,.5).normalize().multiplyScalar(40);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
    pass.render(true);const tactical=sample('default-tactical');
    samples.push({name,reference,tactical,texture:earthMaterialDiagnostics(outer),glError:gl.getError()});
    if(name==='stage4f-combined'){
     applyEarth4FMaterials(outer,EARTH_4F_BASELINE,renderer.capabilities.getMaxAnisotropy());
     pass.setEarthProfile(earth4FRenderProfile(EARTH_4F_BASELINE));pass.render(true);
     const tactical=sample('default-tactical');
     camera.position.set(-.00099,-.000065,1).normalize().multiplyScalar(40);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
     pass.render(true);const reference=sample('reference-direction');
     samples.push({name:'stage4f-live-stage4e',reference,tactical,texture:earthMaterialDiagnostics(outer),glError:gl.getError()});
    }
   }finally{pass?.dispose();scene.remove(outer);spin?.dispose();resources.forEach(x=>x.dispose());}
  }
  return samples;
 }finally{lease.release();renderer.dispose();}
}

// Isolate each component on the real split 8K model, at one fixed rotation
// phase and identical framing. Use one renderer and one assembled clone per
// preset, sharing decoded model resources; release before returning.
export async function compareEarthAtmosphere8k(){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 const size=768;renderer.setSize(size,size);renderer.setClearColor(0,0);
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-12,12,12,-12,.1,100);
 const leases=[],samples=[];
 const raw={...EARTH_RENDER_PROFILE,exposure:1,brightness:0,saturation:1,bloom:0,sharpen:0,filmic:false,filmicLumaMix:0};
 // Raw means no filmic, bloom, saturation, sharpen or exposure adjustment;
 // normal linear-to-display conversion and framebuffer clamp still apply.
 const cases=[
  ['surface',['surface'],raw],
  ['surface-clouds',['surface','clouds'],raw],
  ['surface-inner',['surface','inner'],raw],
  ['surface-outer',['surface','outer'],raw],
  ['all-no-post',['surface','clouds','inner','outer'],raw],
  ['all-final',['surface','clouds','inner','outer'],EARTH_RENDER_PROFILE]
 ];
 const gl=renderer.getContext();
 function capture(name,variant,view){
  const pixels=new Uint8Array(size*size*4);gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  const linear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
  const regionStats=()=>({sum:0,n:0,clip:0,r:0,g:0,b:0});
  const regions={disc:regionStats(),limb:regionStats(),outside:regionStats()};
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const radius=Math.hypot(x+.5-size/2,y+.5-size/2)/(size*10/24);
   const region=radius<.85?regions.disc:radius<1.12?regions.limb:radius>1.17?regions.outside:null;if(!region)continue;
   const i=(y*size+x)*4;
   const r=linear(pixels[i]),g=linear(pixels[i+1]),b=linear(pixels[i+2]);
   region.r+=r;region.g+=g;region.b+=b;region.sum+=.2126*r+.7152*g+.0722*b;region.n++;
   if(Math.max(pixels[i],pixels[i+1],pixels[i+2])>=254)region.clip++;
  }
  return {name,variant,view,regions:Object.fromEntries(Object.entries(regions).map(([k,v])=>[k,{mean:v.sum/v.n,clippedFraction:v.clip/v.n,rgb:[v.r/v.n,v.g/v.n,v.b/v.n]}])),error:gl.getError(),image:renderer.domElement.toDataURL('image/png')};
 }
 try{
  for(const url of ['/models/terrain/high/earth_surface_8k.glb','/models/terrain/high/earth_atmosphere_8k.glb'])leases.push(acquireModelAsset({url,format:'glb'}));
  const [surface,atmosphere]=await Promise.all(leases.map(x=>x.ready));
  let diagnostic;
  for(const [variant,calibration] of [['stage4',EARTH_CALIBRATED_MATERIAL],['stage4b',EARTH_ATMOSPHERIC_MATERIAL],['stage4c',EARTH_ATMOSPHERIC_COLOUR_MATERIAL],['stage4e',EARTH_RELIEF_MATERIAL]]){
   const {outer,content,layerContents}=centreModel(surface,20,[atmosphere],true);
   const spins=[createPlanetAnimation(surface,content,3600),createPlanetAnimation(atmosphere,layerContents[0],3600)],resources=[];
   try{
    for(const spin of spins)spin.seek(3600*EARTH_MATERIAL_CAPTURE.referenceTime/EARTH_MATERIAL_CAPTURE.sourceDuration);
    resources.push(...await prepareEarthMaterials(outer,8,{worldRadius:10,calibration,maxAnisotropy:renderer.capabilities.getMaxAnisotropy()}));
    diagnostic=earthMaterialDiagnostics(outer);markEarthRenderLayer(outer);scene.add(outer);
    const meshes=[];outer.traverse(n=>{if(n.isMesh){const mats=Array.isArray(n.material)?n.material:[n.material];meshes.push({mesh:n,roles:mats.map(earthMaterialRole),visible:n.visible});}});
    for(const [name,roles,profile] of cases){
     for(const item of meshes)item.mesh.visible=item.visible&&item.roles.some(role=>roles.includes(role));
     const pass=createEarthRenderPass(renderer,scene,camera,{earthProfile:profile});
     try{
      for(const [view,position] of [['reference',[-.00099,-.000065,1]],['tactical',[-Math.sqrt(3)/2,2,.5]]]){
       camera.position.set(...position).normalize().multiplyScalar(40);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);pass.render(true);samples.push(capture(name,variant,view));
      }
     }finally{pass.dispose();}
    }
   }finally{scene.remove(outer);for(const spin of spins)spin?.dispose();for(const resource of resources)resource.dispose();}
  }
  return {diagnostic,samples};
 }finally{for(const lease of leases)lease.release();renderer.dispose();renderer.forceContextLoss();}
}

// Read back actual pixels: a translucent board closer to the camera must
// not wash out ordinary objects or isolated celestial surfaces behind it.
export function checkBoardUnderlay(){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true});
 renderer.setSize(64,64);renderer.setClearColor(0,0);
 const scene=new THREE.Scene(),board=new THREE.Scene(),camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,20);
 camera.position.z=5;camera.lookAt(0,0,0);
 const geometry=new THREE.PlaneGeometry(1,1),materials=[];
 const mesh=(colour,x,z,scale=1,extra={})=>{const material=new THREE.MeshBasicMaterial({color:colour,...extra});materials.push(material);const object=new THREE.Mesh(geometry,material);object.position.set(x,0,z);object.scale.set(scale,scale,1);return object;};
 const fill=mesh(0xf59756,0,2,3.5,{transparent:true,opacity:.4,depthWrite:false});board.add(fill);
 const rock=mesh(0x74818f,-.75,0),earth=mesh(0x2864bf,.75,0),occluded=mesh(0xff0000,.75,-1);
 markEarthRenderLayer(earth);scene.add(rock,earth,occluded);
 const swarm=createMeteorParticleSwarm({tracks:[{scene:0,start:[0,0,0],end:[0,0,0],radius:.73,phase:.5,cycles:1,rotation:[0,0,0],spin:[1,1,1]}]});scene.add(swarm.root);
 const plain=createEarthRenderPass(renderer,scene,camera),pass=createEarthRenderPass(renderer,scene,camera,{underlayScene:board});
 const pixel=(x,y)=>{const a=new Uint8Array(4),gl=renderer.getContext();gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);return [...a];};
 const sample=()=>({rock:pixel(20,32),earth:pixel(44,32),board:pixel(32,15),particle:pixel(32,32),outside:pixel(0,0)});
 try{
  plain.render(false);const baseline=sample();pass.render(false);const ordinary=sample();
  plain.render(true);const celestialBaseline=sample();pass.render(true);const celestial=sample();
  return {baseline,ordinary,celestialBaseline,celestial,error:renderer.getContext().getError(),mask:camera.layers.mask};
 }finally{swarm.dispose();plain.dispose();pass.dispose();geometry.dispose();materials.forEach(m=>m.dispose());renderer.dispose();}
}

// Verify the actual isolated point-light path with simultaneous Earths on
// opposite edges. Every inward-facing surface must be lit, independently
// of world direction. The reverse view must still show a dark hemisphere.
export function checkBattlefieldEarthLight(){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true});
 renderer.setSize(128,128);renderer.setClearColor(0,0);
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,100);
 // Non-origin board centre ensures the light isn't accidentally world zero.
 const origin=new THREE.Vector3(17,0,23),geo=new THREE.SphereGeometry(1,48,32);
 const material=new THREE.MeshStandardMaterial({color:0xaaaaaa,roughness:1,metalness:0});
 const edges=[['top',0,-8],['bottom',0,8],['left',-8,0],['right',8,0]];
 const bodies=edges.map(([edge,x,z])=>{
  const mesh=new THREE.Mesh(geo,material);mesh.position.copy(origin).add(new THREE.Vector3(x,0,z));markEarthRenderLayer(mesh);scene.add(mesh);return {edge,mesh};
 });
 const pass=createEarthRenderPass(renderer,scene,camera,{earthLightOrigin:origin.toArray(),earthProfile:{...EARTH_RENDER_PROFILE,directional:false}});
 const gl=renderer.getContext(),samples=[],solarSamples=[];
 const read=()=>{const v=new Uint8Array(4);gl.readPixels(64,64,1,1,gl.RGBA,gl.UNSIGNED_BYTE,v);return [...v];};
 try{
  for(const {edge,mesh} of bodies){
   const inward=origin.clone().sub(mesh.position).normalize();
   // Look from elevated day/night directions, keeping other spheres
   // out of the line of sight and the viewed sphere centred.
   for(const [view,sign] of [['day',1],['night',-1]]){
    camera.position.copy(mesh.position).addScaledVector(inward,3*sign).add(new THREE.Vector3(0,3,0));
    camera.lookAt(mesh.position);camera.updateMatrixWorld(true);
    pass.render(true);samples.push({edge,view,pixel:read()});
    pass.setEarthProfile(earth4HRenderProfile({...EARTH_4H_DEFAULT,renderScale:1}));
    pass.render({earth:true,earthRoots:bodies.map(b=>b.mesh)});solarSamples.push({edge,view,pixel:read(),directions:pass.earthSolarDiagnostics(),visibility:bodies.map(b=>b.mesh.visible)});
    pass.setEarthProfile({...EARTH_RENDER_PROFILE,directional:false,solarMode:0,renderScale:1,microcontrast:0});
   }
  }
  return {samples,solarSamples,error:gl.getError(),mask:camera.layers.mask};
 }finally{pass.dispose();geo.dispose();material.dispose();renderer.dispose();}
}
