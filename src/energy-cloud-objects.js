import * as THREE from 'three';
import {createDustCloudObject} from './dust-cloud-object.js';
import {STORM_PERIOD_SECONDS} from '../shared/terrain-energy-clouds.mjs';
function clouds(name,wisps,palette,opacity){
 const root=new THREE.Group(),parts=[];root.name=name;
 for(let i=0;i<palette.length;i++){
  const items=wisps.filter(w=>w.band===i);if(!items.length)continue;
  const cloud=createDustCloudObject({wisps:items,grains:[]},{name:name+' '+i,colour:palette[i],hazeOpacity:opacity});
  root.add(cloud.root);parts.push(cloud);
 }
 return {root,update(dt){parts.forEach(p=>p.update(dt));},dispose(){parts.forEach(p=>p.dispose());root.clear();root.removeFromParent();}};
}
export function createNebulaObject(plan){
 // Diffuse violet/rose and blue gas, with no opaque dust grains.
 return clouds('Nebula Volume',plan.wisps,[0xb58bf2,0x65c4ed],.49);
}
const vertexShader=`
 attribute vec3 aTiming;
 attribute vec3 aTangent;
 attribute float aSide;
 uniform float uCycle;
 uniform float uWidth;
 varying float vFlash;
 varying float vAcross;
 void main(){
  float age=fract(aTiming.x+uCycle*aTiming.y);
  float pulse=smoothstep(0.,.012,age)*(1.-smoothstep(aTiming.z*.35,aTiming.z,age));
  vFlash=.13+pulse*(.78+.09*sin(age*340.));
  vec4 view=modelViewMatrix*vec4(position,1.);
  vec2 tangent=(modelViewMatrix*vec4(aTangent,0.)).xy;
  float len=length(tangent);
  vec2 across=len>.001?vec2(-tangent.y,tangent.x)/len:vec2(1.,0.);
  view.xy+=across*aSide*uWidth*.5;
  vAcross=aSide;
  gl_Position=projectionMatrix*view;
 }`;
const fragmentShader=`
 uniform vec3 uColour;
 varying float vFlash;
 varying float vAcross;
 void main(){
  float distance=abs(vAcross);
  float glow=1.-smoothstep(.30,1.,distance);
  float core=1.-smoothstep(.18,.42,distance);
  float alpha=(.40*glow+.60*core)*vFlash;
  if(alpha<.005)discard;
  gl_FragColor=vec4(mix(uColour,vec3(.82,.94,1.),core),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
export function createElectromagneticStormObject(plan){
 const haze=clouds('Storm Ionised Haze',plan.wisps,[0x547ad7,0x9a80e5],.30),root=new THREE.Group();
 root.name='Electromagnetic Storm Volume';root.add(haze.root);
 // Camera-facing indexed ribbons have real world-space width on all WebGL
 // implementations. Two vertices per bend share a join; core and glow use
 // one draw. Ambient visuals do not represent actual damage strikes.
 const positions=[],timing=[],tangents=[],sides=[],indices=[];
 for(const arc of plan.arcs){
  const base=positions.length/3;
  for(let i=0;i<arc.points.length;i++){
   const point=arc.points[i],before=arc.points[Math.max(0,i-1)],after=arc.points[Math.min(arc.points.length-1,i+1)];
   const tangent=after.map((v,j)=>v-before[j]);
   for(const side of [-1,1]){
    positions.push(...point);timing.push(arc.phase,arc.cycles,arc.duration);
    tangents.push(...tangent);sides.push(side);
   }
   if(i){const a=base+2*(i-1),b=a+2;indices.push(a,a+1,b,a+1,b+1,b);}
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('aTiming',new THREE.Float32BufferAttribute(timing,3));
 geometry.setAttribute('aTangent',new THREE.Float32BufferAttribute(tangents,3));
 geometry.setAttribute('aSide',new THREE.Float32BufferAttribute(sides,1));
 geometry.setIndex(indices);
 const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:{uCycle:{value:0},uWidth:{value:3.6},uColour:{value:new THREE.Color(0x65abff)}},transparent:true,depthTest:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,blending:THREE.AdditiveBlending});
 const bolts=new THREE.Mesh(geometry,material);bolts.name='Ambient Lightning';bolts.frustumCulled=false;bolts.renderOrder=.4;root.add(bolts);
 let elapsed=0,disposed=false;
 return {root,periodSeconds:STORM_PERIOD_SECONDS,update(dt){if(disposed||!Number.isFinite(dt)||dt<0)return;haze.update(dt);elapsed=(elapsed+dt%STORM_PERIOD_SECONDS)%STORM_PERIOD_SECONDS;material.uniforms.uCycle.value=elapsed/STORM_PERIOD_SECONDS;},dispose(){if(disposed)return;disposed=true;haze.dispose();geometry.dispose();material.dispose();root.clear();root.removeFromParent();}};
}
