import * as THREE from 'three';
import {GRAVITY_FLOW_PERIOD} from '../shared/terrain-gravity-flow.mjs';
// One instanced draw; tracks stay inside each affected hex, including when
// fields overlap. The tapered heads make direction visible without arrows
// attached to the ships or exposing their heading or position.
const vertexShader=`
 attribute vec3 aOrigin;
 attribute vec2 aDirection;
 attribute vec4 aFlow;
 uniform float uCycle;
 uniform float uWidth;
 uniform float uLengthScale;
 varying vec2 vUv;
 varying float vAlpha;
 void main(){
  float f=fract(aFlow.x+uCycle*aFlow.y);
  float envelope=smoothstep(0.,.16,f)*(1.-smoothstep(.82,1.,f));
  vec3 d=vec3(aDirection.x,0.,aDirection.y);
  vec3 centre=aOrigin+d*(f*11.-5.5);
  vec4 view=modelViewMatrix*vec4(centre,1.);
  vec3 viewDir=(modelViewMatrix*vec4(d,0.)).xyz;
  vec2 projected=viewDir.xy;
  // A near end-on stream collapses naturally rather than changing direction.
  float len=length(projected);
  vec2 along=projected/max(.001,len);
  vec2 across=vec2(-along.y,along.x);
  view.xy+=along*position.x*aFlow.w*uLengthScale*len+across*position.y*uWidth;
  gl_Position=projectionMatrix*view;
  vUv=uv;
  vAlpha=envelope*min(1.,aFlow.z*1.5)*smoothstep(.02,.25,len);
 }`;
const fragmentShader=`
 varying vec2 vUv;
 varying float vAlpha;
 void main(){
  float across=abs(vUv.y*2.-1.);
  float taper=mix(.35,1.,smoothstep(0.,.82,vUv.x));
  float alpha=(1.-smoothstep(taper*.55,taper,across))*smoothstep(0.,.45,vUv.x)*vAlpha;
  alpha*=1.-smoothstep(.94,1.,vUv.x);
  if(alpha<.005)discard;
  gl_FragColor=vec4(mix(vec3(.85,.42,.10),vec3(1.,.90,.52),vUv.x),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
export function createGravityFlowObject(plan){
 const root=new THREE.Group();root.name='Gravity Well Flow';
 const geometry=new THREE.InstancedBufferGeometry(),quad=new THREE.PlaneGeometry(1,1);
 geometry.copy(quad);quad.dispose();
 const origins=[],directions=[],flow=[];
 for(const t of plan.tracks){origins.push(t.x,t.y,t.z);directions.push(t.dx,t.dz);flow.push(t.phase,t.cycles,t.intensity,t.length);}
 geometry.setAttribute('aOrigin',new THREE.InstancedBufferAttribute(new Float32Array(origins),3));
 geometry.setAttribute('aDirection',new THREE.InstancedBufferAttribute(new Float32Array(directions),2));
 geometry.setAttribute('aFlow',new THREE.InstancedBufferAttribute(new Float32Array(flow),4));
 geometry.instanceCount=plan.tracks.length;
 const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:{uCycle:{value:0},uWidth:{value:2.8},uLengthScale:{value:1.35}},transparent:true,depthWrite:false,depthTest:true,blending:THREE.NormalBlending});
 const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=.6;root.add(mesh);
 let elapsed=0,disposed=false;
 return {root,periodSeconds:GRAVITY_FLOW_PERIOD,update(dt){if(disposed||!root.visible||!Number.isFinite(dt)||dt<0)return;elapsed=(elapsed+dt%GRAVITY_FLOW_PERIOD)%GRAVITY_FLOW_PERIOD;material.uniforms.uCycle.value=elapsed/GRAVITY_FLOW_PERIOD;},dispose(){if(disposed)return;disposed=true;geometry.dispose();material.dispose();root.clear();root.removeFromParent();}};
}
