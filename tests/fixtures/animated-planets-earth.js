import * as THREE from 'three';
import {createEarthRenderPass,markEarthRenderLayer,markPlanetRenderLayer,correctEarthAtmosphere} from '../../src/earth-render-profile.js';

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

 // Both profiles must render together, not merely report successful loads.
 // Orbit through the original fixed-key night side and compare Theia's
 // actual readback with and without Earth in the same framebuffer.
export function checkTwoPlanetPass(){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true});
 renderer.setSize(128,96);renderer.setClearColor(0,0);
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-4,4,3,-3,.1,40);
 const geometry=new THREE.SphereGeometry(1,48,32);
 const earth=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0x79945e,roughness:1}));earth.position.x=-1.6;markEarthRenderLayer(earth);scene.add(earth);
 const ice=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0x3c91b9,roughness:1}));ice.position.x=1.6;markPlanetRenderLayer(ice,'theia');scene.add(ice);
 const shell=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({name:'Atmosphere.002',color:0x2266cc,alphaTest:.057}));shell.scale.setScalar(1.03);earth.add(shell);markEarthRenderLayer(shell);
 const sourceShellMaterial=shell.material,owned=correctEarthAtmosphere(earth);
 const pass=createEarthRenderPass(renderer,scene,camera);
 function pixel(object){
  const uv=object.getWorldPosition(new THREE.Vector3()).project(camera),a=new Uint8Array(4);
  renderer.getContext().readPixels(Math.floor((uv.x+1)*64),Math.floor((uv.y+1)*48),1,1,renderer.getContext().RGBA,renderer.getContext().UNSIGNED_BYTE,a);return [...a];
 }
 const samples=[];
 try{
  for(const z of [10,-10]){
   camera.position.set(0,0,z);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
   pass.render({earth:true,theia:true});const both={earth:pixel(earth),ice:pixel(ice)};
   pass.render({earth:false,theia:true});const iceOnly=pixel(ice);
   samples.push({both,iceOnly});
  }
  return {samples,error:renderer.getContext().getError(),mask:camera.layers.mask};
 }finally{pass.dispose();for(const m of owned)m.dispose();geometry.dispose();earth.material.dispose();ice.material.dispose();sourceShellMaterial.dispose();renderer.dispose();}
}
