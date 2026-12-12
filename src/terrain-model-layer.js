import * as THREE from 'three';
import {acquireModelAsset} from './model-loaders.js';
import {terrainModelPlan,ASTEROID_MODELS,ASTEROID_ROCK_LIBRARY,planetModelChoices,normalisePlanetQuality} from '../shared/terrain-models.mjs';
// Keep terrain outside the ship picking / combat token registry. The same
// authoritative hex overlay remains available even when a GLB cannot load.
const FIELD_ROCK=ASTEROID_MODELS['asteroid-10'];
// Visual cycle lengths in seconds, independent of game turns or terrain rules.
// One uniform mixer rate retains the relative motion of the surface and clouds.
export const PLANET_ROTATION_PERIOD_SECONDS=Object.freeze({
 'planet-continental':21600,
 'planet-gas-giant':21600,
 'planet-frozen':21600,
 'planet-lava':21600,
 'planet-barren':21600,
 'planet-smac':21600
});
export function centreModel(source,diameter){
 const content=source.clone(true),pivot=new THREE.Group();pivot.add(content);pivot.updateMatrixWorld(true);
 const b=new THREE.Box3().setFromObject(pivot),c=b.getCenter(new THREE.Vector3()),size=b.getSize(new THREE.Vector3()),extent=Math.max(size.x,size.y,size.z);
 if(!Number.isFinite(extent)||extent<=0)throw Error('Invalid terrain model bounds');
 pivot.position.copy(c.negate());const outer=new THREE.Group();outer.add(pivot);outer.scale.setScalar(diameter/extent);return {outer,content};
}
function random(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
function asteroidProxy(cells){
 // The fallback is deliberately distinguishable from the supplied rock
 // asset. Instance a lightweight rock geometry to avoid hundreds of calls.
 const density=asteroidFieldDensity(cells.length);
 const geometry=new THREE.IcosahedronGeometry(1,0),material=new THREE.MeshStandardMaterial({color:0x899099,roughness:.88,metalness:.18});
 const mesh=new THREE.InstancedMesh(geometry,material,cells.length*density),dummy=new THREE.Object3D();let index=0;
 for(const cell of cells){const rng=random((cell.q+10000)*65537+cell.r+10000);for(let i=0;i<density;i++){
  const angle=rng()*Math.PI*2,r=Math.sqrt(rng())*10.3,k=.12+rng()*.48;dummy.position.set(cell.x+r*Math.cos(angle),(rng()-.5)*5,cell.z+r*Math.sin(angle));dummy.rotation.set(rng()*6.28,rng()*6.28,rng()*6.28);dummy.scale.set(k*(.7+rng()*.5),k,k*(.7+rng()*.7));dummy.updateMatrix();mesh.setMatrixAt(index++,dummy.matrix);
 }}mesh.computeBoundingSphere();return mesh;
}
// Bound the total detail budget while keeping at least one textured rock in
// every occupied hex. Placement uses a stable per-hex seed, not array order.
export function asteroidFieldDensity(hexCount){
 if(!Number.isInteger(hexCount)||hexCount<0)throw RangeError('Invalid asteroid field hex count');
 if(!hexCount)return 0;
 return hexCount<=5?48:hexCount<=20?32:hexCount<=50?20:hexCount<=100?12:Math.max(1,Math.floor(1200/hexCount));
}
export function asteroidFieldInstances(library,cells){
 const source=library.children[FIELD_ROCK.scene];if(!source)throw Error('Missing field asteroid library scene');
 library.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(source),centre=box.getCenter(new THREE.Vector3());
 if(box.isEmpty()||!Number.isFinite(centre.lengthSq()))throw Error('Invalid field asteroid bounds');
 const parts=[];source.traverse(m=>{if(m.isMesh&&!m.isSkinnedMesh)parts.push(m);});
 if(!parts.length)throw Error('No field asteroid meshes');
 const density=asteroidFieldDensity(cells.length),count=cells.length*density;
 const result=new THREE.Group(),dummy=new THREE.Object3D(),placement=new THREE.Matrix4(),matrix=new THREE.Matrix4();
 const centreOffset=new THREE.Matrix4().makeTranslation(-centre.x,-centre.y,-centre.z);
 const batches=parts.map(part=>{
  const mesh=new THREE.InstancedMesh(part.geometry,part.material,count);
  result.add(mesh);return {mesh,transform:centreOffset.clone().multiply(part.matrixWorld)};
 });
 let index=0;
 for(const cell of cells){
  const rng=random((cell.q+10000)*65537+cell.r+10000);
  for(let i=0;i<density;i++){
   const angle=rng()*Math.PI*2,r=Math.sqrt(rng())*9,k=.28+rng()*.82;
   dummy.position.set(cell.x+r*Math.cos(angle),(rng()-.5)*5,cell.z+r*Math.sin(angle));
   dummy.rotation.set(rng()*Math.PI*2,rng()*Math.PI*2,rng()*Math.PI*2);
   dummy.scale.set(k*(.8+rng()*.4),k,k*(.8+rng()*.4));dummy.updateMatrix();
   placement.copy(dummy.matrix);
   for(const {mesh,transform} of batches)mesh.setMatrixAt(index,matrix.multiplyMatrices(placement,transform));
   index++;
  }
 }
 for(const {mesh} of batches){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}
 return {group:result,count,density,batches:batches.length};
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
 return {sourceDurationSeconds,periodSeconds,timeScale:mixer.timeScale,update:dt=>mixer.update(dt),dispose(){mixer.stopAllAction();mixer.uncacheRoot(content);}};
}
export function createTerrainModelLayer({scene,map,render,host,acquire=acquireModelAsset,requestFrame=cb=>requestAnimationFrame(cb),cancelFrame=id=>cancelAnimationFrame(id),visible=()=>typeof document==='undefined'||!document.hidden}){
 const root=new THREE.Group();scene.add(root);
 let signature='',revision=0,disposed=false,far=0,leases=new Set(),owned=[],animations=[],frame=null,lastTime=null;
 // Demand-driven terrain animation: no RAF loop when the board has no animated
 // planet; cap rendering at 30 fps and pause elapsed time in hidden tabs.
 function schedule(){if(!disposed&&animations.length&&frame===null)frame=requestFrame(tick);}
 function tick(time){
  frame=null;if(disposed||!animations.length)return;
  if(!visible()){lastTime=null;schedule();return;}
  if(lastTime===null)lastTime=time;
  else if(time-lastTime>=1000/30-1){
   const delta=Math.min((time-lastTime)/1000,.1);lastTime=time;
   for(const animation of animations)animation.update(delta);
   host.dataset.terrainAnimationFrames=String(Number(host.dataset.terrainAnimationFrames||0)+1);render();
  }
  schedule();
 }
 function stopAnimations(){
  if(frame!==null)cancelFrame(frame);frame=null;lastTime=null;
  for(const animation of animations)animation.dispose();animations=[];
 }
 function release(lease){if(leases.delete(lease))lease.release();}
 function clear(){revision++;stopAnimations();root.clear();for(const resource of owned)resource.dispose();owned=[];for(const lease of leases)lease.release();leases.clear();far=0;}
 function proxyPlanet(p){const geometry=new THREE.SphereGeometry(p.radius,48,24),material=new THREE.MeshStandardMaterial({color:p.model.colour,roughness:1});owned.push(geometry,material);const mesh=new THREE.Mesh(geometry,material);mesh.position.set(p.x,0,p.z);root.add(mesh);return mesh;}
 function update(hazards=[],quality='high'){
  const plan=terrainModelPlan(map,hazards),selectedQuality=normalisePlanetQuality(quality),next=JSON.stringify([plan,selectedQuality]);if(disposed||signature===next)return;signature=next;clear();
  const generation=revision;let loaded=0,failed=0,high=0,standard=0,fallbacks=0,fieldHexes=0,fieldCount=0,fieldBatches=0;
  const planetAssets=new Map(),planetAnimations=new Map();
  const active=()=>!disposed&&generation===revision;
  host.dataset.terrainAnimationFrames='0';
  const note=()=>{host.dataset.terrainModelsLoaded=String(loaded);host.dataset.terrainModelsUnavailable=String(failed);host.dataset.terrainAsteroidHexes=String(plan.asteroids.length);host.dataset.terrainTexturedAsteroidHexes=String(fieldHexes);host.dataset.terrainAsteroidInstances=String(fieldCount);host.dataset.terrainAsteroidBatches=String(fieldBatches);host.dataset.terrainPlanetCount=String(plan.planets.length);host.dataset.terrainIndividualAsteroidCount=String(plan.rocks.length);host.dataset.terrainPlanetQuality=selectedQuality;host.dataset.terrainPlanetAssets=JSON.stringify([...planetAssets].map(([id,url])=>({id,url})));host.dataset.terrainPlanetAnimations=JSON.stringify([...planetAnimations.values()]);host.dataset.terrainHighPlanetsLoaded=String(high);host.dataset.terrainStandardPlanetsLoaded=String(standard);host.dataset.terrainPlanetFallbacks=String(fallbacks);host.dataset.terrainAnimatedPlanets=String(animations.length);render();};
  const attempt=async(model,apply)=>{
   const lease=acquire(model);leases.add(lease);
   try{const source=await lease.ready;if(!active())return false;apply(source);return true;}
   catch(error){release(lease);throw error;}
  };
  const load=async(model,apply)=>{try{if(await attempt(model,apply)&&active()){loaded++;note();}}catch{if(active()){failed++;note();}}};
  // Keep at most two distinct planet downloads in flight on this board.
  // Shared URLs still use the existing reference-counted global asset cache.
  async function loadPlanet(p,fallback){
   for(const choice of planetModelChoices(p.model,selectedQuality)){
    if(!active())return;
    try{
     const success=await attempt(choice,source=>{
      const {outer,content}=centreModel(source,p.radius*2);
      outer.position.set(p.x,0,p.z);
      const animation=createPlanetAnimation(source,content,PLANET_ROTATION_PERIOD_SECONDS[p.model.id]);
      root.remove(fallback);root.add(outer);
      if(animation){animations.push(animation);planetAnimations.set(p.id,{id:p.id,modelId:p.model.id,periodSeconds:animation.periodSeconds,sourceDurationSeconds:animation.sourceDurationSeconds,timeScale:animation.timeScale});schedule();}
     });
     if(!success||!active())return;
     planetAssets.set(p.id,choice.url);loaded++;if(choice.quality==='high')high++;else{standard++;if(selectedQuality==='high')fallbacks++;}
     note();return;
    }catch{if(!active())return;}
   }
   if(active()){failed++;note();}
  }
  const jobs=plan.planets.map(p=>{const fallback=proxyPlanet(p);far=Math.max(far,Math.hypot(p.x,p.z)+p.radius*2);return ()=>loadPlanet(p,fallback);});
  let job=0;async function worker(){while(active()&&job<jobs.length)await jobs[job++]();}
  for(let i=0;i<Math.min(2,jobs.length);i++)void worker();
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
  if(plan.asteroids.length){
   const fallback=asteroidProxy(plan.asteroids),resources=[fallback,fallback.geometry,fallback.material];
   root.add(fallback);owned.push(...resources);
   // This is the same cached library used by individually placed asteroids.
   // Every field hex receives textured instances, or a proxy only on failure.
   load(ASTEROID_ROCK_LIBRARY,source=>{
    const {group,count,batches}=asteroidFieldInstances(source,plan.asteroids);
    root.remove(fallback);for(const resource of resources){owned.splice(owned.indexOf(resource),1);resource.dispose();}
    root.add(group);group.traverse(o=>{if(o.isInstancedMesh)owned.push(o);});
    fieldHexes=plan.asteroids.length;fieldCount=count;fieldBatches=batches;
   });
  }note();
 }
 return {update,farDistance:()=>far,dispose(){disposed=true;clear();scene.remove(root);}};
}
