import * as THREE from 'three';
// Lightweight animated fallback until the supplied, converted GLB is available.
// The real model has the same horizon-to-disc proportion, about 1:4.34.
// Restore the imported accretion-disc animation's native 24-second cycle.
// Ordinary planets/moons retain the independent one-hour rotation period.
export const BLACK_HOLE_PERIOD=24;
export function createBlackHoleFallback(radius){
 const root=new THREE.Group();root.name='Black Hole Fallback';
 const geometry=new THREE.SphereGeometry(radius,48,24),material=new THREE.MeshBasicMaterial({color:0x000000});
 const horizon=new THREE.Mesh(geometry,material);root.add(horizon);
 const disc=new THREE.Group();disc.rotation.x=-Math.PI/2+.1745;root.add(disc);
 const resources=[geometry,material],rings=[];
 const shader=`
 varying vec2 vUv;
 void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
 const frag=`
 varying vec2 vUv;
 uniform float uAngle;
 uniform float uBand;
 uniform float uDiscGlow;
 uniform float uDiscOpacity;
 void main(){
  vec2 p=vUv*2.-1.;
  float r=length(p),a=atan(p.y,p.x);
  float filaments=.55+.45*sin(a*13.+r*55.+uAngle)*sin(a*7.-r*20.+uAngle);
  float strength=(.14+.48*filaments)*exp(-2.7*uBand);
  gl_FragColor=vec4(mix(vec3(1.,.28,.035),vec3(1.,.85,.48),1.-uBand)*uDiscGlow,clamp(strength*uDiscOpacity,0.,1.));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
 for(let i=0;i<6;i++){
  const a=1.03+i*.54,b=a+.53,g=new THREE.RingGeometry(radius*a,radius*b,96),m=new THREE.ShaderMaterial({vertexShader:shader,fragmentShader:frag,uniforms:{uAngle:{value:0},uBand:{value:i/6},uDiscGlow:{value:1},uDiscOpacity:{value:1}},transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,forceSinglePass:true});
  const mesh=new THREE.Mesh(g,m);disc.add(mesh);rings.push(m);resources.push(g,m);
 }
 const rim=new THREE.Mesh(new THREE.RingGeometry(radius*1.008,radius*1.025,96),new THREE.MeshBasicMaterial({color:0xffdb9d,side:THREE.DoubleSide,transparent:true,opacity:.65,depthWrite:false}));disc.add(rim);resources.push(rim.geometry,rim.material);
 let elapsed=0,disposed=false;
 function seek(seconds){if(disposed||!Number.isFinite(seconds)||seconds<0)return;elapsed=seconds%BLACK_HOLE_PERIOD;rings.forEach((m,i)=>m.uniforms.uAngle.value=elapsed/BLACK_HOLE_PERIOD*Math.PI*2*(6-i));}
 root.userData.blackHoleFallback=true;
 rim.material.userData.blackHoleRing=true;
 return {root,periodSeconds:BLACK_HOLE_PERIOD,seek,update(dt){if(!Number.isFinite(dt)||dt<0)return;seek(elapsed+dt);},dispose(){if(disposed)return;disposed=true;root.removeFromParent();root.clear();for(const r of resources)r.dispose();}};
}
// Clone only materials needing tactical transparency; leave source untouched.
export function prepareBlackHoleMaterials(root){
 const clones=new Map();
 root.traverse(o=>{
  if(!o.isMesh&&!o.isPoints)return;
  const adjust=m=>{
   if(!m)return m;
   const name=m.name??'';
   const named=['EventHorizon','PhotonRing','AccretionDisk_Emissive','DiskParticles'].includes(name);
   if(!named&&!m.transparent&&!o.isPoints)return m;
   if(clones.has(m))return clones.get(m);
   const c=m.clone();c.depthWrite=false;c.depthTest=true;
   if(name==='EventHorizon'){c.color?.setRGB(0,0,0);c.emissive?.setRGB(0,0,0);c.depthWrite=true;c.transparent=false;c.opacity=1;}
   else if(name==='PhotonRing'){c.color?.setRGB(0,0,0);c.emissive?.setRGB(1,.93,.75);c.emissiveIntensity=10;c.transparent=false;c.depthWrite=true;}
   else if(name==='AccretionDisk_Emissive'){c.emissiveIntensity=5.9891421266896625;c.transparent=true;c.opacity=.5684423869190546;}
   else if(!named&&c.transparent)c.opacity=Math.min(c.opacity,.45);
   if(o.isPoints){c.size=.65;c.sizeAttenuation=false;c.transparent=true;c.opacity=name==='DiskParticles'?1:.75;if(name==='DiskParticles'){c.color.setRGB(10,0,0);c.blending=THREE.AdditiveBlending;}}
   c.userData.blackHoleCalibrationBase={emissiveIntensity:c.emissiveIntensity,opacity:c.opacity,color:c.color?.toArray()};
   c.needsUpdate=true;
   clones.set(m,c);return c;
  };
  o.material=Array.isArray(o.material)?o.material.map(adjust):adjust(o.material);
 });
 return [...clones.values()];
}

// Apply only to the private tactical clones; never mutate cached GLB materials.
export function applyBlackHoleCalibration(root,settings={}){
 const {discGlow=1,discOpacity=1,ringGlow=1,particleGlow=1}=settings??{};
 root.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material]){
  if(!m)continue;
  if(m.uniforms?.uDiscGlow){m.uniforms.uDiscGlow.value=discGlow;m.uniforms.uDiscOpacity.value=discOpacity;}
  if(m.userData.blackHoleRing){m.color.set(0xffdb9d).multiplyScalar(ringGlow);}
  const base=m.userData.blackHoleCalibrationBase;if(!base)continue;
  if(m.name==='AccretionDisk_Emissive'){m.emissiveIntensity=base.emissiveIntensity*discGlow;m.opacity=Math.min(1,base.opacity*discOpacity);}
  if(m.name==='PhotonRing')m.emissiveIntensity=base.emissiveIntensity*ringGlow;
  if(m.name==='DiskParticles'&&base.color)m.color.fromArray(base.color).multiplyScalar(particleGlow);
 }});
}
