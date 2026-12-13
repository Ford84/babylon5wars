import * as THREE from 'three';
import {RAPIDS_PERIOD_SECONDS} from '../shared/terrain-hyperspace-rapids.mjs';
// Real three-dimensional strips, not camera-facing sprites. Moving highlights
// and tapering crests travel in +aDirection. All phase cycles are integers so
// the shader loops without a discontinuity. World-space distance and shared
// lane parameters preserve continuity where adjacent chunks meet.
const vertexShader=`
 attribute vec3 aOrigin;
 attribute vec4 aShape;
 attribute vec4 aFlow;
 attribute vec2 aEnds;
 uniform float uCycle;
 varying vec2 vUv;
 varying float vAlong;
 varying float vPhase;
 varying float vIntensity;
 varying float vCycles;
 varying float vEdge;
 void main(){
  vec2 d=aShape.xy;
  float along=position.x*aShape.z;
  vec2 horizontal=aOrigin.xz+d*along;
  float spatial=dot(horizontal,d);
  float phase=spatial*.22+aFlow.x-uCycle*6.28318530718*aFlow.y;
  float side=position.y*aShape.w;
  float bend=sin(phase)*aFlow.w;
  horizontal+=vec2(-d.y,d.x)*(side+bend);
  float height=aOrigin.y+sin(spatial*.11+aFlow.x-uCycle*6.28318530718*2.)*.75+position.y*.8;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(horizontal.x,height,horizontal.y,1.);
  vUv=uv;vAlong=spatial;vPhase=aFlow.x;vIntensity=aFlow.z;vCycles=aFlow.y;
  vEdge=mix(1.,smoothstep(0.,min(.3,5./aShape.z),uv.x),aEnds.x)*mix(1.,smoothstep(0.,min(.3,5./aShape.z),1.-uv.x),aEnds.y);
 }`;
const fragmentShader=`
 uniform float uCycle;
 varying vec2 vUv;
 varying float vAlong;
 varying float vPhase;
 varying float vIntensity;
 varying float vCycles;
 varying float vEdge;
 void main(){
  float phase=fract(vAlong*.065+vPhase*.15915494-uCycle*vCycles);
  float crest=smoothstep(.18,.72,phase)*(1.-smoothstep(.72,.96,phase));
  float across=abs(vUv.y*2.-1.);
  float width=mix(.35,.92,crest);
  float alpha=(1.-smoothstep(width*.35,width,across))*(.22+.78*crest)*vIntensity*vEdge;
  if(alpha<.008)discard;
  vec3 colour=mix(vec3(.38,.025,.20),vec3(1.,.12,.23),crest);
  gl_FragColor=vec4(colour,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
export function createHyperspaceRapidsObject(plan){
 const root=new THREE.Group();root.name='Hyperspace Rapids';
 const base=new THREE.PlaneGeometry(1,1,32,1),geometry=new THREE.InstancedBufferGeometry();geometry.copy(base);base.dispose();
 const origins=[],shapes=[],flows=[],ends=[];
 for(const t of plan.tracks){origins.push(t.x,t.y,t.z);shapes.push(t.dx,t.dz,t.length,t.width);flows.push(t.phase,t.cycles,t.intensity,t.turbulence);ends.push(t.head?1:0,t.tail?1:0);}
 for(const [name,values,size] of [['aOrigin',origins,3],['aShape',shapes,4],['aFlow',flows,4],['aEnds',ends,2]])geometry.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(values),size));
 geometry.instanceCount=plan.tracks.length;
 const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:{uCycle:{value:0}},transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,forceSinglePass:true});
 const mesh=new THREE.Mesh(geometry,material);mesh.name='Directional Rapids Ribbons';mesh.frustumCulled=false;mesh.renderOrder=.45;root.add(mesh);
 let elapsed=0,disposed=false;
 return {root,periodSeconds:RAPIDS_PERIOD_SECONDS,update(dt){if(disposed||!Number.isFinite(dt)||dt<0)return;elapsed=(elapsed+dt%RAPIDS_PERIOD_SECONDS)%RAPIDS_PERIOD_SECONDS;material.uniforms.uCycle.value=elapsed/RAPIDS_PERIOD_SECONDS;},dispose(){if(disposed)return;disposed=true;geometry.dispose();material.dispose();root.clear();root.removeFromParent();}};
}
