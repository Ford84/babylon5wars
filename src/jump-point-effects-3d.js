import * as THREE from 'three';
import {JumpPointVisual,JUMP_POINT_VISUAL,jumpPointColour} from '../shared/jump-point-visuals.mjs';

// The first-version curved funnel, generated in tactical units rather than
// loading a separate GLB per marker. One geometry/texture, one material per point.
export function jumpFunnelGeometry(radial=96,depth=32){
 const vertices=[],uv=[],indices=[];
 for(let j=0;j<=depth;j++){const v=j/depth,r=.5+10.5*v,z=-12*Math.pow(1-v,1.65);
  for(let i=0;i<=radial;i++){const a=2*Math.PI*i/radial,rr=r+.055*Math.sin(a*9+v*17)*v**5;vertices.push(rr*Math.cos(a),rr*Math.sin(a),z);uv.push(i/radial,v);}}
 for(let j=0;j<depth;j++)for(let i=0;i<radial;i++){const k=j*(radial+1)+i;indices.push(k+radial+2,k+1,k,k+radial+1,k+radial+2,k);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeBoundingSphere();return g;
}
const vertexShader=`varying vec2 vortexUv;void main(){vortexUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fragmentShader=`
 varying vec2 vortexUv;uniform sampler2D vortexTex;uniform float time;uniform float opacity;uniform float ignition;uniform float exitVortex;
 void main(){float v=vortexUv.y;float a=vortexUv.x*6.2831853;
 float warp=.012*sin(a*5.+v*17.-time*.7)+.008*sin(a*11.-v*23.+time*.4);
 vec2 flow=vec2(fract(vortexUv.x+time*.035+warp),clamp(v+.009*sin(a*7.-time*.5),.001,.999));
 vec3 gold=texture2D(vortexTex,flow).rgb*(1.2+ignition*15.);
 float luminance=dot(gold,vec3(.2126,.7152,.0722));gold=mix(gold,luminance*vec3(.28,1.08,1.95),exitVortex);
 float edge=1.-smoothstep(.86,1.,v+.012*sin(a*17.+time));float throat=smoothstep(.0,.12,v);
 gl_FragColor=vec4(gold,edge*throat*opacity);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
export function createJumpPointAnimator(scene,render,{now=()=>performance.now(),schedule=cb=>requestAnimationFrame(cb),cancel=id=>cancelAnimationFrame(id),reducedMotion=()=>typeof window!=='undefined'&&(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false),loadTexture=onLoad=>new THREE.TextureLoader().load(JUMP_POINT_VISUAL.texture,onLoad)}={}){
 const geometry=jumpFunnelGeometry(),entryGeometry=new THREE.ConeGeometry(2,6,3),entryMaterial=new THREE.MeshBasicMaterial({color:0xffd98a}),entries=new Map();let alive=true,frame=null,texture;
 const redraw=()=>{if(alive)render();};texture=loadTexture(redraw);texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.ClampToEdgeWrapping;texture.colorSpace=THREE.SRGBColorSpace;
 function apply(entry,t){const sample=entry.visual.sample(t,reducedMotion());entry.body.scale.setScalar(sample.scale);entry.body.visible=sample.opacity>0;const u=entry.body.material.uniforms;u.time.value=sample.time;u.opacity.value=sample.opacity;u.ignition.value=sample.ignition;entry.body.material.uniforms.exitVortex.value=entry.colour==='blue'?1:0;entry.group.userData.jumpVisualState=entry.retired||sample.closing?'closing':entry.visual.status;return sample;}
 function release(entry){scene.remove(entry.group);entry.group.userData.jumpVisualFinished=true;entry.body.material.dispose();entries.delete(entry.group);}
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
 const motionQuery=typeof window!=='undefined'?window.matchMedia?.('(prefers-reduced-motion: reduce)'):null;motionQuery?.addEventListener?.('change',wake);
 function dispose(){motionQuery?.removeEventListener?.('change',wake);alive=false;if(frame!==null)cancel(frame);frame=null;for(const e of [...entries.values()])release(e);geometry.dispose();entryGeometry.dispose();entryMaterial.dispose();texture.dispose();}
 return {create,sync,retire,dispose,snapshot:()=>[...entries.values()].map(e=>({id:e.group.userData.shipId,status:e.group.userData.jumpVisualState,colour:e.colour,scale:e.body.scale.x,time:e.body.material.uniforms.time.value,materialId:e.body.material.uuid,textureLoaded:!!texture.image,triangles:geometry.index.count/3})),get size(){return entries.size;}};
}
