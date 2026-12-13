import * as THREE from 'three';
import {DUST_PERIOD_SECONDS} from '../shared/terrain-dust.mjs';

// World-space particle centres with camera-facing quads: unlike GL_POINTS,
// their apparent size tracks the orthographic tactical camera's zoom.
const vertexShader=`
 attribute vec3 aCentre;
 attribute float aSize;
 attribute float aPhase;
 attribute float aTint;
 attribute float aDrift;
 uniform float uCycle;
 varying vec2 vUv;
 varying float vPhase;
 varying float vTint;
 void main(){
  vUv=uv;vPhase=aPhase;vTint=aTint;
  float t=uCycle+aPhase;
  vec3 p=aCentre+vec3(sin(t)*aDrift,cos(2.0*t)*0.35,cos(t)*aDrift);
  vec4 view=modelViewMatrix*vec4(p,1.0);
  float a=aPhase+0.12*sin(t);
  vec2 corner=position.xy*aSize;
  view.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*corner;
  gl_Position=projectionMatrix*view;
 }
`;
const fragmentShader=`
 uniform vec3 uColour;
 uniform float uCycle;
 uniform float uHaze;
 uniform float uOpacity;
 varying vec2 vUv;
 varying float vPhase;
 varying float vTint;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
 }
 void main(){
  vec2 p=2.0*vUv-1.0;
  float r=length(p);
  float edge=1.0-smoothstep(0.18,1.0,r);
  float alpha;
  if(uHaze>0.5){
   vec2 q=p*3.1+vec2(vPhase*3.0,vPhase)+0.22*vec2(sin(uCycle+vPhase),cos(uCycle+vPhase));
   float n=0.62*noise(q)+0.28*noise(q*2.2)+0.10*noise(q*5.1);
   alpha=edge*edge*mix(0.22,1.0,n)*uOpacity;
  }else{
   alpha=(1.0-smoothstep(0.0,1.0,r))*uOpacity;
  }
  if(alpha<0.002)discard;
  gl_FragColor=vec4(uColour*mix(0.68,1.22,vTint),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`;
function batch(items,haze,colour,opacity,name){
 const geometry=new THREE.InstancedBufferGeometry();
 const plane=new THREE.PlaneGeometry(1,1);
 geometry.copy(plane);plane.dispose();
 const centres=new Float32Array(items.length*3),sizes=[],phases=[],tints=[],drifts=[];
 items.forEach((p,i)=>{centres.set([p.x,p.y,p.z],i*3);sizes.push(p.size);phases.push(p.phase);tints.push(p.tint);drifts.push(p.drift);});
 geometry.setAttribute('aCentre',new THREE.InstancedBufferAttribute(centres,3));
 for(const [name,values] of [['aSize',sizes],['aPhase',phases],['aTint',tints],['aDrift',drifts]])geometry.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(values),1));
 geometry.instanceCount=items.length;
 const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:{
  uColour:{value:new THREE.Color(colour)},uCycle:{value:0},uHaze:{value:haze?1:0},uOpacity:{value:opacity}
 },transparent:true,depthWrite:false,depthTest:true,blending:THREE.NormalBlending});
 const mesh=new THREE.Mesh(geometry,material);
 // The base quad's bounding sphere does not include the per-instance centres.
 // The board cap bounds the draw even when the camera zooms out.
 mesh.frustumCulled=false;mesh.renderOrder=haze?-.2:-.1;mesh.name=name+(haze?' Wisps':' Grains');
 return mesh;
}
export function createDustCloudObject(plan,{colour=0xb78b63,hazeOpacity=.115,grainOpacity=.38,name='Dust Cloud'}={}){
 const root=new THREE.Group();root.name=name;
 if(plan.wisps.length)root.add(batch(plan.wisps,true,colour,hazeOpacity,name));
 if(plan.grains.length)root.add(batch(plan.grains,false,colour,grainOpacity,name));
 let elapsed=0,disposed=false;
 return {root,periodSeconds:DUST_PERIOD_SECONDS,
  update(dt){if(disposed||!Number.isFinite(dt)||dt<0)return;elapsed=(elapsed+dt)%DUST_PERIOD_SECONDS;
   for(const mesh of root.children)mesh.material.uniforms.uCycle.value=elapsed/DUST_PERIOD_SECONDS*Math.PI*2;},
  dispose(){if(disposed)return;disposed=true;for(const mesh of root.children){mesh.geometry.dispose();mesh.material.dispose();}root.clear();}
 };
}

// Visual only: never infer hidden unit positions from the cloud or its opacity.
export function createDarkMatterCloudObject(plan){return createDustCloudObject(plan,{colour:0x51445f,hazeOpacity:.34,grainOpacity:.16,name:'Dark Matter Cloud'});}
