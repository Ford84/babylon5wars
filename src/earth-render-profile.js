import * as THREE from 'three';

// Captured from Sketchfab Viewer API, 2026-12-12, model
// 7d4d3a2df14c4b60a2b2e3546653f94a. Filmic curve and image kernels
// are Three.js approximations, not the proprietary Sketchfab shader.
export const EARTH_STAGE3_RENDER_PROFILE=Object.freeze({
 exposure:0.9757449757449758,saturation:2,brightness:0,contrast:0,
 bloom:1.109,bloomThreshold:0,bloomRadius:0,sharpen:0.8876556069903263,
 sunlight:1,sunDirection:Object.freeze([0.8689373845066911,-0.13111585932005898,0.4772383610329676]),
 environmentEnabled:false,temporalAA:true,filmic:true,chromaticAberration:0,sunColour:1
});
// Sketchfab's scene-root +90° X transform is cancelled by the GLB wrapper.
// Convert the captured world-space light to the exported scene axes once.
export function earthSunInExportAxes([x,y,z]){return [x,z,-y];}
export const EARTH_DIRECTION_PROFILE=Object.freeze({...EARTH_STAGE3_RENDER_PROFILE,sunDirection:Object.freeze(earthSunInExportAxes(EARTH_STAGE3_RENDER_PROFILE.sunDirection))});
// Three's Lambert BRDF and Sketchfab's intensity units need not match.
// Increase the key (not ambient fill), retain the reference night side.
export const EARTH_LIGHT_PROFILE=Object.freeze({...EARTH_DIRECTION_PROFILE,sunlight:2});
// Preserve the captured exposure. Threshold bloom so ordinary diffuse
// detail isn't doubled/blurred, and use a luminance-aware filmic mix.
export const EARTH_RENDER_PROFILE=Object.freeze({...EARTH_LIGHT_PROFILE,saturation:1.55,bloom:.45,bloomThreshold:.12,detailGain:.5,filmicLumaMix:.35});
// Stage 4F is a bounded visual calibration, not a claim of identical shader units.
// Old profiles remain unchanged for historical comparisons.
export const EARTH_4F_BASELINE=Object.freeze({exposure:EARTH_RENDER_PROFILE.exposure,saturation:1.55,bloom:.45,bloomThreshold:.12,sharpen:EARTH_RENDER_PROFILE.sharpen,detailGain:.5,filmicLumaMix:.35,sunlight:2,directional:0,normalStrength:1,glossiness:.75,ior:1.55,specular:.781745167168436,cloudGain:1.15,outerOpacity:1,innerOpacity:1,discHaze:1,anisotropy:1,displaySharpen:0});
export const EARTH_4F_DEFAULT=Object.freeze({...EARTH_4F_BASELINE,saturation:1.85,bloom:.65,bloomThreshold:.08,detailGain:.75,filmicLumaMix:.15,sunlight:1.6,directional:1,normalStrength:1.5,glossiness:.82,ior:1.55,cloudGain:1.2,outerOpacity:.95,innerOpacity:.9,discHaze:.65,anisotropy:8,displaySharpen:.35});
export const EARTH_4G_NEUTRAL=Object.freeze({surfaceMipBias:0,cloudMipBias:0,cloudContrast:1,textureFilter:2,renderScale:1,textureTier:0,microcontrast:0,rawRender:0});
export const EARTH_4G_DEFAULT=Object.freeze({...EARTH_4F_DEFAULT,...EARTH_4G_NEUTRAL,directional:0,sunlight:2,surfaceMipBias:-.5,cloudMipBias:-.5,renderScale:1.25,microcontrast:.15});
export const EARTH_4F_FIELDS=Object.freeze([
 ['exposure','Exposure',.25,2,.01],['saturation','Saturation',0,2.5,.05],
 ['bloom','Bloom',0,1.5,.025],['bloomThreshold','Bloom threshold',0,.5,.01],
 ['sharpen','Sharpening',0,1.5,.025],['detailGain','HDR detail gain',0,2,.05],
 ['displaySharpen','Display detail gain',0,1,.05],['filmicLumaMix','Filmic luminance mix',0,1,.05],
 ['sunlight','Sunlight intensity',0,4,.05],['directional','Captured directional sun (0 = tactical point)',0,1,1],
 ['normalStrength','Surface relief',0,3,.05],['glossiness','Ocean gloss / land roughness',0,1,.025],
 ['ior','Surface IOR',1,2,.025],['specular','Specular intensity',0,1,.025],
 ['cloudGain','Cloud brightness',0,2,.05],['outerOpacity','Outer atmosphere opacity',0,1.4,.05],
 ['innerOpacity','Inner atmosphere opacity',0,1.4,.05],['discHaze','Atmospheric disc haze',0,1,.05],
 ['anisotropy','Surface anisotropy',1,16,1]
].map(Object.freeze));
export const EARTH_4G_FIELDS=Object.freeze([...EARTH_4F_FIELDS,
 ['surfaceMipBias','Surface mipmap bias',-1.5,.5,.25],['cloudMipBias','Cloud mipmap bias',-1.5,.5,.25],
 ['cloudContrast','Cloud alpha contrast',.5,2,.05],['textureFilter','Texture filter (0 bilinear, 1 trilinear, 2 anisotropic)',0,2,1],
 ['renderScale','Earth render resolution',1,2,.25],['textureTier','Earth texture tier (0 automatic, 1/2/4/8K)',0,8,1],
 ['microcontrast','Fine local contrast',0,2,.05],['rawRender','Raw render (bypass post-processing)',0,1,1]
].map(Object.freeze));
export function sanitiseEarth4G(input={}){
 const out=Object.fromEntries(EARTH_4G_FIELDS.map(([key,,min,max])=>[key,typeof input?.[key]==='number'&&Number.isFinite(input[key])?THREE.MathUtils.clamp(input[key],min,max):EARTH_4G_DEFAULT[key]]));
 for(const key of ['directional','rawRender','textureFilter'])out[key]=Math.round(out[key]);
 out.textureTier=[0,1,2,4,8].reduce((a,b)=>Math.abs(b-out.textureTier)<Math.abs(a-out.textureTier)?b:a,0);
 return out;
}
export function earth4GRenderProfile(settings=EARTH_4G_DEFAULT){const s=sanitiseEarth4G(settings);return {...earth4FRenderProfile(s),...s,directional:!!s.directional};}
// Stage 4H uses parallel rays towards the battlefield, not the nearby point.
export const EARTH_4H_LIGHT_DEFAULT=Object.freeze({solarMode:1,solarAzimuth:0,solarElevation:25,atmosphereIllumination:1,terminatorSoftness:1});
export const EARTH_4H_DEFAULT=Object.freeze({...EARTH_4G_DEFAULT,...EARTH_4H_LIGHT_DEFAULT,directional:1});
export const EARTH_4H_FIELDS=Object.freeze([...EARTH_4G_FIELDS.filter(([key])=>key!=='directional'),
 ['solarMode','Solar light source',0,2,1],['solarAzimuth','Solar azimuth offset (degrees)',-180,180,1],
 ['solarElevation','Solar elevation (degrees)',-80,80,1],['atmosphereIllumination','Atmosphere illumination',0,2,.05],
 ['terminatorSoftness','Atmospheric twilight softness',.25,2,.05]
].map(Object.freeze));
export function sanitiseEarth4H(input={}){
 const s=sanitiseEarth4G(input);
 const oldMode=typeof input?.directional==='number'?(input.directional?2:0):EARTH_4H_LIGHT_DEFAULT.solarMode;
 for(const [key,,min,max] of EARTH_4H_FIELDS.filter(([key])=>Object.hasOwn(EARTH_4H_LIGHT_DEFAULT,key))){
  const value=input?.[key];s[key]=typeof value==='number'&&Number.isFinite(value)?THREE.MathUtils.clamp(value,min,max):key==='solarMode'?oldMode:EARTH_4H_LIGHT_DEFAULT[key];
 }
 s.solarMode=Math.round(s.solarMode);s.directional=s.solarMode===0?0:1;return s;
}
export function earth4HRenderProfile(settings=EARTH_4H_DEFAULT){const s=sanitiseEarth4H(settings);return {...earth4GRenderProfile(s),...s,directional:s.solarMode!==0};}
// Direction FROM the globe TO the distant sun. Fixed world axes, independent
// of camera orbit and planet spin. Azimuth zero points towards the board.
export function earthSolarDirection(centre,origin,azimuth=0,elevation=25){
 const dx=origin[0]-centre[0],dz=origin[2]-centre[2],base=Math.hypot(dx,dz)>1e-9?Math.atan2(dx,dz):0;
 const a=base+THREE.MathUtils.degToRad(azimuth),e=THREE.MathUtils.degToRad(elevation),h=Math.cos(e);
 return [Math.sin(a)*h,Math.sin(e),Math.cos(a)*h];
}
export function earthRenderDimensions(width,height,scale=1,maxSize=8192){
 const k=Math.min(Math.max(1,scale),maxSize/Math.max(width,height),Math.sqrt(12000000/Math.max(1,width*height)));
 return [Math.max(1,Math.floor(width*k)),Math.max(1,Math.floor(height*k))];
}
export function sanitiseEarth4F(input={},fallback=EARTH_4F_DEFAULT){
 return Object.fromEntries(EARTH_4F_FIELDS.map(([key,,min,max])=>{
  const v=input?.[key];return [key,typeof v==='number'&&Number.isFinite(v)?THREE.MathUtils.clamp(v,min,max):fallback[key]];
 }));
}
export function earth4FRenderProfile(settings=EARTH_4F_DEFAULT){
 const s=sanitiseEarth4F(settings);return {...EARTH_RENDER_PROFILE,...s,directional:!!s.directional};
}
export const THEIA_RENDER_PROFILE=Object.freeze({
 exposure:2,saturation:1.7962577962577964,brightness:-0.644,contrast:0,
 bloom:0.14414414414414414,bloomThreshold:0,bloomRadius:1,sharpen:0.9349890430971514,
 sunlight:6.9742,sunDirection:Object.freeze([0.13295206262237327,-0.005393565406606883,0.9911077935808298]),
 sunColour:0.6511490044286362,environmentEnabled:false,temporalAA:true,filmic:false,chromaticAberration:0.008870408870408871
});
// A camera-layer-specific pass is needed because Three's light collection
// is camera-wide, not mesh-specific. Do not change cached GLB materials.
// Captured Theia Prime F viewer settings, 2026-12-12. The source
// default tone curve is approximated by the existing linear/clamp pass.
export const BLACK_HOLE_RENDER_PROFILE=Object.freeze({
 exposure:2,saturation:0.9757449757449758,brightness:0,contrast:0,
 bloom:0.23284823284823286,bloomThreshold:0,bloomRadius:1,sharpen:0,
 sunlight:0,sunDirection:Object.freeze([0,1,0]),sunColour:1,
 environmentEnabled:false,lightsEnabled:false,temporalAA:true,filmic:false,chromaticAberration:0
});
export const BLACK_HOLE_RENDER_LAYER=27;
export const EARTH_RENDER_LAYER=29;
export const THEIA_RENDER_LAYER=28;
const profiles=[{name:'earth',layer:EARTH_RENDER_LAYER,profile:EARTH_RENDER_PROFILE},{name:'theia',layer:THEIA_RENDER_LAYER,profile:THEIA_RENDER_PROFILE},{name:'blackHole',layer:BLACK_HOLE_RENDER_LAYER,profile:BLACK_HOLE_RENDER_PROFILE}];
const PROFILE_MASK=(1<<EARTH_RENDER_LAYER)|(1<<THEIA_RENDER_LAYER)|(1<<BLACK_HOLE_RENDER_LAYER);
export function markPlanetRenderLayer(object,profile){const config=profiles.find(x=>x.name===profile);if(!config)throw Error('Unknown planet render profile');object.traverse(node=>node.layers.set(config.layer));}
export function markEarthRenderLayer(object){markPlanetRenderLayer(object,'earth');}

// Keep the original cloud and ground materials. These two named GLB
// atmosphere materials contain many concentric shells; an alpha mask
// and compounded opacity otherwise hide the continental texture.
export function correctEarthAtmosphere(object){
 const clones=new Map();
 const corrected=original=>{
  const opacity=original?.name==='Atmosphere.002'?0.20:original?.name==='Atmosphere_Inner_Glow.007'?0.10:null;
  if(opacity===null)return original;
  if(clones.has(original))return clones.get(original);
  const material=original.clone();material.transparent=true;material.alphaTest=0;material.depthWrite=false;material.opacity=opacity;
  material.onBeforeCompile=shader=>{
   // normal and vViewPosition are the physical material's view-space
   // normal and view vector. Orthographic maps use a constant view axis.
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
    'float limb = pow(1.0 - clamp(abs(dot(normalize(normal), isOrthographic ? vec3(0.0,0.0,1.0) : normalize(vViewPosition))),0.0,1.0),2.5);\n diffuseColor.a *= mix(0.025,1.0,limb);\n #include <opaque_fragment>');
  };
  material.customProgramCacheKey=()=> 'earth-atmosphere-limb-v1';
  clones.set(original,material);return material;
 };
 object.traverse(node=>{if(node.isMesh)node.material=Array.isArray(node.material)?node.material.map(corrected):corrected(node.material);});
 return [...clones.values()];
}

export function createEarthRenderPass(renderer,scene,camera,{earthProfile=EARTH_RENDER_PROFILE,underlayScene=null,earthLightOrigin=null}={}){
 const p={...earthProfile};
 const renderProfiles=profiles.map(config=>config.name==='earth'?{...config,profile:p}:config);
 // Tactical Earth receives a fixed battlefield-centred point key, with
 // no distance attenuation: map distances are a gameplay convention.
 // Reference/calibration renders retain their captured directional key.
 const suns=renderProfiles.map(({name,layer,profile})=>{
  const colour=new THREE.Color().setRGB(profile.sunColour,profile.sunColour,profile.sunColour);
  const boardKey=name==='earth'&&earthLightOrigin!==null;
  const sun=boardKey?new THREE.PointLight(colour,profile.sunlight,0,0):new THREE.DirectionalLight(colour,profile.sunlight);
  sun.position.set(...(boardKey?earthLightOrigin:profile.sunDirection));sun.layers.set(layer);scene.add(sun);return sun;
 });
 // Only the live 4F tactical profile opts into switching between source and board keys.
 const earthIndex=renderProfiles.findIndex(x=>x.name==='earth');
 const alternateSun=earthLightOrigin!==null&&Object.hasOwn(p,'directional')?new THREE.DirectionalLight(0xffffff,p.sunlight):null;
 if(alternateSun){alternateSun.position.set(...p.sunDirection);alternateSun.layers.set(EARTH_RENDER_LAYER);scene.add(alternateSun);}
 const viewRotation=new THREE.Quaternion(),solarCentre=new THREE.Vector3();let solarDiagnostics=[];
 const screen=new THREE.Scene(),screenCamera=new THREE.Camera(),geometry=new THREE.PlaneGeometry(2,2);
 const uniforms={
  image:{value:null},depthImage:{value:null},pixel:{value:new THREE.Vector2()},outputPixel:{value:new THREE.Vector2()},sampleScale:{value:1},microcontrast:{value:0},rawRender:{value:0},
  exposure:{value:p.exposure},saturation:{value:p.saturation},bloom:{value:p.bloom},
  threshold:{value:p.bloomThreshold},sharpen:{value:p.sharpen},brightness:{value:p.brightness},filmicMode:{value:1},earthRadiance:{value:0},detailGain:{value:.25},displaySharpen:{value:0},filmicLumaMix:{value:0},bloomRadius:{value:p.bloomRadius},aberration:{value:p.chromaticAberration}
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
   uniform vec2 pixel,outputPixel;
    uniform float sampleScale,microcontrast,rawRender;
   uniform float exposure,saturation,bloom,threshold,sharpen,brightness,filmicMode,bloomRadius,aberration,earthRadiance,detailGain,displaySharpen,filmicLumaMix;
   vec3 filmic(vec3 x){
    // Optimised Cineon-style filmic curve, converted back to linear
    // before the renderer's standard output colour-space conversion.
    x=max(vec3(0.),x-0.004);
    return pow((x*(6.2*x+0.5))/(x*(6.2*x+1.7)+0.06),vec3(2.2));
   }
   vec4 sampleImage(vec2 offset){return texture2D(image,vUv+offset*outputPixel);}
   vec3 bright(vec3 c){return max(c-vec3(threshold),vec3(0.));}
   void main(){
    vec4 centre=sampleImage(vec2(0.));
     if(sampleScale>1.01){
      vec2 d=outputPixel*0.25;
      centre=(texture2D(image,vUv+vec2(d.x,d.y))+texture2D(image,vUv+vec2(-d.x,d.y))+texture2D(image,vUv+vec2(d.x,-d.y))+texture2D(image,vUv-d))*0.25;
     }
    // Approximate captured aberration with a bounded subpixel RGB shift.
    vec2 ca=vec2(aberration*100.,0.);
    if(aberration>0.){centre.r=sampleImage(ca).r;centre.b=sampleImage(-ca).b;}
    vec3 local=(sampleImage(vec2(1.,0.)).rgb+sampleImage(vec2(-1.,0.)).rgb+
                sampleImage(vec2(0.,1.)).rgb+sampleImage(vec2(0.,-1.)).rgb)*0.25;
    // Small, bounded bloom kernel: zero radius in the source viewer is
    // treated as its narrowest glow, not as an exact pixel radius.
    vec4 halo=(sampleImage(vec2(3.,0.)*(1.+bloomRadius))+sampleImage(vec2(-3.,0.)*(1.+bloomRadius))+
               sampleImage(vec2(0.,3.)*(1.+bloomRadius))+sampleImage(vec2(0.,-3.)*(1.+bloomRadius))+
               sampleImage(vec2(2.,2.)*(1.+bloomRadius))+sampleImage(vec2(-2.,2.)*(1.+bloomRadius))+
               sampleImage(vec2(2.,-2.)*(1.+bloomRadius))+sampleImage(vec2(-2.,-2.)*(1.+bloomRadius)))*0.125;
    float coverage=max(centre.a,clamp(halo.a*bloom*0.35,0.,1.));
    if(coverage<0.001 && earthRadiance<0.5)discard;
    // Earth HDR additive radiance must not be divided by alpha and attenuated again.
    vec3 weights=vec3(0.2126,0.7152,0.0722);
    vec3 detail=centre.rgb-local;
    // Earth candidate sharpens luminance rather than introducing coloured fringes.
    if(earthRadiance>0.5 && filmicLumaMix>0.){
     float centreY=dot(centre.rgb,weights);
     detail=centre.rgb*(dot(detail,weights)/max(centreY,0.01));
    }
    vec3 hdr=max(vec3(0.),centre.rgb+detailGain*sharpen*detail+bloom*bright(halo.rgb));
    vec3 exposed=hdr*exposure*exp2(brightness)/(earthRadiance>0.5?1.0:max(coverage,0.001));
    vec3 mapped=filmicMode>0.5?filmic(exposed):clamp(exposed,0.,1.);
    if(filmicMode>0.5 && filmicLumaMix>0.){
     float y=dot(exposed,weights);
     vec3 lumaMapped=exposed*filmic(vec3(y)).r/max(y,0.0001);
     mapped=mix(mapped,lumaMapped,filmicLumaMix);
    }
    // Display-space high-pass restores small luminance differences compressed
    // by the tone curve. Bound the correction to avoid halos and colour ringing.
    if(earthRadiance>0.5 && displaySharpen>0.){
     // Use the same transfer function on both unfiltered samples.
     // A flat bright region must not be sharpened merely because bloom is on.
     vec3 localExposed=max(vec3(0.),local)*exposure*exp2(brightness);
     vec3 centreExposed=max(vec3(0.),centre.rgb)*exposure*exp2(brightness);
     float localY=dot(filmicMode>0.5?filmic(localExposed):clamp(localExposed,0.,1.),weights);
     float centreY=dot(filmicMode>0.5?filmic(centreExposed):clamp(centreExposed,0.,1.),weights);
     float delta=clamp(centreY-localY,-0.08,0.08)*displaySharpen*sharpen;
     mapped=max(vec3(0.),mapped+vec3(delta));
    }
    if(earthRadiance>0.5 && microcontrast>0. && rawRender<.5){
      vec3 nearColour=(sampleImage(vec2(2.,0.)).rgb+sampleImage(vec2(-2.,0.)).rgb+sampleImage(vec2(0.,2.)).rgb+sampleImage(vec2(0.,-2.)).rgb)*.25;
      float localY=dot(filmic(max(vec3(0.),nearColour)*exposure*exp2(brightness)),weights);
      float centreY=dot(filmic(max(vec3(0.),centre.rgb)*exposure*exp2(brightness)),weights);
      mapped=max(vec3(0.),mapped+vec3(clamp(centreY-localY,-.045,.045)*microcontrast));
     }
     float luminance=dot(mapped,weights);
    mapped=clamp(mix(vec3(luminance),mapped,saturation),0.,1.);
     if(rawRender>.5)mapped=clamp(centre.rgb,0.,1.);
    // Restore opaque Earth depth so ships and grid retain ordinary
    // occlusion. Halo-only pixels retain far depth; foreground draws over them.
    float sceneDepth=texture2D(depthImage,vUv).r;
    gl_FragDepth=sceneDepth;
    if(earthRadiance>0.5){
     float solid=sceneDepth<1.0?1.0:0.0;
     float haloCoverage=max(mapped.r,max(mapped.g,mapped.b));
     if(solid<0.5 && haloCoverage<0.0001)discard;
     gl_FragColor=vec4(mapped,max(solid,haloCoverage));
    }else gl_FragColor=vec4(mapped,coverage);
    #include <colorspace_fragment>
   }
  `
 });
 const quad=new THREE.Mesh(geometry,material);quad.frustumCulled=false;screen.add(quad);
 let target=null,earthTarget=null,disposed=false;
 const size=new THREE.Vector2(),clearColour=new THREE.Color();
 function releaseTarget(){for(const t of [target,earthTarget])if(t){t.dispose();t.depthTexture.dispose();}target=earthTarget=null;uniforms.image.value=null;uniforms.depthImage.value=null;}
 function ensureTarget(scale=1){
  renderer.getDrawingBufferSize(size);
  const [width,height]=scale===1?[Math.max(1,size.x),Math.max(1,size.y)]:earthRenderDimensions(size.x,size.y,scale,renderer.capabilities.maxTextureSize);
  const extra=scale>1&&(width>size.x||height>size.y);let t=extra?earthTarget:target;
  if(!t){
   const hdr=renderer.extensions.has('EXT_color_buffer_float');
   t=new THREE.WebGLRenderTarget(width,height,{type:hdr?THREE.HalfFloatType:THREE.UnsignedByteType,depthBuffer:true,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
   t.texture.colorSpace=THREE.LinearSRGBColorSpace;t.texture.generateMipmaps=false;
   t.depthTexture=new THREE.DepthTexture(width,height,THREE.UnsignedIntType);
  }else if(t.width!==width||t.height!==height)t.setSize(width,height);
  if(extra)earthTarget=t;else target=t;
  uniforms.image.value=t.texture;uniforms.depthImage.value=t.depthTexture;
  uniforms.pixel.value.set(1/width,1/height);uniforms.outputPixel.value.set(1/Math.max(1,size.x),1/Math.max(1,size.y));uniforms.sampleScale.value=extra?width/size.x:1;
  return t;
 }
 function render(enabled){
  if(disposed)return;
  const active=renderProfiles.filter(config=>typeof enabled==='boolean'?enabled&&config.name==='earth':enabled?.[config.name]);
  if(!active.length){releaseTarget();if(!underlayScene){renderer.render(scene,camera);return;}}
  else if(earthTarget&&(!active.some(c=>c.name==='earth')||!(p.renderScale>1))){earthTarget.dispose();earthTarget.depthTexture.dispose();earthTarget=null;}
  const mask=camera.layers.mask,autoClear=renderer.autoClear,autoReset=renderer.info.autoReset;
  const oldTarget=renderer.getRenderTarget(),oldAlpha=renderer.getClearAlpha();
  renderer.getClearColor(clearColour);
  try{
   renderer.autoClear=false;renderer.info.autoReset=false;renderer.info.reset();
   // Render each profile in isolation into one reusable target, compositing
   // depth into the battlefield framebuffer before ordinary map objects.
   renderer.setRenderTarget(oldTarget);renderer.setClearColor(clearColour,oldAlpha);renderer.clear(true,true,true);
   // The grid and translucent zone fills are an underlay, not objects
   // that can tint or occlude a rock, hull or celestial surface. Keep
   // the true depth buffer for all battlefield objects and planet passes.
   if(underlayScene){renderer.render(underlayScene,camera);renderer.clearDepth();}
   camera.getWorldQuaternion(viewRotation);
   for(const config of active){
    const q=config.profile;
    const activeTarget=ensureTarget(config.name==='earth'?q.renderScale??1:1);
    uniforms.microcontrast.value=config.name==='earth'?q.microcontrast??0:0;uniforms.rawRender.value=config.name==='earth'?q.rawRender??0:0;
    if(config.name==='earth'){
     const key=suns[earthIndex];key.intensity=q.sunlight;solarDiagnostics=[];
     if(alternateSun){key.visible=!q.directional;alternateSun.visible=!!q.directional;alternateSun.intensity=q.sunlight;alternateSun.position.set(...q.sunDirection);}
    }
    // Theia's captured key is almost along the preview camera's +Z
    // axis. Keep that relative angle as the tactical camera orbits.
    // A fixed world-space key can leave the whole visible globe dark.
    // Earth's tactical point key stays at the board centre, independent of camera.
    if(config.name==='theia'){const sun=suns[renderProfiles.indexOf(config)];sun.position.set(...q.sunDirection).applyQuaternion(viewRotation);}
    for(const key of ['exposure','saturation','bloom','sharpen','brightness','bloomRadius'])uniforms[key].value=q[key];
    uniforms.earthRadiance.value=config.name==='earth'?1:0;
    uniforms.detailGain.value=q.detailGain??.25;uniforms.displaySharpen.value=q.displaySharpen??0;uniforms.filmicLumaMix.value=q.filmicLumaMix??0;
    uniforms.threshold.value=q.bloomThreshold;uniforms.filmicMode.value=q.filmic?1:0;uniforms.aberration.value=q.chromaticAberration;
    camera.layers.mask=1<<config.layer;renderer.setRenderTarget(activeTarget);renderer.setClearColor(0,0);
    renderer.clear(true,true,true);
    const roots=config.name==='earth'&&q.solarMode===1&&alternateSun&&Array.isArray(enabled?.earthRoots)?enabled.earthRoots:[];
    if(roots.length){
     // Each Earth has a different direction towards the battlefield. Keep
     // all bodies in the same HDR/depth target, with exactly one sun per draw.
     const visibility=roots.map(root=>root.visible);
     try{
      roots.forEach(root=>{root.visible=false;});
      for(let i=0;i<roots.length;i++){
       if(!visibility[i])continue;
       const root=roots[i];root.visible=true;root.getWorldPosition(solarCentre);
       const centre=solarCentre.toArray(),direction=earthSolarDirection(centre,earthLightOrigin,q.solarAzimuth,q.solarElevation);
       alternateSun.position.set(...direction);solarDiagnostics.push({centre,direction,mode:'board-directional'});
       renderer.render(scene,camera);root.visible=false;
      }
     }finally{roots.forEach((root,i)=>{root.visible=visibility[i];});}
    }else{
     if(config.name==='earth')solarDiagnostics.push({mode:q.directional?'captured-directional':'tactical-point',direction:q.directional?q.sunDirection:null});
     renderer.render(scene,camera);
    }
    renderer.setRenderTarget(oldTarget);renderer.setClearColor(clearColour,oldAlpha);
    // Avoid applying SrcAlpha twice to Earth radiance. Other profiles are unchanged.
    material.blending=config.name==='earth'?THREE.CustomBlending:THREE.NormalBlending;
    material.blendEquation=THREE.AddEquation;material.blendSrc=THREE.OneFactor;material.blendDst=THREE.OneMinusSrcAlphaFactor;
    material.blendEquationAlpha=THREE.AddEquation;material.blendSrcAlpha=THREE.OneFactor;material.blendDstAlpha=THREE.OneMinusSrcAlphaFactor;
    renderer.render(screen,screenCamera);
   }
   camera.layers.mask=mask&~PROFILE_MASK;renderer.render(scene,camera);
  }finally{
   camera.layers.mask=mask;renderer.autoClear=autoClear;renderer.info.autoReset=autoReset;
   renderer.setRenderTarget(oldTarget);renderer.setClearColor(clearColour,oldAlpha);
  }
 }
 return {render,earthSolarDiagnostics:()=>solarDiagnostics,setEarthProfile(next){Object.assign(p,next);},dispose(){if(disposed)return;disposed=true;releaseTarget();for(const sun of [...suns,...(alternateSun?[alternateSun]:[])]){scene.remove(sun);sun.dispose();}geometry.dispose();material.dispose();}};
}
