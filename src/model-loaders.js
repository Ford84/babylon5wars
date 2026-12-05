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
   // Serve stored gzip files either as raw gzip or via HTTP content-encoding.
   const absolute=new URL(url,location.origin).href;
   let response;try{response=await fetch(absolute);}catch(error){throw new Error('Model fetch failed: '+absolute+' ('+error.message+')',{cause:error});}
   if(!response.ok)throw new Error('Model unavailable: '+absolute+' HTTP '+response.status);
   let bytes=await response.arrayBuffer();const magic=new Uint8Array(bytes,0,Math.min(4,bytes.byteLength));
   if(magic[0]===0x1f&&magic[1]===0x8b)bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   const header=new Uint8Array(bytes,0,Math.min(4,bytes.byteLength));if(header.join(',')!=='103,108,84,70')throw new Error('Invalid GLB payload: '+absolute);
   return (await new GLTFLoader().parseAsync(bytes,new URL('.',absolute).href)).scene;
  }
  throw new Error('Unsupported model format: '+format);
 })().catch(error=>{cache.delete(key);throw error;}));
 return cache.get(key);
}
