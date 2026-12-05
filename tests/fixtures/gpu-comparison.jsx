import * as THREE from 'three';
import {loadModelAsset} from '../../src/model-loaders.js';
import {createKtx2Loader} from '../../src/ktx2-support.js';
import {disposeModelResources} from '../../src/model-lease-cache.mjs';
const renderer=new THREE.WebGLRenderer({antialias:false,alpha:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(256,256);renderer.setClearColor(0x000000,0);
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,1000);
scene.add(new THREE.AmbientLight(0xffffff,2));const light=new THREE.DirectionalLight(0xffffff,2.5);light.position.set(3,6,4);scene.add(light);
const context=renderer.getContext();
function render(object,centre,extent,axis){
 scene.add(object);camera.left=-extent*.7;camera.right=extent*.7;camera.top=extent*.7;camera.bottom=-extent*.7;
 camera.near=extent*.01;camera.far=extent*10;camera.position.copy(centre).add(new THREE.Vector3(...axis).normalize().multiplyScalar(extent*3));camera.lookAt(centre);camera.updateProjectionMatrix();renderer.render(scene,camera);
 const pixels=new Uint8Array(256*256*4);context.readPixels(0,0,256,256,context.RGBA,context.UNSIGNED_BYTE,pixels);
 const png=renderer.domElement.toDataURL('image/png');scene.remove(object);return {pixels,png};
}
function compare(a,b){
 let union=0,intersection=0,colour=0;
 for(let i=0;i<a.length;i+=4){const x=a[i+3]>127,y=b[i+3]>127;if(x||y)union++;if(x&&y){intersection++;for(let j=0;j<3;j++)colour+=Math.abs(a[i+j]-b[i+j]);}}
 if(!union||!intersection)throw Error('Blank model render');
 return {silhouetteIoU:intersection/union,meanRgbDifference:colour/(intersection*3*255),foregroundPixels:union};
}
function textureFootprint(object){
 const seen=new Set(),rows=[];
 object.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material])for(const t of Object.values(m??{})){
  if(!t?.isTexture||seen.has(t.uuid))continue;seen.add(t.uuid);
  const image=t.source?.data??t.image,w=image?.width??0,h=image?.height??0;
  const mipBytes=t.mipmaps?.reduce((n,m)=>n+(m.data?.byteLength??0),0)??0;
  rows.push({width:w,height:h,format:t.format,compressed:!!t.isCompressedTexture,mipBytes,rgbaEstimate:Math.round(w*h*4*(t.generateMipmaps?4/3:1))});
 }});
 return rows;
}
window.compareGpu=async(source,candidate,kind)=>{
 const decoder=kind==='texture'||kind==='combined'?createKtx2Loader(renderer):null;
 let original,reduced;
 try{
 original=await loadModelAsset({url:source,format:'glb-gzip'});
 reduced=await loadModelAsset({url:candidate,format:'glb-gzip',ktx2Loader:decoder});
 original.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(original),centre=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3()),extent=Math.max(size.x,size.y,size.z);
 const views=[[1,1,1],[0,1,.001],[-1,.35,1]].map(axis=>{const a=render(original,centre,extent,axis),b=render(reduced,centre,extent,axis);return {...compare(a.pixels,b.pixels),originalPng:a.png,candidatePng:b.png};});
 return {views,sourceTextures:textureFootprint(original),candidateTextures:textureFootprint(reduced),gpu:renderer.getContext().getParameter(renderer.getContext().RENDERER)};
 }finally{if(original)disposeModelResources(original);if(reduced)disposeModelResources(reduced);decoder?.dispose();}
};
