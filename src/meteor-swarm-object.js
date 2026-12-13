import * as THREE from 'three';
import {ASTEROID_MODELS,ASTEROID_ROCK_LIBRARY} from '../shared/terrain-models.mjs';
export {ASTEROID_ROCK_LIBRARY as LEGACY_METEOR_LIBRARY};
import {METEOR_SWARM_PERIOD_SECONDS,METEOR_SWARM_LIMIT,METEOR_DETAIL_LIMIT} from '../shared/terrain-meteor-swarm.mjs';
export {METEOR_SWARM_PERIOD_SECONDS,METEOR_SWARM_LIMIT,METEOR_DETAIL_LIMIT};
const SCENES=Object.keys(ASTEROID_MODELS).length;
export const METEOR_SOURCE_MODEL=Object.freeze({id:'meteor-rock',label:'Meteor Rock',url:'/models/terrain/meteor-rock.glb',format:'glb',sceneLibrary:true,scene:0,triangles:80});
export const METEOR_SWARM_LIBRARY=METEOR_SOURCE_MODEL;
const TAU=Math.PI*2;
const wrap=x=>((x%1)+1)%1;
function random(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
function smooth(x){x=THREE.MathUtils.clamp(x,0,1);return x*x*(3-2*x);}
const vec3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
// Standalone preview volume. Stage 2 can supply tracks clipped to its
// authoritative connected hex footprints; this factory never reads game state.
export function createMeteorSwarmTracks({count=60,length=20,width=16,height=6,heading=-Math.PI/4,seed=42,origin=[0,0,0]}={}){
 if(!Number.isInteger(count)||count<0||count>METEOR_SWARM_LIMIT||![length,width,height,heading].every(Number.isFinite)||length<=0||width<=0||height<=0||!Number.isInteger(seed)||!vec3(origin))throw RangeError('Invalid meteor swarm volume');
 const rng=random(seed),dx=Math.cos(heading),dz=Math.sin(heading),tracks=[];
 for(let i=0;i<count;i++){
  const cross=(rng()-.5)*width,y=origin[1]+(rng()-.5)*height;
  const x=origin[0]-dz*cross,z=origin[2]+dx*cross,half=length/2;
  tracks.push({scene:i%SCENES,start:[x-dx*half,y,z-dz*half],end:[x+dx*half,y,z+dz*half],radius:.18+rng()*.55,phase:rng(),cycles:1+Math.floor(rng()*3),
   rotation:[rng()*TAU,rng()*TAU,rng()*TAU],spin:Array.from({length:3},()=>{const n=1+Math.floor(rng()*3);return rng()<.5?-n:n;})});
 }
 return tracks;
}
function validateTrack(t){
 if(!t||!Number.isInteger(t.scene)||t.scene<0||t.scene>=SCENES||!vec3(t.start)||!vec3(t.end)||!Number.isFinite(t.radius)||t.radius<=0||!Number.isFinite(t.phase)||t.phase<0||t.phase>=1||!Number.isInteger(t.cycles)||t.cycles<1||t.cycles>8||!vec3(t.rotation)||!vec3(t.spin)||!t.spin.every(n=>Number.isInteger(n)&&Math.abs(n)<=16))throw RangeError('Invalid meteor swarm track');
}
// Scale smoothly to zero before recycling, so an opaque rock never jumps
// visibly across the volume. Integer traversal and rotation cycles make the
// entire swarm exactly periodic; no random reseeding during animation.
export function sampleMeteorTrack(track,time,period=METEOR_SWARM_PERIOD_SECONDS){
 const cycle=wrap(time/period),p=wrap(cycle*track.cycles+track.phase);
 const scale=track.radius*Math.min(smooth(p/.12),smooth((1-p)/.12));
 return {position:track.start.map((v,i)=>v+(track.end[i]-v)*p),rotation:track.rotation.map((v,i)=>v+TAU*track.spin[i]*cycle),scale};
}
function rockProxyGeometry(){
 const geometry=new THREE.IcosahedronGeometry(1,0),p=geometry.getAttribute('position');
 // Same radial adjustment for duplicated vertices: no cracks between faces.
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=.78+.18*Math.sin(x*19+y*13+z*7);p.setXYZ(i,x*s,y*s,z*s);}
 geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}
// Benchmark-only legacy allocation: preserve a global original-shape budget when the terrain renderer uses
// many spatial batches. Proportional integer allocation avoids losing the
// budget to rounding, and never allocates more slots than a batch contains.
export function meteorDetailAllocations(sizes,limit=METEOR_DETAIL_LIMIT){
 if(!Array.isArray(sizes)||sizes.some(n=>!Number.isInteger(n)||n<0)||!Number.isInteger(limit)||limit<0||limit>METEOR_DETAIL_LIMIT)throw RangeError('Invalid meteor detail allocation');
 const total=sizes.reduce((a,b)=>a+b,0),budget=Math.min(total,limit);
 if(!total)return sizes.map(()=>0);
 const rows=sizes.map((n,i)=>{const share=n*budget/total;return {i,count:Math.floor(share),remainder:share%1};});
 let remaining=budget-rows.reduce((n,row)=>n+row.count,0);
 for(const row of [...rows].sort((a,b)=>b.remainder-a.remainder||a.i-b.i)){if(!remaining)break;if(row.count<sizes[row.i]){row.count++;remaining--;}}
 return rows.map(row=>row.count);
}
// The caller holds the selected source asset lease for this object's lifetime.
// A missing library is supported by the owned low-poly fallback. Never
// dispose shared geometry, textures or materials from the supplied library.
export function createMeteorSwarmObject({source=null,tracks=createMeteorSwarmTracks(),detailLimit=METEOR_DETAIL_LIMIT,periodSeconds=METEOR_SWARM_PERIOD_SECONDS,legacyVariants=false}={}){
 if(!Array.isArray(tracks)||tracks.length>METEOR_SWARM_LIMIT||!Number.isInteger(detailLimit)||detailLimit<0||detailLimit>METEOR_DETAIL_LIMIT||!Number.isFinite(periodSeconds)||periodSeconds<=0)throw RangeError('Invalid meteor swarm configuration');
 tracks.forEach(validateTrack);
 // Copy caller arrays so a live object's layout cannot change underneath it.
 const particles=tracks.map(t=>({...t,start:[...t.start],end:[...t.end],rotation:[...t.rotation],spin:[...t.spin]}));
 const root=new THREE.Group();root.name='Meteor Swarm';
 const bindings=particles.map(()=>[]),owned=[],meshes=[];
 const detailed=new Map(),proxy=[];
 let elapsed=0,disposed=false,detailCount=0,originalDetailCount=0,sharedTexturedCount=0;
 function batch(geometry,material,indices,transform){
  const mesh=new THREE.InstancedMesh(geometry,material,indices.length);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // Bounds are determined by animated tracks, not the source rock at origin.
  mesh.frustumCulled=false;root.add(mesh);meshes.push(mesh);
  indices.forEach((index,slot)=>bindings[index].push({mesh,slot,transform}));
 }
 function dispose(){
  if(disposed)return;disposed=true;
  for(const mesh of meshes)mesh.dispose();
  for(const r of owned)r.dispose();
  root.clear();root.removeFromParent();
 }
 const dummy=new THREE.Object3D(),matrix=new THREE.Matrix4();
 function draw(){
  for(let i=0;i<particles.length;i++){
   const t=sampleMeteorTrack(particles[i],elapsed,periodSeconds);
   dummy.position.fromArray(t.position);dummy.rotation.set(...t.rotation);dummy.scale.setScalar(t.scale);dummy.updateMatrix();
   for(const b of bindings[i])b.mesh.setMatrixAt(b.slot,matrix.multiplyMatrices(dummy.matrix,b.transform));
  }
  for(const mesh of meshes)mesh.instanceMatrix.needsUpdate=true;
 }
 try{
  if(source)source.updateWorldMatrix(true,true);
  const inverse=source?source.matrixWorld.clone().invert():new THREE.Matrix4();
  const variants=new Map();
  if(source)for(const scene of legacyVariants?Array.from({length:SCENES},(_,i)=>i):[METEOR_SOURCE_MODEL.scene]){
   const model=source.children[scene],parts=[];
   model?.traverse(m=>{if(m.isMesh&&!m.isSkinnedMesh&&!m.isInstancedMesh&&m.geometry&&m.material)parts.push({geometry:m.geometry,material:m.material,transform:new THREE.Matrix4().multiplyMatrices(inverse,m.matrixWorld)});});
   if(parts.length)variants.set(scene,parts);
  }
  if(!legacyVariants){
   // Live renderer and standalone preview: exactly one textured source
   // mesh for every retained track. No detailed subset or variant lottery.
   // Fall back as a complete swarm if that source is unavailable.
   const parts=variants.get(METEOR_SOURCE_MODEL.scene),indices=particles.map((_,i)=>i);
   if(parts?.length===1&&indices.length){
    detailed.set(METEOR_SOURCE_MODEL.scene,indices);detailCount=sharedTexturedCount=indices.length;
   }else proxy.push(...indices);
  }else{
   // Diagnostic baseline only. Preserve the historical ten-variant path
   // to measure the new single-source renderer on a matched workload.
  // Allocate detail across available variants, then sample each variant's
  // tracks evenly. A fixed stride through a repeating scene sequence could
  // otherwise favour only two shapes at the 600-rock budget.
  const candidates=new Map();
  particles.forEach((t,i)=>{if(variants.has(t.scene)){if(!candidates.has(t.scene))candidates.set(t.scene,[]);candidates.get(t.scene).push(i);}});
  const counts=new Map([...candidates.keys()].map(scene=>[scene,0]));
  let remaining=Math.min(detailLimit,particles.length);
  while(remaining>0){
   let allocated=false;
   for(const [scene,indices] of candidates){
    if(remaining===0)break;
    if(counts.get(scene)>=indices.length)continue;
    counts.set(scene,counts.get(scene)+1);remaining--;allocated=true;
   }
   if(!allocated)break;
  }
  const picks=new Set();
  for(const [scene,indices] of candidates){
   const n=counts.get(scene);
   for(let i=0;i<n;i++)picks.add(indices[Math.floor((i+.5)*indices.length/n)]);
  }
  particles.forEach((t,i)=>{
   if(picks.has(i)&&variants.has(t.scene)){if(!detailed.has(t.scene))detailed.set(t.scene,[]);detailed.get(t.scene).push(i);detailCount++;originalDetailCount++;}
   else proxy.push(i);
  });
  }
  for(const [scene,indices] of detailed)for(const part of variants.get(scene))batch(part.geometry,part.material,indices,part.transform);
  if(proxy.length){
   const geometry=rockProxyGeometry(),material=new THREE.MeshStandardMaterial({color:0x827f78,roughness:.9,metalness:.08,flatShading:true});
   owned.push(geometry,material);batch(geometry,material,proxy,new THREE.Matrix4());
  }
  draw();
 }catch(error){dispose();throw error;}
 return {root,periodSeconds,rockCount:particles.length,detailCount,originalDetailCount,sharedTexturedCount,sourceScenes:[...detailed.keys()],batchCount:meshes.length,proxyCount:proxy.length,
  update(dt){if(disposed||!Number.isFinite(dt)||dt<0)return;elapsed=(elapsed+dt%periodSeconds)%periodSeconds;draw();},
  dispose};
}
