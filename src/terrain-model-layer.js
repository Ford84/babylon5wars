import {tirrithInstallationVisuals} from '../shared/tirrith-system.mjs';
import {meteorSwarmPlan} from '../shared/terrain-meteor-swarm.mjs';
import {createMeteorParticleSwarm,createMeteorSwarmObject,LEGACY_METEOR_LIBRARY,METEOR_DETAIL_LIMIT,meteorDetailAllocations} from './meteor-swarm-object.js';
import * as THREE from 'three';
import {visualSample,visualBatches,visualBounds,terrainEffectAnimationActive} from './tactical-graphics.mjs';
import {debrisModelPlan,DEBRIS_LIBRARY} from '../shared/terrain-debris.mjs';
import {dustModelPlan,darkMatterModelPlan} from '../shared/terrain-dust.mjs';
import {createDustCloudObject,createDarkMatterCloudObject} from './dust-cloud-object.js';
import {fitPlanetAtmosphere,atmosphereFallback} from './planet-atmosphere-placement.js';
import {gravityFlowPlan} from '../shared/terrain-gravity-flow.mjs';
import {createGravityFlowObject} from './gravity-flow-object.js';
import {createBlackHoleFallback,prepareBlackHoleMaterials,applyBlackHoleCalibration,BLACK_HOLE_PERIOD} from './black-hole-object.js';
import {energyCloudPlan} from '../shared/terrain-energy-clouds.mjs';
import {createNebulaObject,createElectromagneticStormObject} from './energy-cloud-objects.js';
import {rapidsModelPlan} from '../shared/terrain-hyperspace-rapids.mjs';
import {createHyperspaceRapidsObject} from './hyperspace-rapids-object.js';
import {waveformModelPlan} from '../shared/terrain-hyperspace-waveforms.mjs';
import {createHyperspaceWaveformObject} from './hyperspace-waveform-object.js';
import {whirlpoolModelPlan} from '../shared/terrain-hyperspace-whirlpool.mjs';
import {createHyperspaceWhirlpoolObject} from './hyperspace-whirlpool-object.js';
import {acquireModelAsset} from './model-loaders.js';
import {markPlanetRenderLayer} from './earth-render-profile.js';
import {prepareEarthMaterials,describeEarthAtmosphere,EARTH_MATERIAL_CAPTURE,earthMaterialDiagnostics,EARTH_4F_MATERIAL,applyEarth4FMaterials} from './earth-sketchfab-materials.js';
import {tirrithBackgroundDisplay,terrainModelPlan,ASTEROID_MODELS,ASTEROID_ROCK_LIBRARY,planetModelChoices,normalisePlanetQuality,BLACK_HOLE_MODEL} from '../shared/terrain-models.mjs';
// Keep terrain outside the ship picking / combat token registry. The same
// authoritative hex overlay remains available even when a GLB cannot load.
const FIELD_ROCK=ASTEROID_MODELS['asteroid-10'];
// Visual cycle lengths in seconds, independent of game turns or terrain rules.
// One uniform mixer rate retains the relative motion of the surface and clouds.
export const PLANET_ROTATION_PERIOD_SECONDS=Object.freeze({
 'planet-continental':3600,
 'planet-gas-giant':3600,
 'planet-frozen':3600,
 'planet-lava':3600,
 'planet-barren':3600,
 'planet-smac':3600,
 'planet-moon':3600
});
export function centreModel(source,diameter,layers=[],surfaceOnly=false){
 const content=source.clone(true),pivot=new THREE.Group();pivot.add(content);pivot.updateMatrixWorld(true);
 // Precise bounds transform actual vertices, not the eight corners of
 // a rotated local AABB (which overestimates a sphere's diameter).
 const b=new THREE.Box3().setFromObject(surfaceOnly?(content.getObjectByName(typeof surfaceOnly==='string'?surfaceOnly:'Object_4')??content):pivot,true),c=b.getCenter(new THREE.Vector3()),size=b.getSize(new THREE.Vector3()),extent=Math.max(size.x,size.y,size.z);
 if(!Number.isFinite(extent)||extent<=0)throw Error('Invalid terrain model bounds');
 // Derive the common pivot and scale from the solid surface only.
 // Atmospheric shells must retain their original offsets and relative radii.
 const layerContents=layers.map(layer=>layer.clone(true));for(const layer of layerContents)pivot.add(layer);
 pivot.position.copy(c.negate());const outer=new THREE.Group();outer.add(pivot);outer.scale.setScalar(diameter/extent);return {outer,content,layerContents};
}
// Luna is a single solid globe. Fit its actual mesh sphere after the animated
// pose is applied, rather than trusting an import-time AABB or source scale.
// Keep the board anchor and size on the independent presentation wrapper.
// Visual calibration: the reported Luna silhouette is about 80% of the
// intended size. Do not modify the authoritative terrain footprint.
const LUNA_VISUAL_SCALE=1.25;
const planetVisualRadius=p=>p.model.id==='planet-moon'?p.radius*LUNA_VISUAL_SCALE:p.radius;
function lunaFootprintFit(outer,content,p){
 const meshes=[];content.traverse(o=>{if(o.isMesh)meshes.push(o);});
 if(meshes.length!==1)throw Error('Luna must contain one solid globe');
 const mesh=meshes[0],pivot=content.parent;
 if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
 const sphere=new THREE.Sphere(),centre=new THREE.Vector3();
 const measure=()=>sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrixWorld);
 function fit(){
  outer.scale.setScalar(1);pivot.position.set(0,0,0);outer.updateWorldMatrix(true,true);
  measure();
  if(!Number.isFinite(sphere.radius)||sphere.radius<=0)throw Error('Invalid Luna surface radius');
  pivot.position.copy(outer.worldToLocal(centre.copy(sphere.center))).negate();
  outer.scale.setScalar(planetVisualRadius(p)/sphere.radius);outer.updateWorldMatrix(true,true);
 }
 fit();
 return {fit,bounds(){outer.updateWorldMatrix(true,true);measure();return {id:p.id,footprintDiameter:2*p.radius,targetDiameter:2*planetVisualRadius(p),actualDiameter:2*sphere.radius,centre:sphere.center.toArray(),targetCentre:[p.x,0,p.z]};}};
}
function random(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
// Small groups retain one draw batch per source mesh. Larger groups use fixed
// world-space chunks so Three.js can cull each instance buffer independently.
// Chunk membership never enters rules or the per-cell random seed.
export const ASTEROID_CHUNK_SIZE=192;
function asteroidChunks(items){
 return items.length<=32?[items]:visualBatches({items},['items'],ASTEROID_CHUNK_SIZE).map(g=>g.items);
}
function finishAsteroidBatch(mesh){
 mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();return mesh;
}
function disposeAsteroidBatches(group){group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});}
function asteroidProxy(cells,scale=1){
 const density=asteroidFieldDensity(cells.length,scale),geometry=new THREE.IcosahedronGeometry(1,0),material=new THREE.MeshStandardMaterial({color:0x899099,roughness:.88,metalness:.18}),group=new THREE.Group(),dummy=new THREE.Object3D();
 for(const chunk of asteroidChunks(cells)){
  const mesh=new THREE.InstancedMesh(geometry,material,chunk.length*density);let index=0;
  for(const cell of chunk){const rng=random((cell.q+10000)*65537+cell.r+10000);for(let i=0;i<density;i++){
   const angle=rng()*Math.PI*2,r=Math.sqrt(rng())*10.3,k=.12+rng()*.48;dummy.position.set(cell.x+r*Math.cos(angle),(rng()-.5)*5,cell.z+r*Math.sin(angle));dummy.rotation.set(rng()*6.28,rng()*6.28,rng()*6.28);dummy.scale.set(k*(.7+rng()*.5),k,k*(.7+rng()*.7));dummy.updateMatrix();mesh.setMatrixAt(index++,dummy.matrix);
  }}group.add(finishAsteroidBatch(mesh));
 }
 return {group,resources:[...group.children,geometry,material]};
}
// Bound the total detail budget across the complete field, never per chunk.
export function asteroidFieldDensity(hexCount,scale=1){
 if(!Number.isInteger(hexCount)||hexCount<0)throw RangeError('Invalid asteroid field hex count');
 if(!hexCount)return 0;
 const density=hexCount<=5?48:hexCount<=20?32:hexCount<=50?20:hexCount<=100?12:Math.max(1,Math.floor(1200/hexCount));
 return Math.max(1,Math.round(density*scale));
}
export function asteroidFieldInstances(library,cells,scale=1){
 const source=library.children[FIELD_ROCK.scene];if(!source)throw Error('Missing field asteroid library scene');
 library.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(source),centre=box.getCenter(new THREE.Vector3());
 if(box.isEmpty()||!Number.isFinite(centre.lengthSq()))throw Error('Invalid field asteroid bounds');
 const parts=[];source.traverse(m=>{if(m.isMesh&&!m.isSkinnedMesh)parts.push(m);});
 if(!parts.length)throw Error('No field asteroid meshes');
 const density=asteroidFieldDensity(cells.length,scale),count=cells.length*density;
 const result=new THREE.Group(),dummy=new THREE.Object3D(),matrix=new THREE.Matrix4();
 const centreOffset=new THREE.Matrix4().makeTranslation(-centre.x,-centre.y,-centre.z);
 const transforms=parts.map(part=>({part,transform:centreOffset.clone().multiply(part.matrixWorld)}));
 try{
  for(const chunk of asteroidChunks(cells)){
   if(!chunk.length)continue;
   const batches=transforms.map(({part,transform})=>{const mesh=new THREE.InstancedMesh(part.geometry,part.material,chunk.length*density);result.add(mesh);return {mesh,transform};});
   let index=0;
   for(const cell of chunk){const rng=random((cell.q+10000)*65537+cell.r+10000);for(let i=0;i<density;i++){
    const angle=rng()*Math.PI*2,r=Math.sqrt(rng())*9,k=.28+rng()*.82;
    dummy.position.set(cell.x+r*Math.cos(angle),(rng()-.5)*5,cell.z+r*Math.sin(angle));
    dummy.rotation.set(rng()*Math.PI*2,rng()*Math.PI*2,rng()*Math.PI*2);
    dummy.scale.set(k*(.8+rng()*.4),k,k*(.8+rng()*.4));dummy.updateMatrix();
    for(const {mesh,transform} of batches)mesh.setMatrixAt(index,matrix.multiplyMatrices(dummy.matrix,transform));
    index++;
   }}
   for(const {mesh} of batches)finishAsteroidBatch(mesh);
  }
 }catch(error){disposeAsteroidBatches(result);throw error;}
 return {group:result,count,density,batches:result.children.length};
}
function individualAsteroidTransform(p){
 const pivot=new THREE.Object3D();pivot.position.set(p.x,0,p.z);pivot.rotation.y=p.rotation;pivot.scale.setScalar(p.radius);pivot.updateMatrix();return pivot.matrix;
}
function individualAsteroidProxy(rocks){
 const geometry=new THREE.IcosahedronGeometry(1,1),material=new THREE.MeshStandardMaterial({color:0x899099,roughness:.88}),group=new THREE.Group();
 for(const chunk of asteroidChunks(rocks)){
  const mesh=new THREE.InstancedMesh(geometry,material,chunk.length);
  chunk.forEach((p,i)=>mesh.setMatrixAt(i,individualAsteroidTransform(p)));group.add(finishAsteroidBatch(mesh));
 }
 return {group,resources:[...group.children,geometry,material]};
}
// Preserve the original clone-under-placement transform, including scene
// root and nested local transforms, but not the library container transform.
// Each distinct source mesh/material is shared by every matching asteroid.
export function individualAsteroidInstances(library,rocks){
 library.updateMatrixWorld(true);
 const inverseLibrary=library.matrixWorld.clone().invert(),variants=new Map(),result=new THREE.Group(),matrix=new THREE.Matrix4();
 for(const p of rocks){
  if(variants.has(p.model.scene))continue;
  const source=library.children[p.model.scene];if(!source)throw Error('Missing asteroid library scene '+p.model.scene);
  const parts=[];source.traverse(m=>{if(m.isSkinnedMesh)throw Error('Unsupported skinned asteroid');if(m.isMesh)parts.push({mesh:m,transform:inverseLibrary.clone().multiply(m.matrixWorld)});});
  if(!parts.length)throw Error('Empty asteroid library scene '+p.model.scene);
  variants.set(p.model.scene,parts);
 }
 try{
  for(const chunk of asteroidChunks(rocks)){
   const grouped=new Map();
   for(const p of chunk){if(!grouped.has(p.model.scene))grouped.set(p.model.scene,[]);grouped.get(p.model.scene).push(p);}
   for(const [index,items] of grouped){
    const placements=items.map(individualAsteroidTransform);
    for(const part of variants.get(index)){
     const mesh=new THREE.InstancedMesh(part.mesh.geometry,part.mesh.material,items.length);result.add(mesh);
     placements.forEach((placement,i)=>mesh.setMatrixAt(i,matrix.multiplyMatrices(placement,part.transform)));finishAsteroidBatch(mesh);
    }
   }
  }
 }catch(error){disposeAsteroidBatches(result);throw error;}
 return {group:result,count:rocks.length,batches:result.children.length};
}
// Instanced wreckage, sharing the asset's cached geometry and materials.
function debrisTransform(p){
 const o=new THREE.Object3D();o.position.set(p.x,p.y,p.z);o.rotation.set(...p.rotation);o.scale.setScalar(p.radius);o.updateMatrix();return o.matrix;
}
function debrisProxy(pieces){
 const geometry=new THREE.BoxGeometry(1.5,.32,.9),material=new THREE.MeshStandardMaterial({color:0x8b7770,metalness:.45,roughness:.8});
 const mesh=new THREE.InstancedMesh(geometry,material,pieces.length);
 pieces.forEach((p,i)=>mesh.setMatrixAt(i,debrisTransform(p)));mesh.computeBoundingSphere();return mesh;
}
export function debrisInstances(source,pieces){
 source.updateMatrixWorld(true);
 const byScene=new Map();
 for(const p of pieces){if(!byScene.has(p.scene))byScene.set(p.scene,[]);byScene.get(p.scene).push(p);}
 const result=new THREE.Group();
 try{
  for(const [index,items] of byScene){
   const model=source.children[index];if(!model)throw Error('Missing debris library scene '+index);
   let found=false;
   model.traverse(m=>{
    if(!m.isMesh||m.isSkinnedMesh)return;found=true;
    const mesh=new THREE.InstancedMesh(m.geometry,m.material,items.length);
    items.forEach((p,i)=>mesh.setMatrixAt(i,debrisTransform(p).multiply(m.matrixWorld)));
    mesh.computeBoundingSphere();result.add(mesh);
   });
   if(!found)throw Error('Empty debris library scene '+index);
  }
 }catch(error){result.traverse(o=>{if(o.isInstancedMesh)o.dispose();});throw error;}
 return result;
}
// Each cloned planet has independent animation bindings and a single mixer.
// Keep the source root transform untouched: animated root translations must not
// overwrite the separate centring/scale wrapper or the board placement.
export function createPlanetAnimation(source,content,periodSeconds){
 const clips=(source.animations??[]).filter(c=>c.duration>0&&c.tracks.length>0);
 if(!clips.length)return null;
 if(!Number.isFinite(periodSeconds)||periodSeconds<=0)throw Error('Invalid planet animation period');
 const sourceDurationSeconds=Math.max(...clips.map(c=>c.duration));
 // GLTF uses node names when present, but UUIDs for unnamed targets. A
 // cloned scene has fresh UUIDs; remap only UUID bindings, never mutate the
 // cached clips or shared asset.
 const originals=[],clones=[];source.traverse(n=>originals.push(n));content.traverse(n=>clones.push(n));
 const uuidMap=new Map(originals.map((node,i)=>[node.uuid,clones[i]?.uuid]));
 const mixer=new THREE.AnimationMixer(content);
 // Scale the whole source cycle, not individual tracks. Use the actual GLTF
 // duration rather than assuming every future asset is exactly five seconds.
 mixer.timeScale=sourceDurationSeconds/periodSeconds;
 for(const clip of clips){
  const bound=clip.clone();
  for(const track of bound.tracks){
   const dot=track.name.indexOf('.');
   const target=track.name.slice(0,dot),uuid=uuidMap.get(target);
   if(uuid)track.name=uuid+track.name.slice(dot);
  }
  mixer.clipAction(bound).setLoop(THREE.LoopRepeat,Infinity).play();
 }
 mixer.update(0);
 return {sourceDurationSeconds,periodSeconds,timeScale:mixer.timeScale,update:dt=>mixer.update(dt),seek:seconds=>mixer.setTime(seconds%periodSeconds),dispose(){mixer.stopAllAction();mixer.uncacheRoot(content);}};
}
export function createTerrainModelLayer({scene,map,render,host,acquire=acquireModelAsset,earthTextureLoader,earth4FSettings=null,blackHoleSettings=()=>undefined,maxTextureSize=Infinity,maxAnisotropy=1,requestFrame=cb=>requestAnimationFrame(cb),cancelFrame=id=>cancelAnimationFrame(id),visible=()=>typeof document==='undefined'||!document.hidden,graphics=null,clock=()=>performance.now(),legacyMeteorVariants=false,visibilityTarget=typeof document==='undefined'?null:document}){
 const root=new THREE.Group();scene.add(root);
 let signature='',revision=0,disposed=false,far=0,leases=new Set(),owned=[],animations=[],frame=null,lastTime=null,gravityObject=null,gravityVisible=true,whirlpoolObject=null,whirlpoolBoundariesVisible=true;
 const boundsByAnimation=new WeakMap(),activeAnimations=new Set();let view=null,refreshCelestialLOD=()=>{};
 // Absolute monotonic tab time is independent of frame rate, terrain rebuilds,
 // hidden tabs and renderer/graphics remounts. Never clamp a celestial delta.
 function syncCelestial(){
  const seconds=clock()/1000,phases=[];
  for(const a of animations){const data=boundsByAnimation.get(a);if(!data?.celestial)continue;const phase=(seconds%a.periodSeconds)/a.periodSeconds;a.seek(phase*a.periodSeconds);phases.push({...data.celestial,periodSeconds:a.periodSeconds,phase});}
  host.dataset.terrainCelestialPhases=JSON.stringify(phases);
  host.dataset.terrainCelestialSampleSeconds=String(seconds);
 }
 // Demand-driven terrain animation: no RAF loop when the board has no animated
 // planet or dust cloud; cap render frequency, not celestial elapsed time.
 function schedule(){if(!disposed&&visible()&&activeAnimations.size&&frame===null)frame=requestFrame(tick);}
 function refreshActivity(){
  activeAnimations.clear();
  const frustum=view?new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(view.camera.projectionMatrix,view.camera.matrixWorldInverse)):null;
  const hexPixels=view?24*view.height/Math.max(.01,view.camera.top-view.camera.bottom):0;
  for(const a of animations){const data=boundsByAnimation.get(a);let inView=true;if(frustum&&data?.box)inView=frustum.intersectsBox(data.box);if(data?.root&&data.cull)data.root.visible=inView;
   const enabled=terrainEffectAnimationActive({celestial:!!data?.celestial,graphics,hasView:!!view,visible:inView&&(!data?.visible||data.visible()),hexPixels,wasActive:data?.active});
   if(data)data.active=enabled;if(enabled)activeAnimations.add(a);
  }
  host.dataset.terrainActiveAnimations=String(activeAnimations.size);host.dataset.terrainAnimationObjects=String(animations.length);host.dataset.terrainHexPixels=String(hexPixels);
  if(!activeAnimations.size){if(frame!==null)cancelFrame(frame);frame=null;lastTime=null;}else schedule();
 }
 function addAnimation(a,bounds=null,object=null,cull=false,visible=null,celestial=null){
  const box=bounds?new THREE.Box3(new THREE.Vector3(...bounds.min),new THREE.Vector3(...bounds.max)):null;
  boundsByAnimation.set(a,{box,root:object,cull,visible,active:false,celestial});animations.push(a);if(celestial)syncCelestial();refreshActivity();
 }
 function sphereBounds(p){const r=Math.max(p.model.id===BLACK_HOLE_MODEL.id?p.radius*4.34:p.model.id==='planet-continental'?p.radius*EARTH_MATERIAL_CAPTURE.outerRadiusRatio:planetVisualRadius(p),p.atmosphereRadius??0);return {min:[p.x-r,-r,p.z-r],max:[p.x+r,r,p.z+r]};}
 function addEffect(plan,keys,create){
  const groups=graphics?visualBatches(plan,keys):[plan];
  for(const group of groups){const bounds=visualBounds(keys.flatMap(k=>group[k]??[])),obj=create(group);root.add(obj.root);addAnimation(obj,bounds,obj.root,true);}
 }
 const backgroundScales=new WeakMap();
 function placeBackground(node,p){
  if(!p.backgroundAnchor||!view)return;
  const display=tirrithBackgroundDisplay(p,view.camera.position);
  if(!backgroundScales.has(node))backgroundScales.set(node,node.scale.clone());
  node.position.set(display.x,0,display.z);
  node.scale.copy(backgroundScales.get(node)).multiplyScalar(display.radius/p.radius);
 }
 function setView(camera,width,height,pixelRatio=1){view={camera,width,height,pixelRatio};
  for(const record of planetRecords.values()){
   placeBackground(record.proxy,record.p);
   if(record.current)placeBackground(record.current.outer,record.p);
  }
  syncCelestial();if(graphics){refreshActivity();refreshCelestialLOD();}}
 function tick(time){
  frame=null;if(disposed||!activeAnimations.size)return;
  if(!visible()){lastTime=null;return;}
  if(lastTime===null){lastTime=time;syncCelestial();if(animations.some(a=>boundsByAnimation.get(a)?.celestial))render();}
  else if(time-lastTime>=1000/(graphics?.fps??30)-1){
   const delta=Math.min((time-lastTime)/1000,.1);lastTime=time;
   syncCelestial();
   for(const animation of activeAnimations)if(!boundsByAnimation.get(animation)?.celestial)animation.update(delta);
   host.dataset.terrainAnimationFrames=String(Number(host.dataset.terrainAnimationFrames||0)+1);render();
  }
  schedule();
 }
 function onVisibilityChange(){if(!visible()){if(frame!==null)cancelFrame(frame);frame=null;lastTime=null;}else{syncCelestial();refreshActivity();}}
 visibilityTarget?.addEventListener('visibilitychange',onVisibilityChange);
 function stopAnimations(){
  if(frame!==null)cancelFrame(frame);frame=null;lastTime=null;
  for(const animation of animations)animation.dispose();animations=[];activeAnimations.clear();host.dataset.terrainCelestialPhases='[]';delete host.dataset.terrainCelestialSampleSeconds;host.dataset.terrainActiveAnimations='0';host.dataset.terrainAnimationObjects='0';
 }
 function release(lease){if(leases.delete(lease))lease.release();}
 function clear(){revision++;refreshCelestialLOD=()=>{};stopAnimations();planetRecords.clear();gravityObject=null;whirlpoolObject=null;root.clear();for(const resource of owned)resource.dispose();owned=[];for(const lease of leases)lease.release();leases.clear();far=0;}
 function proxyPlanet(p){const geometry=new THREE.SphereGeometry(planetVisualRadius(p),48,24),material=new THREE.MeshStandardMaterial({color:p.model.colour,roughness:1});owned.push(geometry,material);const mesh=new THREE.Mesh(geometry,material);mesh.position.set(p.x,0,p.z);if(p.atmosphereRadius){const a=atmosphereFallback(p.atmosphereRadius);mesh.add(a.mesh);owned.push(...a.resources);}placeBackground(mesh,p);root.add(mesh);return mesh;}
 function lodQuality(p,selected,previous){
  const tier=p.model.id==='planet-continental'?earth4FSettings?.()?.textureTier:0;
  if(tier&&[1,2,4,8].includes(tier))return ({1:'standard',2:'high',4:'4k',8:'ultra'})[tier];
  if(!graphics||!view||selected==='standard')return selected;
  const pixels=2*Math.max(planetVisualRadius(p),p.atmosphereRadius??0)*view.height*view.pixelRatio/Math.max(.01,view.camera.top-view.camera.bottom);
  return pixels<(previous==='standard'?256:192)?'standard':selected;
 }
 function update(hazards=[],quality='high',turn=null,scenarioObjects=[],ships=[]){
  const plan=terrainModelPlan(map,hazards),debris=debrisModelPlan(map,hazards),meteor=meteorSwarmPlan(map,hazards),dust=dustModelPlan(map,hazards),dark=darkMatterModelPlan(map,hazards),gravity=gravityFlowPlan(map,hazards),energy=energyCloudPlan(map,hazards,turn),rapids=rapidsModelPlan(map,scenarioObjects),waveforms=waveformModelPlan(map,scenarioObjects),whirlpool=whirlpoolModelPlan(map,scenarioObjects),selectedQuality=normalisePlanetQuality(quality),next=JSON.stringify([plan,debris,meteor,dust,dark,gravity,energy,rapids,waveforms,whirlpool,selectedQuality,ships.some(s=>s.id==='tirrith-freedom-station'||s.public_state?.libraryId==='civilian-freedom-station-2258')]);if(disposed||signature===next)return;signature=next;clear();
  const generation=revision,queue=[];let loaded=0,failed=0,high=0,standard=0,ultra=0,fourK=0,fallbacks=0,earthCount=0,theiaCount=0,fieldHexes=0,fieldCount=0,fieldBatches=0,individualCount=0,individualBatches=0;
  const planetAssets=new Map(),earthDiagnostics=new Map(),planetAnimations=new Map(),atmospheres=new Map(),planetRecords=new Map();
  let nextJob=0,running=0;
  function pump(){while(active()&&running<graphics.loads&&nextJob<queue.length){const job=queue[nextJob++];running++;void Promise.resolve().then(job).finally(()=>{running--;pump();});}}
  host.dataset.terrainWhirlpoolHexes=String(whirlpool.hexCount);host.dataset.terrainWhirlpoolBands=JSON.stringify(whirlpool.bandCounts);host.dataset.terrainWhirlpoolStreams=String(whirlpool.streams.length);host.dataset.terrainWhirlpoolDirection=whirlpool.centre?(whirlpool.centre.clockwise?'clockwise':'anticlockwise'):'';host.dataset.terrainWhirlpoolBoundariesVisible=String(whirlpoolBoundariesVisible);
  host.dataset.terrainWaveformHexes=String(waveforms.hexCount);host.dataset.terrainWaveformFields=String(waveforms.fieldCount);host.dataset.terrainWaveformSegments=String(waveforms.segments.length);host.dataset.terrainWaveformPlacement=JSON.stringify(waveforms.segments.map(s=>({id:s.fieldId,x:s.x,z:s.z,speed:s.speed,direction:s.direction})));
  host.dataset.terrainRapidsHexes=String(rapids.hexCount);host.dataset.terrainRapidsFields=String(rapids.fieldCount);host.dataset.terrainRapidsRibbons=String(rapids.tracks.length);
  host.dataset.terrainNebulaHexes=String(energy.nebula.hexCount);host.dataset.terrainNebulaClusters=String(energy.nebula.clusterCount);host.dataset.terrainNebulaWisps=String(energy.nebula.wisps.length);
  host.dataset.terrainStormHexes=String(energy.storm.hexCount);host.dataset.terrainStormConfiguredHexes=String(energy.storm.configuredHexCount);host.dataset.terrainStormClusters=String(energy.storm.clusterCount);host.dataset.terrainStormWisps=String(energy.storm.wisps.length);host.dataset.terrainStormArcs=String(energy.storm.arcs.length);
  host.dataset.terrainGravityHexes=String(gravity.hexCount);host.dataset.terrainGravityFields=String(gravity.fieldCount);host.dataset.terrainGravityStreams=String(gravity.tracks.length);host.dataset.terrainGravityVisible=String(gravityVisible);host.dataset.terrainBlackHoles=String(plan.planets.filter(p=>p.model.id===BLACK_HOLE_MODEL.id).length);host.dataset.terrainBlackHolesLoaded='0';host.dataset.terrainBlackHoleProfileCount='0';
  const active=()=>!disposed&&generation===revision;
  host.dataset.terrainAnimationFrames='0';
  host.dataset.terrainDarkMatterHexes=String(dark.hexCount);host.dataset.terrainDarkMatterClusters=String(dark.clusterCount);host.dataset.terrainDarkMatterWisps=String(dark.wisps.length);host.dataset.terrainDarkMatterGrains=String(dark.grains.length);
  host.dataset.terrainAtmospherePlanets=String(plan.planets.filter(p=>p.atmosphereRadius).length);
  host.dataset.terrainDustHexes=String(dust.hexCount);host.dataset.terrainDustClusters=String(dust.clusterCount);host.dataset.terrainDustWisps=String(dust.wisps.length);host.dataset.terrainDustGrains=String(dust.grains.length);
  host.dataset.terrainMeteorHexes=String(meteor.hexCount);host.dataset.terrainMeteorClusters=String(meteor.clusterCount);host.dataset.terrainMeteorRocks=String(meteor.tracks.length);host.dataset.terrainMeteorDetailed='0';host.dataset.terrainMeteorOriginalDetailed='0';host.dataset.terrainMeteorSharedTextured='0';host.dataset.terrainMeteorSourceScenes='[]';host.dataset.terrainMeteorBatches='0';host.dataset.terrainMeteorProxy='0';host.dataset.terrainMeteorLoaded='0';host.dataset.terrainMeteorParticles='0';host.dataset.terrainMeteorRenderer='none';
  host.dataset.terrainDebrisPieces=String(debris.length);host.dataset.terrainDebrisLoaded='0';
  const note=()=>{host.dataset.terrainAtmosphereEnvelopes=JSON.stringify([...atmospheres.values()]);host.dataset.terrainEarthProfileCount=String(earthCount);host.dataset.terrainTheiaProfileCount=String(theiaCount);host.dataset.terrain4KPlanetsLoaded=String(fourK);host.dataset.terrainModelsLoaded=String(loaded);host.dataset.terrainModelsUnavailable=String(failed);host.dataset.terrainAsteroidHexes=String(plan.asteroids.length);host.dataset.terrainTexturedAsteroidHexes=String(fieldHexes);host.dataset.terrainAsteroidInstances=String(fieldCount);host.dataset.terrainAsteroidBatches=String(fieldBatches);host.dataset.terrainPlanetCount=String(plan.planets.length);host.dataset.terrainIndividualAsteroidCount=String(plan.rocks.length);host.dataset.terrainIndividualAsteroidsLoaded=String(individualCount);host.dataset.terrainIndividualAsteroidBatches=String(individualBatches);host.dataset.terrainPlanetQuality=selectedQuality;host.dataset.earthTextureDiagnostics=JSON.stringify([...earthDiagnostics.values()]);host.dataset.terrainPlanetAssets=JSON.stringify([...planetAssets].map(([id,asset])=>({id,...asset})));host.dataset.terrainMoonBounds=JSON.stringify([...planetRecords.values()].flatMap(record=>record.current?.lunaFit?[record.current.lunaFit.bounds()]:[]));host.dataset.terrainPlanetAnimations=JSON.stringify([...planetAnimations.values()]);host.dataset.terrainHighPlanetsLoaded=String(high);host.dataset.terrainUltraPlanetsLoaded=String(ultra);host.dataset.terrainStandardPlanetsLoaded=String(standard);host.dataset.terrainPlanetFallbacks=String(fallbacks);host.dataset.terrainAnimatedPlanets=String(planetAnimations.size);render();};
  const attempt=async(model,apply)=>{
   const lease=acquire(model);leases.add(lease);
   try{const source=await lease.ready;if(!active())return false;apply(source);return true;}
   catch(error){release(lease);throw error;}
  };
  const loadNow=async(model,apply)=>{try{if(await attempt(model,apply)&&active()){loaded++;note();}}catch{if(active()){failed++;note();}}};
  const load=(model,apply)=>{if(graphics)queue.push(()=>loadNow(model,apply));else void loadNow(model,apply);};
  // Keep at most two distinct planet downloads in flight on this board.
  // Shared URLs still use the existing reference-counted global asset cache.
  async function loadPlanet(p,record,requestedQuality){
   const choices=planetModelChoices(p.model,requestedQuality);
   for(const choice of choices){
    if(!active())return;
    // Do not request a split Earth texture tier the GPU cannot hold.
    // Existing lower-tier fallbacks still apply; no progressive LOD change.
    if((choice.renderProfile==='earth'||p.model.id==='planet-moon'||p.model.backgroundOnly)&&choice.resolution*1024>maxTextureSize)continue;
    try{
     const acquired=[],sources=[],parts=[choice,...(choice.layers??[])];
     const spins=[],resources=[];
     try{
      // Load sequentially per planet to retain the existing two-worker bound.
      // Do not display a partially loaded composite.
      for(const part of parts){
       const lease=acquire(part);leases.add(lease);acquired.push(lease);
       sources.push(await lease.ready);
       if(!active())return;
      }
      const [source,...layers]=sources;
      const {outer,content,layerContents}=centreModel(source,p.radius*2,layers,choice.renderProfile==='earth');
      outer.position.set(p.x,0,p.z);placeBackground(outer,p);
      const contents=[content,...layerContents];
      for(let i=0;!p.model.stationary&&i<sources.length;i++){
       const spin=createPlanetAnimation(sources[i],contents[i],PLANET_ROTATION_PERIOD_SECONDS[p.model.id]);
       if(spin)spins.push(spin);
      }
      if(!p.model.stationary&&(spins.length!==parts.length||spins.some(spin=>Math.abs(spin.sourceDurationSeconds-spins[0].sourceDurationSeconds)>1e-4)))throw Error('Incomplete or unsynchronised planet animation');
      const first=spins[0],lunaFit=p.model.id==='planet-moon'?lunaFootprintFit(outer,content,p):null;
      if(!first)lunaFit?.fit();
      const animation=first?{periodSeconds:first.periodSeconds,sourceDurationSeconds:first.sourceDurationSeconds,timeScale:first.timeScale,update:dt=>{spins.forEach(spin=>spin.update(dt));lunaFit?.fit();},seek:seconds=>{spins.forEach(spin=>spin.seek(seconds));lunaFit?.fit();},dispose:()=>spins.forEach(spin=>spin.dispose())}:null;
      // Apply the same materials to all four tiers after assembling all GLB parts.
      // Earth gameplay atmosphere coverage remains represented by its hex overlay.
      if(choice.renderProfile==='earth'){
       resources.push(...await prepareEarthMaterials(outer,choice,{worldRadius:p.radius,loader:earthTextureLoader,maxAnisotropy,...(earth4FSettings?{calibration:EARTH_4F_MATERIAL}:{})}));
        if(earth4FSettings)applyEarth4FMaterials(outer,earth4FSettings(),maxAnisotropy);
       if(!active())throw Error('Stale Earth material load');
      }
      if(p.atmosphereRadius){
       const fit=choice.renderProfile==='earth'?describeEarthAtmosphere(outer):fitPlanetAtmosphere(outer,p);resources.push(...fit.resources);
       atmospheres.set(p.id,{id:p.id,mode:p.atmosphereMode,hexCount:p.atmosphereHexCount,radius:p.radius,atmosphereRadius:p.atmosphereRadius,shells:fit.shells,fallback:fit.fallback});
      }
      if(choice.renderProfile)markPlanetRenderLayer(outer,choice.renderProfile);
      if(choice.renderProfile==='earth')outer.userData.earthSolarRoot=true;
      // Swap atomically only after every replacement layer is ready. The old asset
      // remains visible and spinning during downloads or LOD failure.
      const previous=record.current;
      if(previous){
       animations=animations.filter(a=>a!==previous.animation);previous.animation?.dispose();root.remove(previous.outer);
       for(const resource of previous.resources){owned=owned.filter(x=>x!==resource);resource.dispose();}
       for(const lease of previous.leases)release(lease);
       if(previous.choice.quality==='ultra')ultra--;else if(previous.choice.quality==='4k')fourK--;else if(previous.choice.quality==='high')high--;else standard--;
       if(previous.choice.renderProfile==='earth')earthCount--;else if(previous.choice.renderProfile==='theia')theiaCount--;
       if(previous.fallback)fallbacks--;
      }else{root.remove(record.proxy);loaded++;if(record.failed){failed--;record.failed=false;}}
      if(choice.renderProfile==='earth')earthCount++;else if(choice.renderProfile==='theia')theiaCount++;
      owned.push(...resources);root.add(outer);record.current={outer,animation,resources,leases:acquired,choice,lunaFit,fallback:choice!==choices[0]};
      if(animation){addAnimation(animation,sphereBounds(p),outer,false,null,{id:p.id,modelId:p.model.id});
      planetAnimations.set(p.id,{id:p.id,modelId:p.model.id,periodSeconds:animation.periodSeconds,sourceDurationSeconds:animation.sourceDurationSeconds,timeScale:animation.timeScale});}
     }catch(error){for(const spin of spins)spin.dispose();for(const resource of resources)resource.dispose();for(const lease of acquired)release(lease);throw error;}
     if(!active())return;
     if(choice.renderProfile==='earth')earthDiagnostics.set(p.id,{id:p.id,requestedQuality,loadedQuality:choice.quality,resolution:choice.resolution,worldCentre:[p.x,0,p.z],deviceMaxTextureSize:Number.isFinite(maxTextureSize)?maxTextureSize:null,maxAnisotropy,fallback:choice!==choices[0],...earthMaterialDiagnostics(record.current.outer)});
     planetAssets.set(p.id,{url:choice.url,...(parts.length>1?{layers:parts.slice(1).map(part=>part.url)}:{})});
     if(choice.quality==='ultra')ultra++;else if(choice.quality==='4k')fourK++;else if(choice.quality==='high')high++;else standard++;
     if(choice!==choices[0])fallbacks++;
     note();return;
    }catch{if(!active())return;}
   }
   if(active()&&!record.current&&!record.failed){record.failed=true;failed++;note();}
  }
  function enqueuePlanet(p,record,requested){
   record.requested=requested;record.pending=true;
   const job=async()=>{try{await loadPlanet(p,record,requested);}finally{record.pending=false;if(active()&&graphics)refreshCelestialLOD();}};
   return job;
  }
  // Independent stellar asset, not a planet texture-quality tier.
  for(const p of plan.planets.filter(p=>p.model.id===BLACK_HOLE_MODEL.id)){
   const fallback=createBlackHoleFallback(p.radius);fallback.root.position.set(p.x,0,p.z);root.add(fallback.root);applyBlackHoleCalibration(fallback.root,blackHoleSettings());addAnimation(fallback,sphereBounds(p),fallback.root,false,null,{id:p.id,modelId:p.model.id});schedule();
   far=Math.max(far,Math.hypot(p.x,p.z)+5*p.radius);
   load(BLACK_HOLE_MODEL,source=>{
    if(!source.getObjectByName('Object_5'))throw Error('Missing black-hole event horizon');
    const {outer,content}=centreModel(source,p.radius*2,[],'Object_5');
    outer.position.set(p.x,0,p.z);
    const spin=createPlanetAnimation(source,content,BLACK_HOLE_PERIOD);
    if(!spin)throw Error('Missing black-hole animation');
    owned.push(...prepareBlackHoleMaterials(outer));applyBlackHoleCalibration(outer,blackHoleSettings());markPlanetRenderLayer(outer,'blackHole');
    animations=animations.filter(a=>a!==fallback);fallback.dispose();root.add(outer);addAnimation(spin,sphereBounds(p),outer,false,null,{id:p.id,modelId:p.model.id});schedule();
    host.dataset.terrainBlackHolesLoaded=String(Number(host.dataset.terrainBlackHolesLoaded)+1);host.dataset.terrainBlackHoleProfileCount=host.dataset.terrainBlackHolesLoaded;
   });
  }
  const installations=tirrithInstallationVisuals(map);
  host.dataset.tirrithInstallations=JSON.stringify(installations.map(o=>({id:o.id,hex:o.hex,x:o.x,z:o.z,diameter:o.diameter,pitch:o.pitch??0,yaw:o.yaw})));
  host.dataset.tirrithInstallationsLoaded='0';
  const liveInstallationIds=new Set([...scenarioObjects,...ships].map(o=>o.id));
  for(const o of installations){
   // The live gate uses a transparent picking mesh. Keep its physical GLB visible.
   if(o.kind==='station'&&(liveInstallationIds.has(o.id)||ships.some(s=>s.public_state?.libraryId===o.shipClassId)))continue;
   load(o.model,source=>{
    const {outer}=centreModel(source,o.diameter);
    // Lay the gate's local Y struts on the map, then align them east–west.
    outer.position.set(o.x,0,o.z);outer.rotation.set(o.pitch??0,o.yaw,0,'YXZ');
    outer.userData.tirrithInstallationId=o.id;
    root.add(outer);
    host.dataset.tirrithInstallationsLoaded=String(Number(host.dataset.tirrithInstallationsLoaded)+1);
   });
  }
  const jobs=plan.planets.filter(p=>p.model.id!==BLACK_HOLE_MODEL.id).map(p=>{const proxy=proxyPlanet(p),record={p,proxy,current:null,requested:null,pending:false,failed:false};planetRecords.set(p.id,record);far=Math.max(far,p.backgroundAnchor?Math.hypot(p.backgroundAnchor.x,p.backgroundAnchor.z)+24*p.backgroundAnchor.radius:Math.hypot(p.x,p.z)+Math.max(p.radius*2,p.atmosphereRadius??0));return enqueuePlanet(p,record,lodQuality(p,selectedQuality,null));});
  refreshCelestialLOD=()=>{
   if(!graphics||!active())return;
   for(const record of planetRecords.values()){const desired=lodQuality(record.p,selectedQuality,record.requested);if(!record.pending&&desired!==record.requested)queue.push(enqueuePlanet(record.p,record,desired));}
   pump();
  };
  let job=0;async function worker(){while(active()&&job<jobs.length)await jobs[job++]();}
  if(graphics)queue.push(...jobs);else for(let i=0;i<Math.min(2,jobs.length);i++)void worker();
  function retainAsteroidProxy(proxy){root.add(proxy.group);owned.push(...proxy.resources);}
  function replaceAsteroidProxy(proxy,group){
   root.remove(proxy.group);for(const resource of proxy.resources){owned.splice(owned.indexOf(resource),1);resource.dispose();}
   root.add(group);group.traverse(o=>{if(o.isInstancedMesh)owned.push(o);});
  }
  if(plan.rocks.length){
   const fallback=individualAsteroidProxy(plan.rocks);retainAsteroidProxy(fallback);
   if(!graphics||graphics.detailed)load(ASTEROID_ROCK_LIBRARY,source=>{
    const {group,count,batches}=individualAsteroidInstances(source,plan.rocks);
    replaceAsteroidProxy(fallback,group);individualCount=count;individualBatches=batches;
   });
  }
  if(plan.asteroids.length){
   const fallback=asteroidProxy(plan.asteroids,graphics?.density??1);retainAsteroidProxy(fallback);
   // The field-wide density and per-hex placement survive spatial batching.
   if(!graphics||graphics.detailed)load(ASTEROID_ROCK_LIBRARY,source=>{
    const {group,count,batches}=asteroidFieldInstances(source,plan.asteroids,graphics?.density??1);
    replaceAsteroidProxy(fallback,group);fieldHexes=plan.asteroids.length;fieldCount=count;fieldBatches=batches;
   });
  }
  if(debris.length){
   const pieces=graphics?visualSample(debris,graphics.density):debris;
   const fallback=debrisProxy(pieces);root.add(fallback);owned.push(fallback,fallback.geometry,fallback.material);
   if(!graphics||graphics.detailed)load(DEBRIS_LIBRARY,source=>{const instances=debrisInstances(source,pieces);root.remove(fallback);root.add(instances);instances.traverse(o=>{if(o.isInstancedMesh)owned.push(o);});host.dataset.terrainDebrisLoaded='1';});
  }
  if(!graphics){
  if(dust.wisps.length||dust.grains.length){const cloud=createDustCloudObject(dust);root.add(cloud.root);addAnimation(cloud);}
  if(dark.wisps.length||dark.grains.length){const cloud=createDarkMatterCloudObject(dark);root.add(cloud.root);addAnimation(cloud);}
  if(gravity.tracks.length){gravityObject=createGravityFlowObject(gravity);gravityObject.root.visible=gravityVisible;root.add(gravityObject.root);addAnimation(gravityObject);}
  if(energy.nebula.wisps.length){const obj=createNebulaObject(energy.nebula);root.add(obj.root);addAnimation(obj);}
  if(energy.storm.wisps.length||energy.storm.arcs.length){const obj=createElectromagneticStormObject(energy.storm);root.add(obj.root);addAnimation(obj);}
  if(rapids.tracks.length){const obj=createHyperspaceRapidsObject(rapids);root.add(obj.root);addAnimation(obj);}
  if(waveforms.segments.length){const obj=createHyperspaceWaveformObject(waveforms);root.add(obj.root);addAnimation(obj);}
  if(whirlpool.centre){whirlpoolObject=createHyperspaceWhirlpoolObject(whirlpool);whirlpoolObject.setBoundariesVisible(whirlpoolBoundariesVisible);root.add(whirlpoolObject.root);addAnimation(whirlpoolObject);}
  if(meteor.tracks.length&&legacyMeteorVariants){
   host.dataset.terrainMeteorRenderer='legacy';host.dataset.terrainMeteorProxy=String(meteor.tracks.length);
   // Diagnostic baseline: one object and one shared asset lease for the entire board.
   // Preserve the animated proxy on failure and the phase on asset swap.
   let swarm=createMeteorSwarmObject({tracks:meteor.tracks}),elapsed=0;
   root.add(swarm.root);
   addAnimation({update(dt){elapsed=(elapsed+dt)%swarm.periodSeconds;swarm.update(dt);},dispose(){swarm.dispose();}});
   schedule();
   load(LEGACY_METEOR_LIBRARY,source=>{
    const replacement=createMeteorSwarmObject({source,tracks:meteor.tracks,legacyVariants:legacyMeteorVariants});
    if(!replacement.detailCount){replacement.dispose();throw Error('Missing meteor rock scenes');}
    replacement.update(elapsed);root.add(replacement.root);swarm.dispose();swarm=replacement;
    host.dataset.terrainMeteorDetailed=String(swarm.detailCount);host.dataset.terrainMeteorOriginalDetailed=String(swarm.originalDetailCount);host.dataset.terrainMeteorSharedTextured=String(swarm.sharedTexturedCount);host.dataset.terrainMeteorSourceScenes=JSON.stringify(swarm.sourceScenes);host.dataset.terrainMeteorBatches=String(swarm.batchCount);host.dataset.terrainMeteorProxy=String(swarm.proxyCount);host.dataset.terrainMeteorLoaded='1';
   });
  }
  }else{
  const sampled=(plan,keys)=>graphics?{...plan,...Object.fromEntries(keys.map(k=>[k,visualSample(plan[k]??[],graphics.density)]))}:plan;
  if(dust.wisps.length||dust.grains.length)addEffect(sampled(dust,['wisps','grains']),['wisps','grains'],createDustCloudObject);
  if(dark.wisps.length||dark.grains.length)addEffect(sampled(dark,['wisps','grains']),['wisps','grains'],createDarkMatterCloudObject);
  if(gravity.tracks.length){
   // Keep the existing single toggle; each visual batch has its own activity gate.
   const parts=[],groups=graphics?visualBatches(sampled(gravity,['tracks']),['tracks']):[gravity];
   const parent=new THREE.Group();parent.name='Gravity Flow';parent.visible=gravityVisible;root.add(parent);
   for(const group of groups){const obj=createGravityFlowObject(group);parent.add(obj.root);parts.push(obj);addAnimation(obj,visualBounds(group.tracks),obj.root,true,()=>gravityVisible);}
   gravityObject={root:parent};
  }
  if(energy.nebula.wisps.length)addEffect(sampled(energy.nebula,['wisps']),['wisps'],createNebulaObject);
  if(energy.storm.wisps.length||energy.storm.arcs.length)addEffect(sampled(energy.storm,['wisps','arcs']),['wisps','arcs'],createElectromagneticStormObject);
  if(rapids.tracks.length)addEffect(sampled(rapids,['tracks']),['tracks'],createHyperspaceRapidsObject);
  if(waveforms.segments.length)addEffect(waveforms,['segments'],createHyperspaceWaveformObject);
  if(whirlpool.centre){whirlpoolObject=createHyperspaceWhirlpoolObject({...whirlpool,streams:graphics?visualSample(whirlpool.streams,graphics.density):whirlpool.streams});whirlpoolObject.setBoundariesVisible(whirlpoolBoundariesVisible);root.add(whirlpoolObject.root);addAnimation(whirlpoolObject,visualBounds(whirlpool.cells),whirlpoolObject.root,true);}
  if(meteor.tracks.length&&legacyMeteorVariants){
   host.dataset.terrainMeteorRenderer='legacy';
   const tracks=graphics?visualSample(meteor.tracks,graphics.density):meteor.tracks;
   const groups=graphics?visualBatches({tracks},['tracks']):[{tracks}];
   host.dataset.terrainMeteorRocks=String(tracks.length);host.dataset.terrainMeteorProxy=String(tracks.length);
   const batches=groups.map(group=>{
    let swarm=createMeteorSwarmObject({tracks:group.tracks}),elapsed=0;
    const parent=new THREE.Group();root.add(parent);parent.add(swarm.root);
    const animation={update(dt){elapsed=(elapsed+dt)%swarm.periodSeconds;swarm.update(dt);},dispose(){swarm.dispose();parent.removeFromParent();}};
    addAnimation(animation,visualBounds(group.tracks),parent,true);
    return {tracks:group.tracks,prepare(source,limit){
     const replacement=createMeteorSwarmObject({source,tracks:group.tracks,detailLimit:limit,legacyVariants:legacyMeteorVariants});
     replacement.update(elapsed);return replacement;
    },replace(replacement){parent.add(replacement.root);swarm.dispose();swarm=replacement;}};
   });
   if(!graphics||graphics.detailed)load(LEGACY_METEOR_LIBRARY,source=>{
    const limits=legacyMeteorVariants?meteorDetailAllocations(batches.map(batch=>batch.tracks.length),Math.round(METEOR_DETAIL_LIMIT*(graphics?.density??1))):[],replacements=[];
    // Prepare every batch before changing live objects. A malformed asset
    // must not leave a half-updated board holding released cache resources.
    try{
     for(const [i,batch] of batches.entries())replacements.push(batch.prepare(source,limits[i]));
     if(!replacements.some(obj=>obj.detailCount)||(!legacyMeteorVariants&&replacements.some(obj=>obj.detailCount!==obj.rockCount)))throw Error('Missing meteor rock scenes');
    }catch(error){for(const obj of replacements)obj.dispose();throw error;}
    let detail=0,original=0,shared=0;
    for(const [i,obj] of replacements.entries()){batches[i].replace(obj);detail+=obj.detailCount;original+=obj.originalDetailCount;shared+=obj.sharedTexturedCount;}
    host.dataset.terrainMeteorDetailed=String(detail);host.dataset.terrainMeteorOriginalDetailed=String(original);host.dataset.terrainMeteorSharedTextured=String(shared);host.dataset.terrainMeteorSourceScenes=JSON.stringify([...new Set(replacements.flatMap(obj=>obj.sourceScenes))]);host.dataset.terrainMeteorBatches=String(replacements.reduce((n,obj)=>n+obj.batchCount,0));host.dataset.terrainMeteorProxy=String(tracks.length-detail);host.dataset.terrainMeteorLoaded='1';
   });
  }
  }
  // All live graphics profiles use the asset-free particle renderer. The
  // old mesh renderer above is reachable only by the diagnostic benchmark.
  if(meteor.tracks.length&&!legacyMeteorVariants){
   const tracks=graphics?visualSample(meteor.tracks,graphics.density):meteor.tracks;
   const groups=graphics?visualBatches({tracks},['tracks']):[{tracks}];
   let count=0,batches=0;
   for(const group of groups){const obj=createMeteorParticleSwarm({tracks:group.tracks});root.add(obj.root);addAnimation(obj,visualBounds(group.tracks),obj.root,true);count+=obj.particleCount;batches+=obj.batchCount;}
   host.dataset.terrainMeteorRocks=String(tracks.length);host.dataset.terrainMeteorParticles=String(count);host.dataset.terrainMeteorBatches=String(batches);host.dataset.terrainMeteorRenderer='particles';
  }
  if(graphics)pump();
  refreshActivity();
  note();
 }
 return {update,setView,earthRoots:()=>root.children.filter(node=>node.userData.earthSolarRoot===true),refreshEarthQuality(){refreshCelestialLOD();},refreshBlackHoleCalibration(){applyBlackHoleCalibration(root,blackHoleSettings());},setWhirlpoolBoundariesVisible(value){whirlpoolBoundariesVisible=!!value;whirlpoolObject?.setBoundariesVisible(whirlpoolBoundariesVisible);host.dataset.terrainWhirlpoolBoundariesVisible=String(whirlpoolBoundariesVisible);render();},setGravityVisible(value){gravityVisible=!!value;if(gravityObject)gravityObject.root.visible=gravityVisible;host.dataset.terrainGravityVisible=String(gravityVisible);refreshActivity();render();},farDistance:()=>far,dispose(){disposed=true;visibilityTarget?.removeEventListener('visibilitychange',onVisibilityChange);clear();scene.remove(root);}};
}
