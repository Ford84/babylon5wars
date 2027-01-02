import {Group} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import {createAssetLeaseCache,disposeModelResources} from './model-lease-cache.mjs';
// HTTP servers may serve .glb.gz as an opaque gzip file or as a GLB with
// Content-Encoding: gzip. Fetch automatically decodes the latter.
// Inspect the actual bytes, never the URL or Content-Encoding alone.
export async function decodeCompressedGlb(response){
 let bytes=await response.arrayBuffer();
 const isGlb=b=>{const v=new Uint8Array(b);return v.length>=12&&v[0]===0x67&&v[1]===0x6c&&v[2]===0x54&&v[3]===0x46;};
 const v=new Uint8Array(bytes);
 if(v[0]===0x1f&&v[1]===0x8b){
  bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 }
 if(!isGlb(bytes))throw new Error('Invalid GLB model payload');
 return bytes;
}
// The raw loader is for short-lived inspection tools. Scene consumers must acquire a lease.
// Hold every scene in a single lease, sharing decoded geometry/materials and
// disposing all resources together. Ordinary ship assets still use scene zero/default.
export function selectModelScene(gltf,sceneLibrary=false){
 if(!sceneLibrary){gltf.scene.animations=gltf.animations??[];return gltf.scene;}
 if(!Array.isArray(gltf.scenes)||!gltf.scenes.length)throw Error('Empty model scene library');
 const group=new Group();group.add(...gltf.scenes);return group;
}
export async function loadModelAsset({url,format,ktx2Loader,sceneLibrary=false}){
 const gltfLoader=()=>{const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);if(ktx2Loader)loader.setKTX2Loader(ktx2Loader);return loader;};
 if(!url)throw new Error('Missing model URL');
 if(format==='stl')return new STLLoader().loadAsync(url);
 if(format==='glb')return selectModelScene(await gltfLoader().loadAsync(url),sceneLibrary);
 if(format==='glb-gzip'){
  const absolute=new URL(url,location.origin).href;
  let response;try{response=await fetch(absolute);}catch(error){throw new Error('Model fetch failed: '+absolute+' ('+error.message+')',{cause:error});}
  if(!response.ok)throw new Error('Model unavailable: '+absolute+' HTTP '+response.status);
  const bytes=await decodeCompressedGlb(response);
  return selectModelScene(await gltfLoader().parseAsync(bytes,new URL('.',absolute).href),sceneLibrary);
 }
 throw new Error('Unsupported model format: '+format);
}
const cache=createAssetLeaseCache(loadModelAsset,disposeModelResources);
const decoderScopes=new WeakMap();let nextScope=0;
export function acquireModelAsset(model){
 const hull=acquireSingle(model);
 if(!model.deckFighter)return hull;
 const delta=acquireSingle(model.deckFighter);
 const ready=Promise.all([hull.ready,delta.ready]).then(([source,fighter])=>{
  const root=source.clone(true),dock=root.getObjectByName('Dock_01');
  const template=fighter.getObjectByProperty('isMesh',true)?.clone();
  if(!dock||!template)throw Error('Missing carrier berths or Delta V geometry');
  template.name='RaiderTemplate';
  template.visible=false;
  dock.parent.add(template);
  return root;
 });
 return {ready,release(){delta.release();hull.release();}};
}
function acquireSingle(model){
 const decoder=model.ktx2Loader;
 if(decoder&&!decoderScopes.has(decoder))decoderScopes.set(decoder,++nextScope);
 return cache.acquire(model.format+':'+model.url+(model.sceneLibrary?':scenes':'')+(decoder?':decoder-'+decoderScopes.get(decoder):''),model);
}
export function modelCacheStats(){return cache.stats();}

export function modelCacheAudit(){return cache.audit();}
