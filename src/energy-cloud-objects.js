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
 return clouds('Nebula Volume',plan.wisps,[0x8863be,0x438fae],.16);
}
const vertexShader=`
 attribute vec3 aTiming;
 uniform float uCycle;
 varying float vFlash;
 void main(){
  float age=fract(aTiming.x+uCycle*aTiming.y);
  float pulse=smoothstep(0.,.012,age)*(1.-smoothstep(aTiming.z*.35,aTiming.z,age));
  vFlash=pulse*(.78+.22*sin(age*340.));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fragmentShader=`
 uniform vec3 uColour;
 varying float vFlash;
 void main(){
  if(vFlash<.01)discard;
  gl_FragColor=vec4(uColour,vFlash*.82);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
export function createElectromagneticStormObject(plan){
 const haze=clouds('Storm Ionised Haze',plan.wisps,[0x385b9e,0x7060af],.115),root=new THREE.Group();
 root.name='Electromagnetic Storm Volume';root.add(haze.root);
 // All arcs in a single draw, with a deterministic phase and flash window.
 // Actual strikes/damage remain server events; these are ambient flashes.
 const positions=[],timing=[];
 for(const arc of plan.arcs)for(let i=1;i<arc.points.length;i++){
  positions.push(...arc.points[i-1],...arc.points[i]);
  for(let j=0;j<2;j++)timing.push(arc.phase,arc.cycles,arc.duration);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('aTiming',new THREE.Float32BufferAttribute(timing,3));
 const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:{uCycle:{value:0},uColour:{value:new THREE.Color(0xaedaff)}},transparent:true,depthTest:true,depthWrite:false,blending:THREE.AdditiveBlending});
 const bolts=new THREE.LineSegments(geometry,material);bolts.name='Ambient Lightning';bolts.frustumCulled=false;bolts.renderOrder=.4;root.add(bolts);
 let elapsed=0,disposed=false;
 return {root,periodSeconds:STORM_PERIOD_SECONDS,update(dt){if(disposed||!Number.isFinite(dt)||dt<0)return;haze.update(dt);elapsed=(elapsed+dt%STORM_PERIOD_SECONDS)%STORM_PERIOD_SECONDS;material.uniforms.uCycle.value=elapsed/STORM_PERIOD_SECONDS;},dispose(){if(disposed)return;disposed=true;haze.dispose();geometry.dispose();material.dispose();root.clear();root.removeFromParent();}};
}
