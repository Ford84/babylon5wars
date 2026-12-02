import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
const cache=new Map();
export function loadModelAsset({url,format}){
 const key=format+':'+url;
 if(!url)return Promise.reject(new Error('Missing model URL'));
 if(!cache.has(key))cache.set(key,(async()=>{
  if(format==='stl')return new STLLoader().loadAsync(url);
  if(format==='glb')return (await new GLTFLoader().loadAsync(url)).scene;
  if(format==='glb-gzip'){
   const response=await fetch(url);if(!response.ok)throw new Error('Model unavailable: '+url);
   const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   return (await new GLTFLoader().parseAsync(bytes,'')).scene;
  }
  throw new Error('Unsupported model format: '+format);
 })().catch(error=>{cache.delete(key);throw error;}));
 return cache.get(key);
}
