import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
const cache=new Map();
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
   const bytes=await decodeCompressedGlb(response);
   return (await new GLTFLoader().parseAsync(bytes,new URL('.',absolute).href)).scene;
  }
  throw new Error('Unsupported model format: '+format);
 })().catch(error=>{cache.delete(key);throw error;}));
 return cache.get(key);
}
