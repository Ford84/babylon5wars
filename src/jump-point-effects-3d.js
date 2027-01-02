import * as THREE from 'three';
import {JumpPointVisual,jumpPointColour} from '../shared/jump-point-visuals.mjs';

// The curved funnel, generated in tactical units rather than
// loading a separate GLB per marker. One geometry/texture, one material per point.
export function jumpFunnelGeometry(radial=96,depth=32){
 const vertices=[],uv=[],indices=[];
 for(let j=0;j<=depth;j++){const v=j/depth,r=.5+10.5*v,z=-12*Math.pow(1-v,1.65);
  for(let i=0;i<=radial;i++){const a=2*Math.PI*i/radial,rr=r+.055*Math.sin(a*9+v*17)*v**5;vertices.push(rr*Math.cos(a),rr*Math.sin(a),z);uv.push(i/radial,v);}}
 for(let j=0;j<depth;j++)for(let i=0;i<radial;i++){const k=j*(radial+1)+i;indices.push(k+radial+2,k+1,k,k+radial+1,k+radial+2,k);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeBoundingSphere();return g;
}
// A single greyscale density sheet, periodic around the funnel circumference.
// Long anisotropic streaks are baked once, not blended or animated independently.
// Seamless U wrapping and one shared texture keep the animation inexpensive.
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
function lattice(x,y,period){
 x=((x%period)+period)%period;
 let h=Math.imul(x+109,374761393)^Math.imul(y+73,668265263);
 h=Math.imul(h^(h>>>13),1274126177);
 return ((h^(h>>>16))>>>0)/4294967295;
}
function noise(u,v,nx,ny){
 const x=u*nx,y=v*ny,ix=Math.floor(x),iy=Math.floor(y),fx=ease(x-ix),fy=ease(y-iy);
 return mix(mix(lattice(ix,iy,nx),lattice(ix+1,iy,nx),fx),mix(lattice(ix,iy+1,nx),lattice(ix+1,iy+1,nx),fx),fy);
}
export function jumpSpiralDensity(u,v){
 const bend=(noise(u,v,12,3)-.5)*.045;
 const x=u+bend;
 const streak=noise(x,v,56,5)*.56+noise(x+.17,v+.21,112,13)*.29+noise(x+.43,v+.63,224,28)*.15;
 const envelope=noise(u+.31,v+.17,18,7);
 return Math.max(0,Math.min(1,(streak*.84+envelope*.16-.18)*1.45));
}
export function createJumpSpiralTexture(){
 const width=512,height=256,data=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4,n=Math.round(255*jumpSpiralDensity((x+.5)/width,(y+.5)/height));
  data[i]=data[i+1]=data[i+2]=n;data[i+3]=255;
 }
 const texture=new THREE.DataTexture(data,width,height,THREE.RGBAFormat);
 texture.name='Continuous jump spiral density';texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.ClampToEdgeWrapping;
 texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
 texture.generateMipmaps=true;texture.colorSpace=THREE.NoColorSpace;texture.needsUpdate=true;
 return texture;
}
const vertexShader=`varying vec2 vortexUv;void main(){vortexUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fragmentShader=`
 varying vec2 vortexUv;uniform sampler2D vortexTex;uniform float time;uniform float opacity;uniform float ignition;uniform float exitVortex;
 void main(){
  float v=vortexUv.y;
  // One coherent spiral: the entire sheet rotates together. The fixed
  // axial twist curves every streak towards the narrow, dark throat.
  float inward=1.-v;
  float twist=.46*inward+.10*inward*inward;
  vec2 flow=vec2(vortexUv.x+twist-time*.12,v);
  float density=texture2D(vortexTex,flow).r;
  vec3 blue=mix(vec3(.009,.043,.12),vec3(.12,.37,.78),density);
  vec3 gold=mix(vec3(.12,.038,.006),vec3(.86,.43,.055),density);
  vec3 colour=mix(gold,blue,exitVortex)*(1.+ignition*6.);
  // No hard lip or luminous cap: the same texture dissolves into space
  // at the mouth and darkens continuously around the hollow throat.
  float lip=1.-smoothstep(.70,1.,v);
  float throat=smoothstep(.015,.27,v);
  float alpha=lip*throat*opacity*mix(.28,.94,density);
  gl_FragColor=vec4(colour,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
export function createJumpPointAnimator(scene,render,{now=()=>performance.now(),schedule=cb=>requestAnimationFrame(cb),cancel=id=>cancelAnimationFrame(id),reducedMotion=()=>typeof window!=='undefined'&&(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false),loadTexture=()=>createJumpSpiralTexture()}={}){
 const geometry=jumpFunnelGeometry(),entryGeometry=new THREE.ConeGeometry(2,6,3),entryMaterial=new THREE.MeshBasicMaterial({color:0xffd98a}),entries=new Map(),fixedGates=new WeakMap();let alive=true,frame=null,texture;
 const redraw=()=>{if(alive)render();};texture=loadTexture(redraw);texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.ClampToEdgeWrapping;texture.colorSpace=THREE.NoColorSpace;
 function apply(entry,t){const sample=entry.visual.sample(t,reducedMotion());entry.body.scale.setScalar(sample.scale);entry.body.visible=sample.opacity>0;const u=entry.body.material.uniforms;u.time.value=sample.time;u.opacity.value=sample.opacity;u.ignition.value=sample.ignition;entry.body.material.uniforms.exitVortex.value=entry.colour==='blue'?1:0;entry.group.userData.jumpVisualState=entry.retired||sample.closing?'closing':entry.visual.status;return sample;}
 function release(entry){entry.group.removeFromParent();entry.group.userData.jumpVisualFinished=true;entry.body.material.dispose();entries.delete(entry.group);}
 function tick(){frame=null;if(!alive)return;const t=now();for(const entry of [...entries.values()])if(apply(entry,t).finished)release(entry);render();if([...entries.values()].some(e=>e.retired||e.visual.arrivalComplete||!reducedMotion()))frame=schedule(tick);}
 function wake(){if(alive&&frame===null)frame=schedule(tick);}
 function create(point){
  const group=new THREE.Group(),body=new THREE.Mesh(geometry,new THREE.ShaderMaterial({uniforms:{vortexTex:{value:texture},time:{value:0},opacity:{value:1},ignition:{value:0},exitVortex:{value:jumpPointColour(point)==='blue'?1:0}},vertexShader,fragmentShader,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  // The funnel is authored along local Z. Reverse its mouth toward the entry side
  // without pitching it: the throat and aperture share the existing mouth height.
  body.rotation.x=-Math.PI;body.position.y=8;body.name=jumpPointColour(point)==='blue'?'Blue Exit Vortex':'Gold Jump Vortex';group.add(body);const entryMarker=new THREE.Mesh(entryGeometry,entryMaterial);entryMarker.rotation.x=point.vortexRole==='exit'?Math.PI/2:-Math.PI/2;entryMarker.position.set(0,1,-16);group.add(entryMarker);group.userData.jumpPoint=true;group.userData.shipId=point.id;
  const entry={group,body,visual:new JumpPointVisual(point,now()),retired:false,colour:jumpPointColour(point)};entries.set(group,entry);apply(entry,now());wake();return group;
 }
 function sync(group,point){const e=entries.get(group);if(!e)return;e.visual.sync(point,now());apply(e,now());wake();}
 function retire(group){const e=entries.get(group);if(!e)return;e.retired=true;e.visual.close(now());wake();}
 // The fixed gate's physical struts are rendered separately. Reuse the same
 // funnel and clock in the plane between them, without the entry arrow.
 function syncFixedGate(parent,point){
  let group=fixedGates.get(parent);
  const active=point.status==='open'||point.status==='forming';
  if(!active){
   if(group){retire(group);fixedGates.delete(parent);}
   return;
  }
  if(!group){
   group=create({...point,status:'forming'});
   group.children[1].visible=false;
   group.children[0].position.y=0;
   group.rotation.x=-Math.PI/2;
   group.scale.set(.96,.85,.3);
   group.position.y=1.5;
   parent.add(group);fixedGates.set(parent,group);
  }
  sync(group,point);
 }
 function removeFixedGate(parent){
  const group=fixedGates.get(parent);
  if(!group)return;
  const entry=entries.get(group);
  if(entry)release(entry);
  fixedGates.delete(parent);
 }
 const motionQuery=typeof window!=='undefined'?window.matchMedia?.('(prefers-reduced-motion: reduce)'):null;motionQuery?.addEventListener?.('change',wake);
 function dispose(){motionQuery?.removeEventListener?.('change',wake);alive=false;if(frame!==null)cancel(frame);frame=null;for(const e of [...entries.values()])release(e);geometry.dispose();entryGeometry.dispose();entryMaterial.dispose();texture.dispose();}
 return {create,sync,retire,syncFixedGate,removeFixedGate,dispose,snapshot:()=>[...entries.values()].map(e=>({id:e.group.userData.shipId,status:e.group.userData.jumpVisualState,colour:e.colour,scale:e.body.scale.x,time:e.body.material.uniforms.time.value,materialId:e.body.material.uuid,textureLoaded:!!texture.image,triangles:geometry.index.count/3,textureId:texture.uuid,textureKind:texture.isDataTexture?'continuous-spiral':'injected'})),get size(){return entries.size;}};
}
