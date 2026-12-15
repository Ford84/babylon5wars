// Background-only procedural hyperspace; no scene fog or ship material changes.
// A low-resolution GPU target bounds noise cost even on high-DPI tactical maps.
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
vec3 hyperspace(vec3 ray,float time,float strength) {
  vec3 d=normalize(ray); float t=time*.065;
  vec3 p=d*5.3+vec3(t,-t*.45,t*.27);
  vec3 warp=vec3(fbm(p+vec3(0.,0.,t*.22)),fbm(p+vec3(6.2,1.8,4.3)),fbm(p+vec3(2.9,8.1,1.2)));
  vec3 q=p+2.5*(warp-.5);
  float large=fbm(q);
  float inner=fbm(q*1.65+vec3(9.,-t*.22,2.));
  float folds=1.0-abs(2.0*large-1.0);
  float body=smoothstep(.25,.69,large*.78+inner*.22);
  float edge=pow(clamp(folds,0.0,1.0),5.0)*smoothstep(.29,.53,inner);
  vec3 c=mix(vec3(.012,.002,.004),vec3(.38,.012,.018),body);
  c+=vec3(.48,.029,.009)*edge*.72;
  c+=vec3(.21,.025,.008)*smoothstep(.59,.82,inner)*body;
  return clamp(c*strength,0.0,1.0);
}`;
const vertexShader=`varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.999,1.0);}`;
export function createHyperspaceBackground(THREE,{resolution=384,intensity=.85,speed=.65}={}){
 const uniforms={uTime:{value:0},uIntensity:{value:intensity},uAspect:{value:1},uRotation:{value:new THREE.Matrix3()}};
 const target=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
 const geometry=new THREE.PlaneGeometry(2,2);
 const common={vertexShader,depthTest:false,depthWrite:false,fog:false,toneMapped:false};
 const cloudMaterial=new THREE.ShaderMaterial({...common,uniforms,fragmentShader:`varying vec2 vUv;uniform float uTime,uIntensity,uAspect;uniform mat3 uRotation;
 ${cloudGLSL}
 void main(){vec2 p=(vUv*2.0-1.0)*vec2(uAspect,1.0);vec3 ray=uRotation*vec3(p*.75,-1.0);gl_FragColor=vec4(hyperspace(ray,uTime,uIntensity),1.0);}`});
 const screenMaterial=new THREE.ShaderMaterial({...common,uniforms:{uCloud:{value:target.texture}},fragmentShader:`varying vec2 vUv;uniform sampler2D uCloud;void main(){gl_FragColor=texture2D(uCloud,vUv);}`});
 const cloudScene=new THREE.Scene(),screenCamera=new THREE.Camera(),quad=new THREE.Mesh(geometry,cloudMaterial);
 quad.frustumCulled=false;cloudScene.add(quad);
 const mesh=new THREE.Mesh(geometry,screenMaterial);
 mesh.name='Hyperspace background';mesh.frustumCulled=false;mesh.renderOrder=-10000;
 let dirty=true,lastView='',disposed=false;
 return {mesh,get time(){return uniforms.uTime.value;},
  advance(dt){if(dt>0&&!disposed){uniforms.uTime.value+=Math.min(dt,.25)*speed;dirty=true;}},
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
