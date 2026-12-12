import * as THREE from 'three';
import {WHIRLPOOL_PERIOD_SECONDS} from '../shared/terrain-hyperspace-whirlpool.mjs';
const TAU=Math.PI*2;
const common=`
 uniform float uCycle;
 uniform float uSpin;
 uniform vec2 uCentre;
 varying vec2 vWorld;
 varying float vBand;
`;
const groundVertex=common+`
 attribute vec3 aCell;
 void main(){
  vWorld=position.xz+aCell.xy;vBand=aCell.z;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(vWorld.x,.12,vWorld.y,1.);
 }`;
const groundFragment=common+`
 void main(){
  vec2 p=vWorld-uCentre;
  float r=max(length(p),1.),angle=atan(p.y,p.x);
  // Integer arm count makes the angular seam and temporal loop continuous.
  float spiral=6.*(angle-uSpin*(uCycle*6.28318530718-log(r)*.74));
  float arm=pow(.5+.5*cos(spiral),7.);
  float filament=pow(.5+.5*cos(spiral*2.+log(r)*5.),12.);
  float strength=vBand<.5?.24:(vBand<1.5?.14:.075);
  float alpha=(arm*.8+filament*.2)*strength;
  if(alpha<.003)discard;
  gl_FragColor=vec4(mix(vec3(.44,.025,.10),vec3(1.,.16,.24),arm),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
const streamVertex=`
 attribute vec3 aOrigin;
 attribute vec2 aDirection;
 attribute vec4 aFlow;
 uniform float uCycle;
 varying vec2 vUv;
 varying float vAlpha;
 void main(){
  float f=fract(aFlow.x+uCycle*aFlow.y);
  float envelope=smoothstep(0.,.15,f)*(1.-smoothstep(.8,1.,f));
  vec2 d=aDirection,n=vec2(-d.y,d.x);
  float along=(f-.5)*10.+position.x*4.5;
  vec2 p=aOrigin.xz+d*along+n*(position.y*aFlow.w+.45*sin(along*.35));
  float y=aOrigin.y+.55*sin(along*.4)+position.y*.65;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,y,p.y,1.);
  vUv=uv;vAlpha=envelope*aFlow.z;
 }`;
const streamFragment=`
 varying vec2 vUv;
 varying float vAlpha;
 void main(){
  float across=abs(vUv.y*2.-1.);
  float alpha=(1.-smoothstep(.12,.95,across))*smoothstep(0.,.65,vUv.x)*(1.-smoothstep(.83,1.,vUv.x))*vAlpha;
  if(alpha<.005)discard;
  gl_FragColor=vec4(mix(vec3(.55,.03,.15),vec3(1.,.48,.43),vUv.x),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
const coreVertex=`
 varying vec2 vUv;
 void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const coreFragment=`
 uniform float uCycle;
 uniform float uSpin;
 varying vec2 vUv;
 void main(){
  float arm=pow(.5+.5*cos(6.28318530718*(vUv.x*6.-uSpin*(uCycle*6.-vUv.y*1.8))),6.);
  float edge=smoothstep(0.,.07,vUv.y)*(1.-smoothstep(.86,1.,vUv.y));
  float alpha=(.12+.75*arm)*edge;
  gl_FragColor=vec4(mix(vec3(.20,.004,.045),vec3(1.,.22,.27),arm),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
const material=(vertexShader,fragmentShader,uniforms)=>new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,forceSinglePass:true});
function hexGeometry(){
 const vertices=[];
 for(let i=0;i<6;i++){
  const a=TAU*i/6+Math.PI/6,b=a+TAU/6;
  vertices.push(0,0,0,12*Math.cos(a),0,12*Math.sin(a),12*Math.cos(b),0,12*Math.sin(b));
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));return g;
}
export function createHyperspaceWhirlpoolObject(plan){
 const root=new THREE.Group();root.name='Hyperspace Whirlpool';
 const cycle={value:0},spin={value:plan.centre.clockwise?1:-1},centre={value:new THREE.Vector2(plan.centre.x,plan.centre.z)},base=hexGeometry(),groundGeometry=new THREE.InstancedBufferGeometry();groundGeometry.copy(base);base.dispose();
 groundGeometry.setAttribute('aCell',new THREE.InstancedBufferAttribute(new Float32Array(plan.cells.flatMap(c=>[c.x,c.z,c.band])),3));groundGeometry.instanceCount=plan.cells.length;
 const ground=new THREE.Mesh(groundGeometry,material(groundVertex,groundFragment,{uCycle:cycle,uSpin:spin,uCentre:centre}));ground.name='Whirlpool Spiral Field';ground.frustumCulled=false;ground.renderOrder=.36;root.add(ground);
 const quad=new THREE.PlaneGeometry(1,1,8,1),streamGeometry=new THREE.InstancedBufferGeometry();streamGeometry.copy(quad);quad.dispose();
 const origins=[],directions=[],flow=[];
 for(const s of plan.streams){origins.push(s.x,s.y,s.z);directions.push(s.dx,s.dz);flow.push(s.phase,s.cycles,s.intensity,s.width);}
 for(const [name,values,size] of [['aOrigin',origins,3],['aDirection',directions,2],['aFlow',flow,4]])streamGeometry.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(values),size));
 streamGeometry.instanceCount=plan.streams.length;
 const ribbons=new THREE.Mesh(streamGeometry,material(streamVertex,streamFragment,{uCycle:cycle}));ribbons.name='Whirlpool Directional Streams';ribbons.frustumCulled=false;ribbons.renderOrder=.42;root.add(ribbons);
 // Open translucent funnel, not an opaque black-hole sphere. The centre
 // remains a single hazard hex and does not imply automatic destruction.
 const funnel=new THREE.Mesh(new THREE.CylinderGeometry(8.6,2.1,15,96,12,true),material(coreVertex,coreFragment,{uCycle:cycle,uSpin:spin}));
 funnel.position.set(plan.centre.x,0,plan.centre.z);funnel.name='Whirlpool Singularity';funnel.renderOrder=.51;root.add(funnel);
 const rim=new THREE.Mesh(new THREE.RingGeometry(7.9,8.65,72),new THREE.MeshBasicMaterial({color:0xff716d,transparent:true,opacity:.48,side:THREE.DoubleSide,depthWrite:false}));
 rim.rotation.x=-Math.PI/2;rim.position.set(plan.centre.x,.7,plan.centre.z);rim.name='Whirlpool Centre Rim';rim.renderOrder=.52;root.add(rim);
 const boundaryGeometry=new THREE.BufferGeometry(),positions=[],colours=[];
 const palette=[new THREE.Color(0xff9c91),new THREE.Color(0xdc686e),new THREE.Color(0xa64d66)];
 for(const b of plan.boundaries){positions.push(...b.from,...b.to);const c=palette[b.band];colours.push(c.r,c.g,c.b,c.r,c.g,c.b);}
 boundaryGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));boundaryGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
 const boundaries=new THREE.LineSegments(boundaryGeometry,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.46,depthWrite:false,depthTest:true}));boundaries.name='Whirlpool Influence Boundaries';boundaries.renderOrder=.53;root.add(boundaries);
 let elapsed=0,disposed=false;
 return {root,periodSeconds:WHIRLPOOL_PERIOD_SECONDS,setBoundariesVisible(value){boundaries.visible=!!value;},update(dt){if(disposed||!Number.isFinite(dt)||dt<0)return;elapsed=(elapsed+dt%WHIRLPOOL_PERIOD_SECONDS)%WHIRLPOOL_PERIOD_SECONDS;cycle.value=elapsed/WHIRLPOOL_PERIOD_SECONDS;},dispose(){if(disposed)return;disposed=true;for(const child of root.children){child.geometry.dispose();child.material.dispose();}root.clear();root.removeFromParent();}};
}
