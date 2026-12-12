import * as THREE from 'three';

// Captured from Sketchfab Viewer API, 2026-12-12, model
// 7d4d3a2df14c4b60a2b2e3546653f94a. Filmic curve and image kernels
// are Three.js approximations, not the proprietary Sketchfab shader.
export const EARTH_RENDER_PROFILE=Object.freeze({
 exposure:0.9757449757449758,saturation:2,brightness:0,contrast:0,
 bloom:1.109,bloomThreshold:0,bloomRadius:0,sharpen:0.8876556069903263,
 sunlight:1,sunDirection:Object.freeze([0.8689373845066911,-0.13111585932005898,0.4772383610329676]),
 environmentEnabled:false,temporalAA:true
});
// A camera-layer-specific pass is needed because Three's light collection
// is camera-wide, not mesh-specific. Do not change cached GLB materials.
export const EARTH_RENDER_LAYER=29;
const EARTH_MASK=1<<EARTH_RENDER_LAYER;
export function markEarthRenderLayer(object){object.traverse(node=>node.layers.set(EARTH_RENDER_LAYER));}

export function createEarthRenderPass(renderer,scene,camera){
 const p=EARTH_RENDER_PROFILE,sun=new THREE.DirectionalLight(0xffffff,p.sunlight);
 sun.position.set(...p.sunDirection);sun.layers.set(EARTH_RENDER_LAYER);scene.add(sun);
 const screen=new THREE.Scene(),screenCamera=new THREE.Camera(),geometry=new THREE.PlaneGeometry(2,2);
 const uniforms={
  image:{value:null},depthImage:{value:null},pixel:{value:new THREE.Vector2()},
  exposure:{value:p.exposure},saturation:{value:p.saturation},bloom:{value:p.bloom},
  threshold:{value:p.bloomThreshold},sharpen:{value:p.sharpen}
 };
 const material=new THREE.ShaderMaterial({
  uniforms,transparent:true,depthTest:true,depthWrite:true,toneMapped:false,
  vertexShader:`
   varying vec2 vUv;
   void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
  `,
  fragmentShader:`
   varying vec2 vUv;
   uniform sampler2D image,depthImage;
   uniform vec2 pixel;
   uniform float exposure,saturation,bloom,threshold,sharpen;
   vec3 filmic(vec3 x){
    // Optimised Cineon-style filmic curve, converted back to linear
    // before the renderer's standard output colour-space conversion.
    x=max(vec3(0.),x-0.004);
    return pow((x*(6.2*x+0.5))/(x*(6.2*x+1.7)+0.06),vec3(2.2));
   }
   vec4 sampleImage(vec2 offset){return texture2D(image,vUv+offset*pixel);}
   vec3 bright(vec3 c){return max(c-vec3(threshold),vec3(0.));}
   void main(){
    vec4 centre=sampleImage(vec2(0.));
    vec3 local=(sampleImage(vec2(1.,0.)).rgb+sampleImage(vec2(-1.,0.)).rgb+
                sampleImage(vec2(0.,1.)).rgb+sampleImage(vec2(0.,-1.)).rgb)*0.25;
    // Small, bounded bloom kernel: zero radius in the source viewer is
    // treated as its narrowest glow, not as an exact pixel radius.
    vec4 halo=(sampleImage(vec2(3.,0.))+sampleImage(vec2(-3.,0.))+
               sampleImage(vec2(0.,3.))+sampleImage(vec2(0.,-3.))+
               sampleImage(vec2(2.,2.))+sampleImage(vec2(-2.,2.))+
               sampleImage(vec2(2.,-2.))+sampleImage(vec2(-2.,-2.)))*0.125;
    float coverage=max(centre.a,clamp(halo.a*bloom*0.35,0.,1.));
    if(coverage<0.001)discard;
    // The transparent render target holds alpha-weighted radiance.
    vec3 hdr=max(vec3(0.),centre.rgb+0.25*sharpen*(centre.rgb-local)+bloom*bright(halo.rgb));
    vec3 mapped=filmic(hdr*exposure/max(coverage,0.001));
    float luminance=dot(mapped,vec3(0.2126,0.7152,0.0722));
    mapped=clamp(mix(vec3(luminance),mapped,saturation),0.,1.);
    // Restore opaque Earth depth so ships and grid retain ordinary
    // occlusion. Halo-only pixels retain far depth; foreground draws over them.
    gl_FragDepth=texture2D(depthImage,vUv).r;
    gl_FragColor=vec4(mapped,coverage);
    #include <colorspace_fragment>
   }
  `
 });
 const quad=new THREE.Mesh(geometry,material);quad.frustumCulled=false;screen.add(quad);
 let target=null,disposed=false;
 const size=new THREE.Vector2(),clearColour=new THREE.Color();
 function releaseTarget(){if(target){target.dispose();target.depthTexture.dispose();target=null;uniforms.image.value=null;uniforms.depthImage.value=null;}}
 function ensureTarget(){
  renderer.getDrawingBufferSize(size);
  const width=Math.max(1,size.x),height=Math.max(1,size.y);
  if(!target){
   const hdr=renderer.extensions.has('EXT_color_buffer_float');
   target=new THREE.WebGLRenderTarget(width,height,{type:hdr?THREE.HalfFloatType:THREE.UnsignedByteType,depthBuffer:true,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
   target.texture.colorSpace=THREE.LinearSRGBColorSpace;target.texture.generateMipmaps=false;
   target.depthTexture=new THREE.DepthTexture(width,height,THREE.UnsignedIntType);
   uniforms.image.value=target.texture;uniforms.depthImage.value=target.depthTexture;
  }else if(target.width!==width||target.height!==height)target.setSize(width,height);
  uniforms.pixel.value.set(1/width,1/height);
 }
 function render(enabled){
  if(disposed)return;
  if(!enabled){releaseTarget();renderer.render(scene,camera);return;}
  ensureTarget();
  const mask=camera.layers.mask,autoClear=renderer.autoClear,autoReset=renderer.info.autoReset;
  const oldTarget=renderer.getRenderTarget(),oldAlpha=renderer.getClearAlpha();
  renderer.getClearColor(clearColour);
  try{
   renderer.autoClear=false;renderer.info.autoReset=false;renderer.info.reset();
   // First render Earth alone with its white directional light, no
   // map ambient light and no post-processing on any other object.
   camera.layers.mask=EARTH_MASK;
   renderer.setRenderTarget(target);renderer.setClearColor(0x000000,0);
   renderer.clear(true,true,true);renderer.render(scene,camera);
   // Composite the processed Earth and its depth before the regular
   // battlefield. Other materials use the unchanged renderer and lights.
   renderer.setRenderTarget(oldTarget);renderer.setClearColor(clearColour,oldAlpha);
   renderer.clear(true,true,true);renderer.render(screen,screenCamera);
   camera.layers.mask=mask&~EARTH_MASK;renderer.render(scene,camera);
  }finally{
   camera.layers.mask=mask;renderer.autoClear=autoClear;renderer.info.autoReset=autoReset;
   renderer.setRenderTarget(oldTarget);renderer.setClearColor(clearColour,oldAlpha);
  }
 }
 return {render,dispose(){if(disposed)return;disposed=true;releaseTarget();scene.remove(sun);sun.dispose();geometry.dispose();material.dispose();}};
}
