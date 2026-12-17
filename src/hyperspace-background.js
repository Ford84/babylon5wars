// Background-only procedural environments; no scene fog or ship material changes.
// A low-resolution GPU target bounds noise cost even on high-DPI tactical maps.
import {defaultMapVisualSettings,readMapVisualSettings} from '../shared/map-visual-settings.mjs';
import {isMapEnvironment} from '../shared/map-environment.mjs';
export function tacticalSkyKind(environment){
 if(['hyperspace','nebula','electromagnetic-storm'].includes(environment))return environment;
 return 'normal-space';
}
const cloudGLSL = `float hash3(vec3 p) {
  p = fract(p * 0.3183099 + vec3(.11,.37,.73));
  p *= 17.0;
  return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
}
float noise3(vec3 p) {
  vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p) {
  float s=0.0,a=0.53;
  for(int i=0;i<4;i++){s+=a*noise3(p);p=p*2.04+vec3(3.7,8.1,5.2);a*=0.49;}
  return s;
}
uniform float uScale,uTurbulence,uDensity,uContrast,uGlow,uStarDensity,uStarBrightness;
uniform vec3 uTint;
vec3 hyperspace(vec3 ray,float time,float strength) {
  // World-space current: compressed along the flow and stretched across it.
  vec3 d=normalize(ray);
  float t=time*.035;
  vec3 axis=vec3(.9396926,0.,.3420201);
  vec3 across=vec3(-.3420201,0.,.9396926);
  vec3 p=vec3(dot(d,axis)*.32,dot(d,across)*1.25,d.y*.92)*uScale;
  p.x-=t;
  // Bend sheets together with a broad, slowly advected warp. A small
  // secondary displacement gives folds depth without isotropic blotches.
  float bend=fbm(p*vec3(.72,.48,.65)+vec3(4.1,2.3,7.2));
  float shear=fbm(p*vec3(.62,.78,.55)+vec3(8.4,5.1,1.7));
  vec3 q=p+uTurbulence*vec3((shear-.5)*.28,(bend-.5)*1.05,(shear-.5)*.48);
  float broad=fbm(q*vec3(.85,.72,.78)+vec3(1.7,6.2,3.9));
  float detail=fbm(q*vec3(.94,2.1,1.35)+vec3(9.1,2.2,5.3));
  // Uneven layered sheets, with thinner ridges running along their folds.
  float phase=q.y*1.9+q.z*.85+2.8*broad+1.1*detail;
  float sheet=.5+.5*sin(phase);
  float body=smoothstep(.12,.91,sheet*.56+broad*.44+uDensity);
  body=clamp((body-.5)*uContrast+.5,0.,1.);
  float ridge=pow(.5+.5*sin(phase+.65),7.0);
  float fine=pow(.5+.5*sin(phase*2.0+detail*3.2),12.0);
  float filaments=(ridge*.68+fine*.24)*smoothstep(.23,.72,detail)*uGlow;
  // Deep burgundy instead of black, broad scarlet sheets, warm thin edges.
  vec3 c=mix(vec3(.105,.009,.022),vec3(.36,.025,.035),body);
  c+=vec3(.25,.016,.014)*body*smoothstep(.3,.78,broad);
  c+=vec3(.32,.105,.030)*filaments;
  return clamp(c*strength*uTint,0.,1.);
}
// Cube-face directional star sampling: stable in world space, independent of pan and zoom.
vec3 stars(vec3 d){
 vec3 a=abs(d);vec2 uv;float face;
 if(a.x>=a.y&&a.x>=a.z){uv=d.zy/a.x;face=d.x>0.0?1.0:2.0;}
 else if(a.y>=a.z){uv=d.xz/a.y;face=d.y>0.0?3.0:4.0;}
 else{uv=d.xy/a.z;face=d.z>0.0?5.0:6.0;}
 vec2 p=(uv*.5+.5)*82.0,id=floor(p),f=fract(p);
 float h=hash3(vec3(id,face*13.0));
 vec2 pos=.27+.46*vec2(hash3(vec3(id,face+27.0)),hash3(vec3(id,face+51.0)));
 float radius=mix(.09,.21,pow(h,8.0));
 float point=(1.0-smoothstep(radius*.22,radius,length(f-pos)))*step(1.0-.09*uStarDensity,h)*step(.001,uStarDensity);
 vec3 tint=mix(vec3(.62,.76,1.),vec3(1.,.85,.66),hash3(vec3(id,face+83.0)));
 return tint*point*mix(.38,.92,h)*uStarBrightness;
}
vec3 nebula(vec3 d,float time){
 float t=time*.027;
 vec3 p=d*4.8*uScale+vec3(t*.4,-t*.18,t*.3);
 vec3 warp=vec3(fbm(p),fbm(p+vec3(8.,3.,2.)),fbm(p+vec3(1.,9.,7.)));
 float a=fbm(p+2.9*uTurbulence*(warp-.5));
 float b=fbm(d*8.2*uScale+vec3(3.,6.,2.)+t*vec3(-.4,.3,.15));
 float cloud=clamp((smoothstep(.28,.72,a+uDensity)-.5)*uContrast+.5,0.,1.);
 float wisps=pow(smoothstep(.28,.67,b),2.0)*cloud;
 vec3 c=vec3(.008,.012,.032)+cloud*mix(vec3(.07,.025,.17),vec3(.035,.17,.28),smoothstep(.27,.66,b));
 c+=wisps*vec3(.15,.085,.22)*uGlow;
 return c+stars(d)*(.65-.42*cloud);
}
vec3 storm(vec3 d,float time){
 float t=time*.05;
 vec3 p=d*5.6*uScale+vec3(t,-t*.2,t*.5);
 float a=fbm(p+2.2*uTurbulence*vec3(fbm(p+4.),fbm(p+9.),fbm(p+15.)));
 float cloud=clamp((smoothstep(.24,.72,a+uDensity)-.5)*uContrast+.5,0.,1.);
 float field=fbm(d*12.0*uScale+vec3(3.,4.,7.)+t*.11);
 float vein=1.0-smoothstep(.008,.04,abs(field-.48));
 float pulse=pow(.5+.5*sin(time*.9+fbm(d*3.0)*16.0),6.0);
 float glow=vein*pulse*smoothstep(.37,.67,a);
 vec3 c=vec3(.006,.012,.035)+cloud*mix(vec3(.055,.035,.16),vec3(.025,.12,.25),smoothstep(.25,.7,field));
 c+=vec3(.20,.36,.65)*glow*.7*uGlow;
 return clamp(c+stars(d)*.18,0.0,1.0);
}`;
const vertexShader=`varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.999,1.0);}`;
export function createTacticalSky(THREE,{kind='hyperspace',resolution=384,intensity=.85,speed=.65}={}){
 const profileKind=isMapEnvironment(kind)?kind:'normal-space';
 kind=tacticalSkyKind(kind);
 const defaults=defaultMapVisualSettings(profileKind);
 const animated=kind!=='normal-space';
 const expression=kind==='hyperspace'?'hyperspace(ray,uTime,uIntensity)':kind==='nebula'?'nebula(normalize(ray),uTime)*uIntensity*uTint':kind==='electromagnetic-storm'?'storm(normalize(ray),uTime)*uIntensity*uTint':'(vec3(.004,.007,.018)+stars(normalize(ray)))*uIntensity*uTint';
 const uniforms={uTime:{value:0},uIntensity:{value:kind==='hyperspace'?intensity:defaults.intensity},uAspect:{value:1},uRotation:{value:new THREE.Matrix3()},uScale:{value:defaults.scale??1},uTurbulence:{value:defaults.turbulence??1},uDensity:{value:0},uContrast:{value:1},uGlow:{value:1},uStarDensity:{value:1},uStarBrightness:{value:1},uTint:{value:new THREE.Vector3(1,1,1)}};
 let animationSpeed=speed;
 const target=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
 const geometry=new THREE.PlaneGeometry(2,2);
 const common={vertexShader,depthTest:false,depthWrite:false,fog:false,toneMapped:false};
 const cloudMaterial=new THREE.ShaderMaterial({...common,uniforms,fragmentShader:`varying vec2 vUv;uniform float uTime,uIntensity,uAspect;uniform mat3 uRotation;
 ${cloudGLSL}
 void main(){vec2 p=(vUv*2.0-1.0)*vec2(uAspect,1.0);vec3 ray=uRotation*vec3(p*.75,-1.0);gl_FragColor=vec4(${expression},1.0);}`});
 const screenMaterial=new THREE.ShaderMaterial({...common,uniforms:{uCloud:{value:target.texture}},fragmentShader:`varying vec2 vUv;uniform sampler2D uCloud;void main(){gl_FragColor=texture2D(uCloud,vUv);}`});
 const cloudScene=new THREE.Scene(),screenCamera=new THREE.Camera(),quad=new THREE.Mesh(geometry,cloudMaterial);
 quad.frustumCulled=false;cloudScene.add(quad);
 const mesh=new THREE.Mesh(geometry,screenMaterial);
 mesh.name='Tactical sky: '+kind;mesh.frustumCulled=false;mesh.renderOrder=-10000;
 let dirty=true,lastView='',disposed=false;
 return {mesh,kind,animated,get time(){return uniforms.uTime.value;},
  setSettings(value){if(disposed)return;const v=readMapVisualSettings(profileKind,value);uniforms.uIntensity.value=v.intensity;animationSpeed=v.speed??0;uniforms.uScale.value=v.scale??1;uniforms.uTurbulence.value=v.turbulence??1;uniforms.uDensity.value=v.density??0;uniforms.uContrast.value=v.contrast??1;uniforms.uGlow.value=v.glow??1;uniforms.uStarDensity.value=v.starDensity??1;uniforms.uStarBrightness.value=v.starBrightness??1;uniforms.uTint.value.set(v.red,v.green,v.blue);dirty=true;},
  advance(dt){if(animated&&dt>0&&!disposed&&animationSpeed>0){uniforms.uTime.value+=Math.min(dt,.25)*animationSpeed;dirty=true;}},
  refresh(renderer,camera){
   if(disposed)return;
   // The orthographic tactical camera still samples a directional 360-degree sky.
   // Its zoom and pan do not move the sky; orbiting changes the view direction.
   const aspect=Math.max(.1,(camera.right-camera.left)/(camera.top-camera.bottom));
   uniforms.uRotation.value.setFromMatrix4(camera.matrixWorld);
   const view=uniforms.uRotation.value.elements.join(',')+';'+aspect;
   if(!dirty&&view===lastView)return;
   const width=Math.max(1,Math.round(resolution*Math.min(1,aspect))),height=Math.max(1,Math.round(resolution*Math.min(1,1/aspect)));
   if(target.width!==width||target.height!==height)target.setSize(width,height);
   uniforms.uAspect.value=aspect;
   const oldTarget=renderer.getRenderTarget();
   try{renderer.setRenderTarget(target);renderer.render(cloudScene,screenCamera);}
   finally{renderer.setRenderTarget(oldTarget);}
   dirty=false;lastView=view;
  },
  dispose(){if(disposed)return;disposed=true;mesh.removeFromParent();geometry.dispose();cloudMaterial.dispose();screenMaterial.dispose();target.dispose();}
 };
}

// Compatibility with the initial hyperspace prototype and its callers.
export function createHyperspaceBackground(THREE,options={}){return createTacticalSky(THREE,{...options,kind:'hyperspace'});}
