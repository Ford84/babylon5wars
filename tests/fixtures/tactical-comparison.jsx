import * as THREE from 'three';
import {loadModelAsset} from '../../src/model-loaders.js';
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
window.compareTactical=async(source,candidate)=>{
 const original=await loadModelAsset({url:source,format:'glb-gzip'}),reduced=await loadModelAsset({url:candidate,format:'glb-gzip'});
 original.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(original),centre=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3()),extent=Math.max(size.x,size.y,size.z);
 return [[1,1,1],[0,1,.001],[-1,.35,1]].map(axis=>{const a=render(original,centre,extent,axis),b=render(reduced,centre,extent,axis);return {...compare(a.pixels,b.pixels),originalPng:a.png,candidatePng:b.png};});
};
