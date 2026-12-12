import * as THREE from 'three';
import {createEarthRenderPass,markEarthRenderLayer} from '../../src/earth-render-profile.js';

// A synthetic WebGL depth/colour check independent of the actual GLB.
export function checkEarthPass(){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true});
 renderer.setSize(64,64);renderer.setClearColor(0,0);
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,20);camera.position.z=5;camera.lookAt(0,0,0);
 const g=new THREE.PlaneGeometry(1,1),earthMaterial=new THREE.MeshBasicMaterial({color:0x3070d0}),frontMaterial=new THREE.MeshBasicMaterial({color:0xff2200}),backMaterial=new THREE.MeshBasicMaterial({color:0x00ff00});
 const earth=new THREE.Mesh(g,earthMaterial);earth.scale.set(2,2,1);markEarthRenderLayer(earth);scene.add(earth);
 const front=new THREE.Mesh(g,frontMaterial);front.position.set(.5,0,1);scene.add(front);
 const back=new THREE.Mesh(g,backMaterial);back.position.set(-.5,0,-1);scene.add(back);
 const pass=createEarthRenderPass(renderer,scene,camera);
 const pixel=(x,y)=>{const a=new Uint8Array(4),gl=renderer.getContext();gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);return [...a];};
 try{
  pass.render(false);const baseline={front:pixel(40,32),back:pixel(24,32)};
  pass.render(true);const processed={front:pixel(40,32),back:pixel(24,32),outside:pixel(2,2)};
  pass.render(false);const restored={front:pixel(40,32),back:pixel(24,32)};
  return {baseline,processed,restored,error:renderer.getContext().getError(),mask:camera.layers.mask};
 }finally{pass.dispose();g.dispose();earthMaterial.dispose();frontMaterial.dispose();backMaterial.dispose();renderer.dispose();}
}
