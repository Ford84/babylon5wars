import * as THREE from 'three';
import {WAVEFORM_HEIGHT,WAVEFORM_PERIOD_SECONDS} from '../shared/terrain-hyperspace-waveforms.mjs';
// Vertical translucent fold and a narrow overhead-visible collision ridge.
// Both share the same spatial phase, including across chunk boundaries.
const vertexShader=`
 attribute vec3 aOrigin;
 attribute vec4 aShape;
 attribute vec2 aTiming;
 attribute vec2 aEnds;
 uniform float uCycle;
 uniform float uRidge;
 varying vec2 vUv;
 varying float vPhase;
 varying float vEdge;
 void main(){
  vec2 d=aShape.xy,n=vec2(-d.y,d.x);
  float local=position.x*aShape.z,along=aTiming.x+local;
  float phase=along*.12+aTiming.y-uCycle*6.28318530718*2.;
  float ripple=sin(phase)+.34*sin(phase*2.+uCycle*6.28318530718);
  float fold=ripple*1.35;
  float y=position.y*aShape.w;
  float across=mix(fold+sin(position.y*5.)*.8,fold+position.y*6.5,uRidge);
  vec2 horizontal=aOrigin.xz+d*local+n*across;
  y=mix(y,0.35+sin(phase)*.4,uRidge);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(horizontal.x,y,horizontal.y,1.);
  vUv=uv;vPhase=phase;
  vEdge=mix(1.,smoothstep(0.,min(.35,3./aShape.z),uv.x),aEnds.x)*mix(1.,smoothstep(0.,min(.35,3./aShape.z),1.-uv.x),aEnds.y);
 }`;
const fragmentShader=`
 uniform float uRidge;
 varying vec2 vUv;
 varying float vPhase;
 varying float vEdge;
 void main(){
  float dist=abs(vUv.y*2.-1.);
  float veil=pow(max(0.,1.-dist),2.);
  float core=exp(-dist*dist*135.);
  float ripple=.56+.44*sin(vPhase+dist*8.);
  float alpha=(veil*(.12+.16*ripple)+core*.56)*vEdge;
  alpha=mix(alpha,(veil*.26+core*.62)*(.72+.28*ripple)*vEdge,uRidge);
  if(alpha<.008)discard;
  vec3 colour=mix(vec3(.62,.075,.05),vec3(1.,.65,.29),clamp(core*.9+ripple*.22,0.,1.));
  gl_FragColor=vec4(colour,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
function surface(plan,ridge){
 const plane=new THREE.PlaneGeometry(1,1,48,ridge?4:8),geometry=new THREE.InstancedBufferGeometry();geometry.copy(plane);plane.dispose();
 const origins=[],shapes=[],timing=[],ends=[];
 for(const s of plan.segments){origins.push(s.x,0,s.z);shapes.push(s.dx,s.dz,s.length,WAVEFORM_HEIGHT);timing.push(s.offset,s.phase);ends.push(s.head?1:0,s.tail?1:0);}
 for(const [name,values,size] of [['aOrigin',origins,3],['aShape',shapes,4],['aTiming',timing,2],['aEnds',ends,2]])geometry.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(values),size));
 geometry.instanceCount=plan.segments.length;
 const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:{uCycle:{value:0},uRidge:{value:ridge?1:0}},transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,forceSinglePass:true});
 const mesh=new THREE.Mesh(geometry,material);mesh.name=ridge?'Waveform Collision Ridge':'Waveform Spatial Fold';mesh.frustumCulled=false;mesh.renderOrder=ridge?.49:.47;return mesh;
}
function directionMarkers(plan){
 const vertices=[];
 for(const s of plan.segments){
  if(!s.speed)continue;
  const d=[s.moveX,s.moveZ],n=[-d[1],d[0]],at=(a,b)=>[s.x+d[0]*a+n[0]*b,1.5,s.z+d[1]*a+n[1]*b];
  vertices.push(...at(-3,0),...at(4,0),...at(1,-2),...at(4,0),...at(1,2),...at(4,0));
 }
 if(!vertices.length)return null;
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 const material=new THREE.LineBasicMaterial({color:0xffc68a,transparent:true,opacity:.75,depthWrite:false,depthTest:true});
 const lines=new THREE.LineSegments(geometry,material);lines.name='Waveform Travel Direction';lines.renderOrder=.5;return lines;
}
export function createHyperspaceWaveformObject(plan){
 const root=new THREE.Group();root.name='Hyperspace Waveforms';
 const fold=surface(plan,false),ridge=surface(plan,true),markers=directionMarkers(plan);root.add(fold,ridge);if(markers)root.add(markers);
 let elapsed=0,disposed=false;
 return {root,periodSeconds:WAVEFORM_PERIOD_SECONDS,update(dt){if(disposed||!Number.isFinite(dt)||dt<0)return;elapsed=(elapsed+dt%WAVEFORM_PERIOD_SECONDS)%WAVEFORM_PERIOD_SECONDS;fold.material.uniforms.uCycle.value=ridge.material.uniforms.uCycle.value=elapsed/WAVEFORM_PERIOD_SECONDS;},dispose(){if(disposed)return;disposed=true;for(const child of root.children){child.geometry.dispose();child.material.dispose();}root.clear();root.removeFromParent();}};
}
