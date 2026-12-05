import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {assetManifest,validateAssetBytes} from './audit-assets.mjs';
const root=fileURLToPath(new URL('../public/',import.meta.url));
export function profileModel(bytes,format){
 validateAssetBytes(bytes,format);
 const data=format==='glb-gzip'?gunzipSync(bytes):bytes;
 const base={storedBytes:bytes.length,decodedBytes:data.length};
 if(format==='stl'){
  const binary=data.length>=84&&84+50*data.readUInt32LE(80)===data.length;
  return {...base,triangles:binary?data.readUInt32LE(80):(data.toString('utf8').match(/\bfacet\s+normal\b/gi)||[]).length};
 }
 if(!['glb','glb-gzip'].includes(format))throw Error('Not a model format');
 const jsonLength=data.readUInt32LE(12);
 if(data.readUInt32LE(16)!==0x4e4f534a||20+jsonLength>data.length)throw Error('Invalid GLB JSON chunk');
 const g=JSON.parse(data.toString('utf8',20,20+jsonLength).replace(/\u0000+$/,''));
 let triangles=0,primitives=0;
 for(const mesh of g.meshes??[])for(const p of mesh.primitives??[]){
  primitives++;
  const n=g.accessors?.[p.indices??p.attributes?.POSITION]?.count??0;
  const mode=p.mode??4;
  triangles+=mode===4?Math.floor(n/3):mode===5||mode===6?Math.max(0,n-2):0;
 }
 return {...base,triangles,primitives,meshes:g.meshes?.length??0,materials:g.materials?.length??0,textures:g.textures?.length??0,embeddedImageBytes:(g.images??[]).reduce((n,i)=>n+(g.bufferViews?.[i.bufferView]?.byteLength??0),0)};
}
export async function profileModels(){
 const result=[];
 for(const a of assetManifest().filter(a=>['glb','glb-gzip','stl'].includes(a.format))){
  if(typeof a.url!=='string'||!a.url.startsWith('/')||a.url.includes('..')||a.url.includes('\\'))throw Error('Invalid model path');
  result.push({url:a.url,format:a.format,...profileModel(await readFile(resolve(root,'.'+a.url)),a.format)});
 }
 return result.sort((a,b)=>b.storedBytes-a.storedBytes||a.url.localeCompare(b.url));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const profiles=await profileModels();
 if(process.argv.includes('--json'))console.log(JSON.stringify(profiles,null,2));
 else console.table(profiles);
}
