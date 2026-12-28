import {mountDeck} from './raider-carrier-deck.mjs';
import {framebufferPixelRatio} from './tactical-graphics.mjs';
import {createDemandAnimation,hasAnimatedMotion} from './demand-animation.mjs';
import {createTacticalRenderScheduler} from './tactical-render-scheduler.mjs';
import {graphicsDiagnostics} from './graphics-diagnostics.mjs';
import {webglContextAudit} from './webgl-context-audit.mjs';
import {renderFrequencyAudit} from './render-frequency-audit.mjs';
import {captureGraphicsCapabilities} from './graphics-capabilities.mjs';
import {useUiWorkspace} from './UiWorkspace.jsx';
import {createMovementPreviewLayer} from './movement-preview-3d.js';
import {mapUnitSize} from './map-unit-size.mjs';
import {ShipIndicatorLegend} from './ShipMapIndicators.jsx';
import {shipMapDirections,shipMapIndicatorAngles,MAP_FACING_COLOUR,MAP_TRAVEL_COLOUR} from '../shared/ship-map-indicators.mjs';
import {jumpFacingHandles} from './jump-placement-ui.mjs';
import {createJumpPlacementLayer} from './jump-placement-3d.js';
import TacticalGraphicsSelect from './TacticalGraphicsSelect.jsx';
import {GRAPHICS_PROFILES,resolveGraphics,graphicsPixelRatio,tacticalContextGuard} from './tactical-graphics.mjs';
import {terrainDisplayObjects,normalisePlanetQuality} from '../shared/terrain-models.mjs';
import {createTerrainModelLayer} from './terrain-model-layer.js';
import {scenarioMapCells,SCENARIO_CELL_COLOURS} from '../shared/planet-cracker-scenario-ui.mjs';
import {ScenarioMapLegend} from './ScenarioMapOverlay.jsx';
import {installViewerWheel} from './viewer-wheel.mjs';
import {isMapLongPress} from './map-scs-gesture.mjs';
import {createJumpPointAnimator} from './jump-point-effects-3d.js';
import {reconcileSceneUnits,clearSceneUnits,makeInstancedFormation,disposeFormationInstances,fighterFormationAudit,createUnitInstancePool,unitPickId} from './map-unit-scene.mjs';
import {createEarthRenderPass,EARTH_4F_DEFAULT,EARTH_4F_BASELINE,EARTH_4G_DEFAULT,EARTH_4G_NEUTRAL,EARTH_4H_DEFAULT,EARTH_4H_FIELDS,EARTH_4H_LIGHT_DEFAULT,earth4HRenderProfile,sanitiseEarth4H} from './earth-render-profile.js';
import {applyEarth4FMaterials} from './earth-sketchfab-materials.js';
import {mapUnitLayout,MAP_MODEL_SCALE} from '../shared/map-unit-layout.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {tacticalShuttleModel,hullAssets,tacticalHullModel,tacticalHullModelKey,tacticalFighterModel,tacticalFighterModelKey,activeFighterSlots,fighterDisplayPosition,MODEL_DEFAULTS,tacticalModelYaw,modelYawCorrection,WHITE_STAR_MODEL_URL,SHUTTLE_VISUAL_SIZE} from '../shared/ship-assets.mjs';
import {acquireModelAsset,modelCacheStats} from './model-loaders.js';
import {prepareTacticalHull,isHorizontalStation} from './showcase-model-geometry.js';
import {tacticalAsset,chooseDetailFocus,projectedModelPixels} from '../shared/tactical-models.mjs';
import {compressedTacticalChoices} from '../shared/gpu-models.mjs';
import {createKtx2Loader,supportsGpuTextures} from './ktx2-support.js';
import MapNavigation,{useMapNavigation,MapTools,MapFooter} from './MapNavigation.jsx';
import {MAP_PRESETS,boardHexes,boardHexAt,boardCentre} from '../shared/battle-setup.mjs';
import {tirrithCelestialPlacement,tirrithBackgroundDisplay} from '../shared/terrain-models.mjs';
import {hexWorld,mapCameraTarget,orbitCameraScale,orbitCameraPosition,cameraTargetHeight,landscapeMapExtents,landscapePoint} from '../shared/map-camera.mjs';
import {createWeaponAnimator} from './weapon-effects-3d.js';
import React,{useEffect,useRef,useState} from 'react';
import {mapEnvironment} from '../shared/map-environment.mjs';
import {createTacticalSky,tacticalSkyKind} from './hyperspace-background.js';
import {mapVisualKind} from '../shared/map-visual-settings.mjs';
import * as THREE from 'three';
import {DEFAULT_VORCHAN_MODEL_ID} from '../shared/vorchan-models.mjs';
import {applyVorchanColourScheme,getVorchanMaterial} from './vorchanMaterial.js';
const hexPoint=hexWorld;
// Presentation scale only; game hexes and unit statistics remain unchanged.
// Wrap, rather than overwrite, existing transforms and keep the tactical hex anchor.
function normaliseMapObject(object,target){
 const pivot=new THREE.Group();pivot.add(object);pivot.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(pivot),size=bounds.getSize(new THREE.Vector3()),centre=bounds.getCenter(new THREE.Vector3());
 const extent=Math.max(size.x,size.y,size.z);if(!Number.isFinite(extent)||extent<=0)throw Error('Invalid model bounds');
 pivot.position.set(-centre.x,-bounds.min.y,-centre.z);
 const group=new THREE.Group();group.add(pivot);group.scale.setScalar(target/extent);return group;
}
function makeVorchan(){
 const g=new THREE.Group(),purple=getVorchanMaterial(),hull=purple,trim=purple,dark=new THREE.MeshStandardMaterial({color:0x302638,metalness:.12,roughness:.8}),engine=new THREE.MeshBasicMaterial({color:0x69c7ff});
 const poly=(pts,material,height=.6)=>{const s=new THREE.Shape();s.moveTo(pts[0][0],pts[0][1]);pts.slice(1).forEach(p=>s.lineTo(...p));s.closePath();const geo=new THREE.ExtrudeGeometry(s,{depth:height,bevelEnabled:true,bevelSize:.12,bevelThickness:.08,bevelSegments:1});geo.rotateX(-Math.PI/2);const m=new THREE.Mesh(geo,material);g.add(m);return m;};
 poly([[0,-8],[-1.4,-4],[-2,-1],[-5.7,3],[-4.8,5],[-1.3,3.4],[0,7],[1.3,3.4],[4.8,5],[5.7,3],[2,-1],[1.4,-4]],purple,1);
 poly([[0,-7],[-.55,-3.3],[-1.1,1],[0,4.2],[1.1,1],[.55,-3.3]],hull,1.2);
 for(const sign of [-1,1]){poly([[sign*1.6,-1],[sign*5,3],[sign*4.6,3.6],[sign*1.2,1.5]],trim,.35);const e=new THREE.Mesh(new THREE.CylinderGeometry(.5,.7,1.2,10),dark);e.rotation.x=Math.PI/2;e.position.set(sign*1.4,.5,4.7);g.add(e);const glow=new THREE.Mesh(new THREE.CircleGeometry(.45,12),engine);glow.rotation.x=-Math.PI/2;glow.position.set(sign*1.4,.65,5.36);g.add(glow);}
 g.scale.setScalar(.72);return g;
}
function makeLinerToken(){const g=new THREE.Group(),shape=new THREE.Shape(),points=[[-2,-10],[2,-10],[2,-7],[5,-5],[5,0],[8,4],[8,10],[3,7],[3,11],[1,11],[1,8],[-1,8],[-1,11],[-3,11],[-3,7],[-8,10],[-8,4],[-5,0],[-5,-5],[-2,-7]];points.forEach(([x,y],i)=>i?shape.lineTo(x,-y):shape.moveTo(x,-y));shape.closePath();const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}),new THREE.MeshStandardMaterial({color:0x9dbcc4,metalness:.2,roughness:.7}));mesh.rotation.x=-Math.PI/2;mesh.scale.setScalar(.75);g.add(mesh);return g;}
function makePrimusToken(){const g=new THREE.Group(),shape=new THREE.Shape();const points=[[-3,-10],[-1,-10],[-1,-3],[1,-3],[1,-10],[3,-10],[4,-2],[10,4],[9,7],[3,5],[2,11],[-2,11],[-3,5],[-9,7],[-10,4],[-4,-2]];points.forEach(([x,y],i)=>i?shape.lineTo(x,-y):shape.moveTo(x,-y));shape.closePath();const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}),new THREE.MeshStandardMaterial({color:0x805ba4,metalness:.35,roughness:.6}));mesh.rotation.x=-Math.PI/2;g.add(mesh);return g;}

const fighterGeometry=new THREE.BufferGeometry();
fighterGeometry.setAttribute('position',new THREE.Float32BufferAttribute([
 0,0,-2, -2.4,0,-1, -1.5,0,1.3,
 0,0,-2, -1.5,0,1.3, 0,0,2,
 0,0,-2, 2.4,0,-1, 1.5,0,1.3,
 0,0,-2, 1.5,0,1.3, 0,0,2,
 0,.65,-.8, -1.5,0,1.3, 0,0,2,
 0,.65,-.8, 0,0,2, 1.5,0,1.3
],3));fighterGeometry.computeVertexNormals();
const fighterMaterial=new THREE.MeshStandardMaterial({color:0x8062b0,metalness:.45,roughness:.48,side:THREE.DoubleSide});
const sentriMaterial=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.45,roughness:.48,side:THREE.DoubleSide});
function colourSentri(g){
 g.computeBoundingBox();const b=g.boundingBox,p=g.attributes.position,colors=[];
 for(let i=0;i<p.count;i++){
  const x=(p.getX(i)-b.min.x)/(b.max.x-b.min.x),y=Math.abs(p.getY(i)),z=Math.abs(p.getZ(i))/(Math.max(Math.abs(b.min.z),Math.abs(b.max.z))||1);
  const shade=.83+.17*Math.cos(z*12+x*8)**2;
  let rgb=[117*shade,83*shade,166*shade];
  if(Math.abs(Math.sin((x+z*.32)*25))<.10||Math.abs(Math.sin(z*21))<.07)rgb=rgb.map(v=>v*.55);
  if(z>.88)rgb=[150,137,174];
  if(z<.10&&y>(b.max.y-b.min.y)*.32&&p.getY(i)>0)rgb=[35,54,76];
  const col=new THREE.Color().setRGB(...rgb.map(v=>v/255),THREE.SRGBColorSpace);colors.push(col.r,col.g,col.b);
 }
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
}
function makeFighterFormation(flight,fighterGeometries,instancing=true){
 const config=tacticalFighterModel(flight),positions=config.formation,loaded=fighterGeometries.get(tacticalFighterModelKey(flight,config));
 const slots=activeFighterSlots(flight).flatMap(slot=>{const display=fighterDisplayPosition(config,slot);return positions[slot-1]&&display?[{slot,display}]:[];});
 const create=()=>{const mesh=loaded?loaded():new THREE.Mesh(fighterGeometry,fighterMaterial);if(!loaded)mesh.scale.setScalar(config.mapSize/4.8);return mesh;};
 if(instancing&&slots.length>1){const instanced=makeInstancedFormation(create(),slots);if(instanced)return instanced;}
 // Single craft and unsupported special materials/mesh types retain the
 // original presentation, including exact non-contiguous slot positions.
 const group=new THREE.Group();
 for(const {display} of slots){const mesh=create(),[x,height,z,pitch,bank]=display;mesh.position.set(x,1+height,z);mesh.rotation.set(pitch,0,bank);group.add(mesh);}
 return group;
}

function makeShuttleToken(){const group=new THREE.Group(),body=new THREE.Mesh(new THREE.ConeGeometry(3,9,3),new THREE.MeshStandardMaterial({color:0xffd98a}));body.rotation.x=-Math.PI/2;body.position.y=2;group.add(body);return group;}
function makePatrolToken(){const g=new THREE.Group(),ring=new THREE.Mesh(new THREE.TorusGeometry(10,0.7,8,32),new THREE.MeshBasicMaterial({color:0x77d9bb}));ring.rotation.x=Math.PI/2;g.add(ring);const marker=new THREE.Mesh(new THREE.OctahedronGeometry(3),new THREE.MeshBasicMaterial({color:0x77d9bb}));marker.position.y=4;g.add(marker);return g;}
function makeBallisticToken(){const g=new THREE.Group(),ring=new THREE.Mesh(new THREE.TorusGeometry(15,0.8,8,40),new THREE.MeshBasicMaterial({color:0xffb15b}));ring.rotation.x=Math.PI/2;g.add(ring);const marker=new THREE.Mesh(new THREE.OctahedronGeometry(3),new THREE.MeshBasicMaterial({color:0xffcf91}));marker.position.y=5;g.add(marker);return g;}

export default function Map3D({ships,selected,actingId,setSelected,onOpenShipSheet,preset='standard',modelId=DEFAULT_VORCHAN_MODEL_ID,volley,environment,onRenderAudit,onPerformanceSample,auditFighters=false,auditTokens=false,useTacticalModels=true,useGpuCompression=true,preferGpuTextures=true,scenarioObjects,planetCrackerOptions,terrainHazards=[],turn=null,tacticalGraphics,onTacticalGraphicsChange,onGraphicsUnavailable,assetVerificationTier,benchmarkRenderer,hyperspaceSettings,mapVisualSettings,jumpPicker}){
 // Diagnostic-only comparison switch. Ordinary game callers always use the combined renderer.
 const {preferences,preview}=useUiWorkspace();
 const diagnosticMode=onPerformanceSample&&['baseline','instancing'].includes(benchmarkRenderer)?benchmarkRenderer:'combined';
 const instanceUnits=diagnosticMode!=='baseline';
 const theme=mapEnvironment(environment);
 const graphicsId=tacticalGraphics===undefined?null:resolveGraphics(tacticalGraphics,typeof navigator==='undefined'?{}:navigator),graphics=graphicsId?GRAPHICS_PROFILES[graphicsId]:null;
 const [whirlpoolBoundaries,setWhirlpoolBoundaries]=useState(true);
 // Development panel is opt-in and local to this map. No battle/server state changes.
 const earthEditor=typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('earthCalibration')==='1';
 const [earthSettings,setEarthSettings]=useState(()=>({...EARTH_4H_DEFAULT}));
 const earthSettingsRef=useRef(earthSettings);earthSettingsRef.current=earthSettings;
 const visualKind=mapVisualKind(environment,terrainHazards),settings=mapVisualSettings??(visualKind==='hyperspace'?hyperspaceSettings:undefined);
 const visualSettingsRef=useRef(settings);visualSettingsRef.current=settings;
 const [gravityVisible,setGravityVisible]=useState(()=>{try{return localStorage.getItem('b5w_gravity_flow')!=='off';}catch{return true;}});
 // Live maps have one quality authority; standalone asset-verification fixtures may request an explicit tier only without app graphics.
 const planetQuality=graphics?.planet??normalisePlanetQuality(assetVerificationTier);
 const volleyRef=useRef(volley);volleyRef.current=volley;
 const mount=useRef(null),engine=useRef(null),[modelStatus,setModelStatus]=useState('Loading model');
 const map=MAP_PRESETS[preset]||MAP_PRESETS.standard,dims=[map.columns,map.rows];
 const navigation=useMapNavigation(selected,dims[1],true,ships,dims[0],map.shape,actingId),viewRef=useRef(navigation.view);viewRef.current=navigation.view;
 const terrainObjects=terrainDisplayObjects(terrainHazards,scenarioObjects),scenarioCells=scenarioMapCells(map,terrainObjects,planetCrackerOptions,selected??null);
 const inputs=useRef(null);inputs.current={ships,selected,actingId,setSelected:id=>{if(id===null)navigation.releaseFocus();setSelected(id);},onOpenShipSheet,zoomBy:navigation.zoomBy,scenarioCells,terrainHazards,planetQuality,gravityVisible,turn,scenarioObjects,whirlpoolBoundaries,onGraphicsUnavailable,jumpPicker,preferences,preview};
 const auditRef=useRef(onRenderAudit);auditRef.current=onRenderAudit;
 const performanceRef=useRef(onPerformanceSample);performanceRef.current=onPerformanceSample;
 const drag=useRef(null);
 const pointerDown=e=>{if(e.button!==0||!e.isPrimary)return;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false,startedAt:Date.now(),pointerType:e.pointerType};e.currentTarget.setPointerCapture(e.pointerId);};
 const pointerMove=e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;if(!d.moved&&Math.hypot(e.clientX-d.startX,e.clientY-d.startY)<5)return;d.moved=true;navigation.rotate(e.clientX-d.x,e.clientY-d.y);d.x=e.clientX;d.y=e.clientY;e.currentTarget.classList.add('is-orbiting');};
 const finishPointer=(e,pick=false)=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;drag.current=null;e.currentTarget.classList.remove('is-orbiting');if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);if(pick&&!d.moved&&Math.hypot(e.clientX-d.startX,e.clientY-d.startY)<5){const sheet=!!onOpenShipSheet&&isMapLongPress(d,e.clientX,e.clientY,Date.now());engine.current?.pickAt(e.clientX,e.clientY,sheet);}};
 useEffect(()=>{
  const host=mount.current;if(!host)return;
  let renderer;try{renderer=new THREE.WebGLRenderer({antialias:graphics?.antialias??true,alpha:true});}catch(error){graphicsDiagnostics.failed(error?.message??'WebGL unavailable',true);webglContextAudit.failed('tactical',error?.message);setModelStatus('WebGL unavailable');inputs.current.onGraphicsUnavailable?.();return;}
  const gl=renderer.getContext();
  const limits=new Map();for(const key of [gl.MAX_RENDERBUFFER_SIZE,gl.MAX_VIEWPORT_DIMS]){try{limits.set(key,gl.getParameter(key));}catch{}}
  const framebufferLimits={MAX_RENDERBUFFER_SIZE:gl.MAX_RENDERBUFFER_SIZE,MAX_VIEWPORT_DIMS:gl.MAX_VIEWPORT_DIMS,getParameter:key=>limits.get(key)};
  const pixelRatio=(w,h)=>framebufferPixelRatio(graphics?graphicsPixelRatio(graphics,w,h,window.devicePixelRatio||1):Math.min(window.devicePixelRatio||1,2),w,h,framebufferLimits);
  renderer.setPixelRatio(pixelRatio(host.clientWidth,host.clientHeight));host.dataset.tacticalGraphics=graphicsId??'legacy';host.dataset.renderPixelRatio=String(renderer.getPixelRatio());renderer.setSize(host.clientWidth,Math.max(1,host.clientHeight));renderer.setClearColor(0x000000,0);host.appendChild(renderer.domElement);captureGraphicsCapabilities(renderer.getContext());
  graphicsDiagnostics.opened({device:navigator.userAgent,profile:graphicsId??'legacy',webgl:renderer.getContext().getParameter(renderer.getContext().VERSION)});
  const contextAudit=webglContextAudit.open('tactical');
  const contextGuard=tacticalContextGuard(reason=>{graphicsDiagnostics.failed(reason);contextAudit.lose(reason);host.dataset.webglFailure=reason;setModelStatus('WebGL context lost');inputs.current.onGraphicsUnavailable?.();});const lost=e=>contextGuard.lose(e);renderer.domElement.addEventListener('webglcontextlost',lost);
  // Keep the board as a background, physically below the tactical object plane.
  // No change to ship positions, rings, weapon origins or celestial placement.
  const boardScene=new THREE.Scene(),boardY=-4;
  const skyKind=tacticalSkyKind(visualKind),sky=createTacticalSky(THREE,{kind:visualKind,resolution:skyKind==='normal-space'?(graphicsId==='performance'?512:1024):(graphicsId==='performance'?256:graphicsId==='high'?640:384)});
  if(visualSettingsRef.current)sky.setSettings(visualSettingsRef.current);
  boardScene.add(sky.mesh);
  host.dataset.tacticalSky=sky.kind;host.dataset.tacticalSkyTime='0';
  host.dataset.hyperspaceBackground=sky.kind==='hyperspace'?'procedural':'off';host.dataset.hyperspaceTime='0';
  const jumpPlacementLayer=createJumpPlacementLayer(boardScene,boardY);
  const movementPreviewLayer=createMovementPreviewLayer(boardScene,boardY);
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-150,150,90,-90,.1,2000);
  scene.add(new THREE.AmbientLight(0xb2c4ff,2));const light=new THREE.DirectionalLight(0xffffff,2.5);light.position.set(50,120,40);scene.add(light);
  const [cols,rows]=dims;
  const geometry=new THREE.BufferGeometry(),points=[];
  for(const {q,r} of boardHexes(map)){const p=hexPoint(q,r);for(let k=0;k<6;k++){const a=(60*k-30)*Math.PI/180,b=(60*(k+1)-30)*Math.PI/180;points.push(p.x+12*Math.cos(a),0,p.z+12*Math.sin(a),p.x+12*Math.cos(b),0,p.z+12*Math.sin(b));}}
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));const grid=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:theme.grid,transparent:true,opacity:.72,depthWrite:false}));grid.position.y=boardY;grid.renderOrder=3;boardScene.add(grid);host.dataset.boardPlaneY=String(boardY);
  const fighterGeometries=new Map(),fighterLoaded=new Map();const shuttleFactories=new Map();const hullFactories=new Map(),hullLoaded=new Map(),shuttleLoaded=new Map(),fullFactories=new Map(),failedDetails=new Set();
  let detailFocus=null;
  const variant=model=>useTacticalModels?tacticalAsset(model):model;
  const leases=new Map();
  let decoder=null,decoderUsers=0;
  const gpuSupported=useGpuCompression&&preferGpuTextures&&supportsGpuTextures(renderer);
  function disposeDecoderWhenIdle(){if(!alive&&!decoderUsers&&decoder){decoder.dispose();decoder=null;}}
  function releaseAsset(key){const lease=leases.get(key);leases.delete(key);lease?.release();}
  async function loadOwned(key,model){
   if(!alive)throw Error('Scene closed');
   const compressed=!!model.ktx2;
   if(compressed){decoder??=createKtx2Loader(renderer);decoderUsers++;}
   let lease;
   try{lease=acquireModelAsset(compressed?{...model,ktx2Loader:decoder}:model);leases.set(key,lease);const source=await lease.ready;if(!alive||leases.get(key)!==lease)throw Error('Scene asset released');return source;}
   catch(error){if(lease&&leases.get(key)===lease)releaseAsset(key);throw error;}
   finally{if(compressed){decoderUsers--;disposeDecoderWhenIdle();}}
  }
  async function loadBase(key,model){
   const low=variant(model),choices=useGpuCompression?compressedTacticalChoices(low,{gpu:gpuSupported}):[low];
   if(low.url!==model.url)choices.push(model);
   let error;
   for(const asset of choices){if(!alive)break;try{return {source:await loadOwned(key,asset),asset};}catch(e){error=e;}}
   throw error??Error('Scene closed');
  }
  const liveHulls=()=>new Set(layout.filter(({unit:s})=>!['jump-point','ballistic-marker','fighter-flight','shuttle'].includes(s.kind)).map(({unit:s})=>tacticalHullModelKey(s)));
  const liveFighters=()=>new Set(layout.filter(({unit:s})=>s.kind==='fighter-flight').map(({unit:s})=>tacticalFighterModelKey(s)));
  const liveShuttles=()=>new Set(layout.filter(({unit:s})=>s.kind==='shuttle').map(({unit:s})=>tacticalShuttleModel(s)?.id));
  const focusHull=()=>tacticalHullModelKey(layout.find(e=>e.unit.id===detailFocus)?.unit);
  function releaseUnused(){
   const hulls=liveHulls(),fighters=liveFighters(),shuttles=liveShuttles(),focused=focusHull();
   // Called after reconciliation removes instances using obsolete factories.
   for(const id of fullFactories.keys())if(id!==focused){fullFactories.delete(id);releaseAsset('detail:'+id);}
   for(const id of hullFactories.keys())if(!hulls.has(id)){hullFactories.delete(id);hullLoaded.delete(id);releaseAsset('h:'+id);}
   for(const id of fighterGeometries.keys())if(!fighters.has(id)){fighterGeometries.delete(id);fighterLoaded.delete(id);releaseAsset('f:'+id);}
   for(const id of shuttleFactories.keys())if(!shuttles.has(id)){shuttleFactories.delete(id);shuttleLoaded.delete(id);releaseAsset('s:'+id);}
  }
  const ray=new THREE.Raycaster(),mouse=new THREE.Vector2(),pick=[],instances=new Map(),unitPool=createUnitInstancePool(scene);
  let layout=[],connectorKey='';
  const connectorGeometry=new THREE.BufferGeometry();
  connectorGeometry.setAttribute('position',new THREE.Float32BufferAttribute([],3));
  const connectorMaterial=new THREE.LineBasicMaterial({color:theme.grid,transparent:true,opacity:.45,depthWrite:false});
  const connectorLines=new THREE.LineSegments(connectorGeometry,connectorMaterial);connectorLines.position.y=boardY;connectorLines.renderOrder=4;boardScene.add(connectorLines);
  const renderSize=new THREE.Vector2(),extents=landscapeMapExtents(cols,rows,72,map.shape),minRadius=Math.hypot(extents.width,extents.depth)+100;
  let jumpAnimator=null;
  const boardMid=boardCentre(map),earthKey=hexPoint(boardMid.q,boardMid.r);
  const earthLightOrigin=[earthKey.x,0,earthKey.z];
  host.dataset.earthLightOrigin=JSON.stringify(earthLightOrigin);
  const earthPass=createEarthRenderPass(renderer,scene,camera,{underlayScene:boardScene,earthLightOrigin,earthProfile:earth4HRenderProfile(earthSettingsRef.current)});
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const draw=()=>{
   const time=performance.now()/1000;
   for(const [id,entry] of instances){
    const {pivot,model,ring}=entry;
    const animation=inputs.current.preferences.animation;
    entry.deck?.tick(time,reducedMotion.matches||animation==='instant');
    if(ring.userData.baseScale)ring.scale.setScalar(ring.userData.baseScale);
    if(pivot.visible)pivot.rotation.y=(pivot.userData.direction||0)*(reducedMotion.matches||animation==='instant'?0:-time*(animation==='fast'?4:2));
    if(!model.userData.stationHorizontal&&model.userData.mapRolling&&!reducedMotion.matches&&animation!=='instant')model.rotation.z=time*Math.PI*(animation==='fast'?2:1);
   }
  if(performanceRef.current&&inputs.current.jumpPicker){const p=inputs.current.jumpPicker,project=(x,z)=>{const v=new THREE.Vector3(x,boardY,z).project(camera);return {x:(v.x+1)/2,y:(1-v.y)/2};};host.dataset.jumpPlacementProbe=JSON.stringify({cells:p.cells.map(c=>{const w=hexPoint(c.q,c.r);return {...c,...project(w.x,w.z)};}),handles:jumpFacingHandles(p.chosen).map(h=>({facing:h.facing,...project(h.x,h.z)}))});}else delete host.dataset.jumpPlacementProbe;sky.refresh(renderer,camera);host.dataset.tacticalSkyTime=String(sky.time);if(sky.kind==='hyperspace')host.dataset.hyperspaceTime=String(sky.time);const earth=Number(host.dataset.terrainEarthProfileCount||0)>0,theia=Number(host.dataset.terrainTheiaProfileCount||0)>0,blackHole=Number(host.dataset.terrainBlackHoleProfileCount||0)>0;earthPass.render({earth,theia,blackHole,earthRoots:earth?terrainLayer.earthRoots():[]});host.dataset.earthSolarDiagnostics=JSON.stringify(earth?earthPass.earthSolarDiagnostics():[]);host.dataset.blackHoleFinalRender=String(blackHole);host.dataset.earthFinalRender=String(earth);host.dataset.theiaFinalRender=String(theia);};
  renderFrequencyAudit.configure(graphicsId??'legacy');
  const sampleGraphics=()=>{const {render,memory}=renderer.info;graphicsDiagnostics.frame({resolution:renderer.domElement.width+' × '+renderer.domElement.height,pixelRatio:renderer.getPixelRatio(),calls:render.calls,triangles:render.triangles,geometries:memory.geometries,textures:memory.textures});};
  const submitRender=()=>{if(!contextGuard.canRender(renderer.getContext())){renderFrequencyAudit.blocked();return;}const probe=performanceRef.current;if(!probe){const start=performance.now();draw();renderFrequencyAudit.draw(performance.now()-start);sampleGraphics();return;}const start=performance.now();draw();const elapsed=performance.now()-start;renderFrequencyAudit.draw(elapsed);sampleGraphics();const {render:stats,memory}=renderer.info;const fighterStats={flights:0,slots:0,instancedFlights:0,batches:0};for(const {unit:s} of layout){if(s.kind!=='fighter-flight')continue;const entry=instances.get(s.id);if(!entry)continue;const audit=fighterFormationAudit(entry.model);fighterStats.flights++;fighterStats.slots+=audit.formationCount;if(audit.fighterInstanced)fighterStats.instancedFlights++;fighterStats.batches+=audit.fighterDrawBatches;}probe({diagnosticMode,fighterStats,cpuRenderMs:elapsed,calls:stats.calls,triangles:stats.triangles,lines:stats.lines,geometries:memory.geometries,textures:memory.textures,units:instances.size,hullFactories:hullFactories.size,fighterFactories:fighterGeometries.size,shuttleFactories:shuttleFactories.size,pooledUnits:unitPool.stats(),modelCache:modelCacheStats(),jumpVortices:jumpAnimator?.snapshot()??[]});};
  const scheduler=createTacticalRenderScheduler({draw:submitRender,maxFps:graphics?.fps??Infinity,requestFrame:fn=>window.requestAnimationFrame(fn),cancelFrame:id=>window.cancelAnimationFrame(id),canRender:()=>contextGuard.canRender(renderer.getContext()),onBlocked:()=>renderFrequencyAudit.blocked(),onCoalesced:()=>renderFrequencyAudit.coalesced()});
  const render=(reason='other')=>{renderFrequencyAudit.request(typeof reason==='string'?reason:'other');scheduler.request();};
  const terrainLayer=createTerrainModelLayer({scene,map,render:()=>render('terrain'),host,graphics,maxTextureSize:renderer.capabilities.maxTextureSize,maxAnisotropy:renderer.capabilities.getMaxAnisotropy(),earth4FSettings:()=>earthSettingsRef.current,blackHoleSettings:()=>visualSettingsRef.current,legacyMeteorVariants:diagnosticMode!=='combined'});
  const updateTerrain=()=>terrainLayer.update(inputs.current.terrainHazards,inputs.current.planetQuality,inputs.current.turn,inputs.current.scenarioObjects,inputs.current.ships);
  const updateGravityVisibility=()=>terrainLayer.setGravityVisible(inputs.current.gravityVisible);
  const updateWhirlpoolBoundaries=()=>terrainLayer.setWhirlpoolBoundariesVisible(inputs.current.whirlpoolBoundaries);
  const overlay=new THREE.Group();overlay.position.y=boardY;boardScene.add(overlay);
  const clearOverlay=()=>{for(const m of [...overlay.children]){overlay.remove(m);m.geometry.dispose();m.material.dispose();}};
  const updateScenarioOverlay=()=>{clearOverlay();const cells=inputs.current.scenarioCells;for(const type of Object.keys(SCENARIO_CELL_COLOURS)){const vertices=[];for(const cell of cells){if(type==='beam'?!cell.beam:(cell.terrainKind??cell.category)!==type)continue;const p=hexPoint(cell.q,cell.r),radius=type==='beam'?11.5:10.5,y=type==='beam'?.02:0;for(let i=0;i<6;i++){const a=(60*i-30)*Math.PI/180,b=(60*(i+1)-30)*Math.PI/180;vertices.push(p.x,y,p.z,p.x+radius*Math.cos(a),y,p.z+radius*Math.sin(a),p.x+radius*Math.cos(b),y,p.z+radius*Math.sin(b));}}if(vertices.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));const m=new THREE.MeshBasicMaterial({color:SCENARIO_CELL_COLOURS[type],opacity:type==='beam'?.48:.4,transparent:true,depthWrite:false,side:THREE.DoubleSide});const mesh=new THREE.Mesh(g,m);mesh.renderOrder=type==='beam'?2:1;overlay.add(mesh);}}host.dataset.scenarioHexCount=String(cells.filter(c=>c.category).length);host.dataset.beamPreviewHexCount=String(cells.filter(c=>c.beam).length);render();};
  const updateCamera=()=>{const width=Math.max(1,host.clientWidth),height=Math.max(1,host.clientHeight),aspect=width/height,view=viewRef.current,centre=mapCameraTarget(view,inputs.current.ships,cols,rows,map.shape),baseScale=orbitCameraScale(cols,rows,aspect,view.zoom,view,map.shape),celestials=tirrithCelestialPlacement(map),backgroundCamera=orbitCameraPosition(centre,baseScale,view,minRadius),overview=celestials.length&&!view.focusId&&!view.panX&&!view.panZ&&view.zoom<=1,scale=overview?Math.max(baseScale,...celestials.map(body=>{const p=tirrithBackgroundDisplay(body,backgroundCamera),v=landscapePoint(p.x-centre.x,p.z-centre.z),a=view.yaw*Math.PI/180,r=p.radius*(p.model.id==='planet-moon'?1.25:1),x=Math.cos(a)*v.x-Math.sin(a)*v.z,z=Math.sin(a)*v.x+Math.cos(a)*v.z;return Math.max(2*(Math.abs(x)+r+72)/aspect,2*(Math.abs(z)*Math.sin(view.elevation*Math.PI/180)+r+72));}))/Math.min(1,view.zoom):baseScale;camera.left=-scale*aspect/2;camera.right=scale*aspect/2;camera.top=scale/2;camera.bottom=-scale/2;const position=orbitCameraPosition(centre,scale,view,minRadius);camera.position.set(position.x,position.y,position.z);camera.lookAt(centre.x,cameraTargetHeight(view),centre.z);camera.far=Math.max(scale*4+1000,minRadius*3,terrainLayer.farDistance()+Math.hypot(position.x,position.y,position.z)+minRadius);grid.visible=view.elevation>0;connectorLines.visible=grid.visible;for(const [id,{ring}] of instances)ring.visible=(grid.visible||inputs.current.actingId===id)&&!ring.userData.visualOnly;host.dataset.gridVisible=String(grid.visible);camera.updateProjectionMatrix();camera.updateMatrixWorld();host.dataset.cameraYaw=String(view.yaw);host.dataset.cameraElevation=String(view.elevation);host.dataset.cameraZoom=String(view.zoom);const first=boardHexAt(map,0,0),last=boardHexAt(map,0,rows-1),begin=hexPoint(first.q,first.r),end=hexPoint(last.q,last.r),a=new THREE.Vector3(begin.x,boardY,begin.z).project(camera),b=new THREE.Vector3(end.x,boardY,end.z).project(camera);host.dataset.longAxisDx=String((b.x-a.x)*aspect);host.dataset.longAxisDy=String(b.y-a.y);renderer.getSize(renderSize);const ratio=pixelRatio(width,height);if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);host.dataset.renderPixelRatio=String(ratio);if(renderSize.x!==width||renderSize.y!==height)renderer.setSize(width,height);terrainLayer.setView(camera,width,height,renderer.getPixelRatio());render('camera');};
  // Generated geometry/materials belong to this scene. Loaded GLB source
  // resources belong to the shared model cache and are never disposed here.
  const ownedGeometry=new Set([geometry,connectorGeometry]),ownedMaterial=new Set([grid.material,connectorMaterial]),templates=new Map(),pending=new Set();
  function ownTemplate(template){
   template.traverse(o=>{if(o.geometry)ownedGeometry.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)ownedMaterial.add(m);});
   return ()=>template.clone(true);
  }
  function token(key,create){if(!templates.has(key))templates.set(key,ownTemplate(create()));return templates.get(key);}
  const ringGeometry=new Map([[false,new THREE.RingGeometry(8,9,32)],[true,new THREE.RingGeometry(5,6,32)]]);
  const ringMaterial=new Map([[false,new THREE.MeshBasicMaterial({color:0x446c9c,side:THREE.DoubleSide})],[true,new THREE.MeshBasicMaterial({color:0x8bdcff,side:THREE.DoubleSide})]]);
  const actingRingMaterial=new THREE.MeshBasicMaterial({color:0xffd166,side:THREE.DoubleSide});ownedMaterial.add(actingRingMaterial);
  for(const g of ringGeometry.values())ownedGeometry.add(g);for(const m of ringMaterial.values())ownedMaterial.add(m);
  // Shared horizontal chevrons are independent of hull meshes and picking.
  const indicatorGeometry=new THREE.BufferGeometry();
  indicatorGeometry.setAttribute('position',new THREE.Float32BufferAttribute([
   0,0,-1.3, -.24,0,-.92, .24,0,-.92, 0,0,-1.06
  ],3));
  indicatorGeometry.setIndex([0,1,3,0,3,2]);indicatorGeometry.computeVertexNormals();
  const indicatorMaterials={facing:new THREE.MeshBasicMaterial({color:MAP_FACING_COLOUR,side:THREE.DoubleSide,depthTest:false}),travel:new THREE.MeshBasicMaterial({color:MAP_TRAVEL_COLOUR,side:THREE.DoubleSide,depthTest:false})};
  ownedGeometry.add(indicatorGeometry);Object.values(indicatorMaterials).forEach(m=>ownedMaterial.add(m));
  function makeIndicators(){
   const group=new THREE.Group();
   for(const kind of ['facing','travel']){const arrow=new THREE.Mesh(indicatorGeometry,indicatorMaterials[kind]);arrow.userData.indicatorKind=kind;arrow.renderOrder=5;group.add(arrow);}
   return group;
  }
  const pivotMaterial=new THREE.MeshBasicMaterial({color:0xd2a0ff,side:THREE.DoubleSide,depthTest:false});
  ownedMaterial.add(pivotMaterial);
  const guideTextures=new Map(),labelTextures=new Map();
  function labelMaterial(label){
   if(!labelTextures.has(label)){
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=48;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#101d30';ctx.fillRect(0,0,256,48);
    ctx.fillStyle='#e7f3ff';ctx.font='bold 23px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,128,24,246);
    const texture=new THREE.CanvasTexture(canvas),material=new THREE.SpriteMaterial({map:texture,depthTest:false});
    labelTextures.set(label,{texture,material});
   }
   return labelTextures.get(label).material;
  }
  function guideMaterial(score){
   if(!guideTextures.has(score)){
    const canvas=document.createElement('canvas');canvas.width=128;canvas.height=96;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#101d30';ctx.fillRect(4,4,120,88);
    ctx.strokeStyle='#93d7ff';ctx.lineWidth=5;ctx.strokeRect(4,4,120,88);
    ctx.fillStyle='#fff';ctx.font='bold 62px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(score),64,49);
    const texture=new THREE.CanvasTexture(canvas),material=new THREE.SpriteMaterial({map:texture,depthTest:false});
    guideTextures.set(score,{texture,material});
   }
   return guideTextures.get(score).material;
  }
  function makeMotionCues(){
   const pivot=new THREE.Group();
   for(let i=0;i<3;i++){
    const a=i*2*Math.PI/3,arrow=new THREE.Mesh(indicatorGeometry,pivotMaterial);
    arrow.scale.setScalar(.28);arrow.position.set(Math.sin(a),0,-Math.cos(a));
    arrow.userData.angle=a;arrow.rotation.y=-a-Math.PI/2;arrow.renderOrder=6;pivot.add(arrow);
   }
   const guide=new THREE.Sprite(new THREE.SpriteMaterial({color:0xffffff,depthTest:false}));
   ownedMaterial.add(guide.material);guide.center.set(.5,0);guide.renderOrder=7;guide.visible=false;
   const label=new THREE.Sprite(new THREE.SpriteMaterial({depthTest:false}));
   ownedMaterial.add(label.material);label.center.set(.5,0);label.visible=false;label.renderOrder=8;
   return {pivot,guide,label};
  }
  const factory=token('vorchan',makeVorchan);let alive=true;
  const detailFor=s=>s.id===detailFocus?fullFactories.get(tacticalHullModelKey(s)):undefined;
  function describe(s){
   if(s.kind==='patrol-marker'){const f=token('patrol',makePatrolToken);return {key:'patrol',asset:f,create:f};}
   if(s.kind==='ballistic-marker'){const f=token('ballistic',makeBallisticToken);return {key:'ballistic',asset:f,create:f};}
   if(s.fixedGate){const f=token('fixed-gate-pick',()=>{const g=new THREE.Group();const m=new THREE.Mesh(new THREE.CylinderGeometry(12,12,2,24),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));g.add(m);return g;});return {key:'fixed-gate-pick',asset:f,create:f};}
   if(s.kind==='jump-point')return {key:'jump:gold-v1',asset:jumpAnimator,create:()=>jumpAnimator.create(s)};
   if(s.kind==='fighter-flight'){const key='fighter:'+tacticalFighterModelKey(s)+':'+activeFighterSlots(s).join(','),f=fighterGeometries.get(tacticalFighterModelKey(s));return {key,asset:f,create:()=>makeFighterFormation(s,fighterGeometries,instanceUnits)};}
   if(s.kind==='shuttle'){const id=tacticalShuttleModel(s)?.id,f=shuttleFactories.get(id)||token('shuttle',()=>normaliseMapObject(makeShuttleToken(),SHUTTLE_VISUAL_SIZE.mapSize));return {key:'shuttle:'+id,asset:f,create:f};}
   const id=s.public_state?.libraryId,model=tacticalHullModel(s),modelKey=tacticalHullModelKey(s,model);
   const loaded=detailFor(s)||hullFactories.get(modelKey);
   const tokenType=model?.token==='primus'?'primus':hullAssets(id)?.mapToken==='civilian-passenger-liner'?'liner':'vorchan';
   const makeToken=tokenType==='primus'?makePrimusToken:tokenType==='liner'?makeLinerToken:makeVorchan;
   const fallback=model?.visualSizeCategory?token(tokenType+':'+model.mapSize,()=>normaliseMapObject(makeToken(),model.mapSize)):tokenType==='vorchan'?factory:token(tokenType,makeToken);
   const f=model?.token==='primus'?fallback:loaded||fallback;
   return {key:'hull:'+modelKey,asset:f,create:f};
  }
  const removeUnit=({model,ring,indicators,pivot,guide,label,deck})=>{deck?.dispose();jumpAnimator.removeFixedGate(model);disposeFormationInstances(model);scene.remove(ring);scene.remove(indicators,pivot,guide);if(model.userData.jumpPoint&&alive)jumpAnimator.retire(model);else scene.remove(model);};
  const motionAnimation=createDemandAnimation({active:()=>alive&&!document.hidden&&!reducedMotion.matches&&contextGuard.canRender(renderer.getContext())&&inputs.current.preferences.animation!=='instant'&&(hasAnimatedMotion(instances)||Array.from(instances.values()).some(e=>e.deck?.active)),draw:()=>render('motion'),interval:graphics?Math.ceil(1000/graphics.fps):33});
  const refreshMotion=()=>motionAnimation.refresh();
  document.addEventListener('visibilitychange',refreshMotion);reducedMotion.addEventListener('change',refreshMotion);
  function redraw(){
   reconcileSceneUnits(instances,layout,{
    describe,
    create:({unit:s},descriptor,id)=>{
     const model=descriptor.create(),meshes=[];
     const deck=s.carrierFlights?mountDeck(model):null;
     if(!['jump-point','ballistic-marker'].includes(s.kind))model.scale.multiplyScalar(MAP_MODEL_SCALE);
     model.traverse(o=>{if(o.isMesh){o.userData.shipId=id;meshes.push(o);}});
     const ring=new THREE.Mesh(ringGeometry.get(s.kind==='shuttle'),ringMaterial.get(false));ring.userData.mapRing=true;ring.userData.visualOnly=!!s.visualOnly;ring.rotation.x=-Math.PI/2;
     const indicators=makeIndicators(),{pivot,guide,label}=makeMotionCues();scene.add(model,ring,indicators,pivot,guide,label);return {model,ring,meshes,indicators,pivot,guide,label,deck};
    },
    update:({model,ring,indicators,pivot,guide,label,deck},{unit:s,x,z,stackHeight,size},id)=>{
     deck?.sync(s.carrierFlights??[],performance.now()/1000,reducedMotion.matches?'instant':inputs.current.preferences.animation);
     const motion=s.public_state?.mapMotion,score=s.public_state?.movementGuide?.score;
     pivot.position.set(x,.4+stackHeight,z);pivot.scale.setScalar(Math.max(2.5,size*.58));
     pivot.visible=inputs.current.preferences.pivot&&!!motion?.pivotDirection;pivot.userData.direction=motion?.pivotDirection??0;
     for(const arrow of pivot.children)arrow.rotation.y=-arrow.userData.angle-Math.PI/2+(pivot.userData.direction<0?Math.PI:0);
     guide.visible=inputs.current.preferences.score&&Number.isSafeInteger(score);
     if(guide.visible){guide.material=guideMaterial(score);guide.position.set(x,5+stackHeight,z);guide.scale.set(9,6.75,1);}
     label.visible=!!inputs.current.preferences.labels&&!!s.label&&(inputs.current.selected===id||inputs.current.actingId===id)&&(s.fixedGate||!['jump-point','ballistic-marker'].includes(s.kind));
     if(label.visible){label.material=labelMaterial(s.label);label.position.set(x,10+stackHeight,z);label.scale.set(24,4.5,1);}
     model.userData.mapRolling=!!motion?.rolling;
     model.rotation.z=(s.public_state?.rolled||motion?.rolled)?Math.PI:0;
     const directions=shipMapDirections(s);
     indicators.position.set(x,.5+stackHeight,z);
     indicators.scale.setScalar(Math.max(6,size*MAP_MODEL_SCALE*.55));
     for(const arrow of indicators.children){
      const direction=directions.find(d=>d.kind===arrow.userData.indicatorKind&&inputs.current.preferences[d.kind]);
      arrow.visible=!!direction;
      if(direction)arrow.rotation.y=shipMapIndicatorAngles(direction.direction).yaw;
     }
     if(s.kind==='jump-point'&&!s.fixedGate)jumpAnimator.sync(model,s);
     model.position.set(x,1+stackHeight,z);
     model.rotation.y=s.fixedGate?0:tacticalModelYaw(s.facing||0,hullFactories.has(tacticalHullModelKey(s))&&!['jump-point','ballistic-marker','fighter-flight','shuttle'].includes(s.kind)?tacticalHullModel(s):null);
     model.userData.stationHorizontal=isHorizontalStation(s.public_state?.libraryId)&&!!(detailFor(s)||hullFactories.has(tacticalHullModelKey(s)));
     // Base facing is advanced by the tactical rotation rules, not wall-clock time.
     model.rotation.order='YXZ';
     model.rotation.x=0;
     if(model.userData.stationHorizontal||s.fixedGate)model.rotation.z=0;
     if(s.fixedGate)jumpAnimator.syncFixedGate(model,s);
     ring.userData.visualOnly=!!s.visualOnly;ring.userData.baseScale=Math.max(2.5,size*.58)/(s.kind==='shuttle'?6:9);ring.scale.setScalar(ring.userData.baseScale);ring.position.set(x,.1+stackHeight,z);ring.material=pivot.visible?pivotMaterial:inputs.current.actingId===id?actingRingMaterial:ringMaterial.get(inputs.current.selected===id);
    },
    remove:removeUnit
   });
   // Pool registered hulls and small craft, not transient markers or
   // fighter formations. Keep a promoted close-up hull independent of the
   // tactical factory, and let pending/failed promotion retain its batch.
   unitPool.sync(instanceUnits?layout.flatMap(({unit:s},i)=>{
    const id=s.id??i,entry=instances.get(id);
    const eligible=s.kind==='shuttle'||(!['jump-point','ballistic-marker','fighter-flight'].includes(s.kind)&&!!hullProfile(s.public_state?.libraryId));
    return entry&&eligible&&!entry.deck&&!entry.model.userData.stationHorizontal&&!detailFor(s)&&!s.public_state?.mapMotion?.rolling?[{id,model:entry.model,key:entry.key,asset:entry.asset,visualOnly:!!s.visualOnly}]:[];
   }):[]);
   pick.length=0;for(const [id,entry] of instances)if(!unitPool.has(id)&&!entry.ring.userData.visualOnly)pick.push(...entry.meshes);pick.push(...unitPool.pickMeshes());
   releaseUnused();motionAnimation.refresh();updateCamera();
   // DOM acceptance probe reflects actual instantiated registered models, not asset requests or fallback tokens.
   host.dataset.renderedHullIds=JSON.stringify(layout.filter(({unit:s})=>!s.visualOnly&&hullFactories.has(tacticalHullModelKey(s))&&instances.get(s.id)?.meshes.length>0).map(({unit:s})=>s.public_state.libraryId));
   // Optional local acceptance probe: inspect actual rendered model instances.
   // No audit work or additional public data when the caller does not opt in.
   if(auditRef.current){
    const entries=layout.flatMap(({unit:s,anchor})=>{
     const entry=instances.get(s.id);if(!entry)return [];
     const model=entry.model,asset=s.kind==='fighter-flight'?tacticalFighterModel(s):s.kind==='shuttle'?tacticalShuttleModel(s):tacticalHullModel(s);
     const loaded=s.kind==='fighter-flight'?auditFighters&&fighterGeometries.has(tacticalFighterModelKey(s)):s.kind==='shuttle'?shuttleFactories.has(asset?.id):hullFactories.has(tacticalHullModelKey(s));
     const intentionalToken=auditTokens&&asset?.format==='token'&&!asset.url;
     if(!loaded&&!intentionalToken)return [];
     let extent=model.userData.fighterExtent,volumeExtent;
     if(!model.userData.fighterInstanced){const copy=model.clone(true);copy.position.set(0,0,0);copy.rotation.set(0,0,0);copy.updateMatrixWorld(true);const size=new THREE.Box3().setFromObject(copy).getSize(new THREE.Vector3());extent=Math.max(size.x,size.z);volumeExtent=Math.max(size.x,size.y,size.z);}
     return [{id:s.id,kind:s.kind,activeSlots:s.kind==='fighter-flight'?activeFighterSlots(s):undefined,...(s.kind==='fighter-flight'?fighterFormationAudit(model):unitPool.audit(s.id)),assetId:asset?.id??(intentionalToken?s.flightType:undefined),url:asset?.url,...(intentionalToken?{intentionalToken:true}:{}),renderedUrl:s.kind==='fighter-flight'?fighterLoaded.get(tacticalFighterModelKey(s))?.url:s.kind==='shuttle'?shuttleLoaded.get(asset?.id)?.url:(detailFor(s)?asset?.url:hullLoaded.get(tacticalHullModelKey(s))?.url),detail:detailFor(s)?'full':(s.kind==='fighter-flight'?fighterLoaded.get(tacticalFighterModelKey(s)):s.kind==='shuttle'?shuttleLoaded.get(asset?.id):hullLoaded.get(tacticalHullModelKey(s)))?.sourceUrl?'tactical':'original',q:s.q,r:s.r,anchor:{...anchor},x:model.position.x,y:model.position.y,z:model.position.z,yaw:model.rotation.y,extent,volumeExtent,meshCount:entry.meshes.length,gpuTextures:[...new Set(entry.meshes.flatMap(mesh=>(Array.isArray(mesh.material)?mesh.material:[mesh.material]).flatMap(m=>Object.values(m??{}).filter(t=>t?.isTexture))))].filter(t=>t.isCompressedTexture&&t.mipmaps?.length).length}];
    });
    auditRef.current(entries);
   }
  }
  function updateSelection(){for(const [id,{ring,pivot}] of instances)ring.material=pivot.visible?pivotMaterial:inputs.current.actingId===id?actingRingMaterial:ringMaterial.get(inputs.current.selected===id);updateCamera();}
  function updateUnits(){
   layout=mapUnitLayout(inputs.current.ships,cols,rows,map.shape,u=>mapUnitSize(u)*(['jump-point','ballistic-marker'].includes(u.kind)?1:MAP_MODEL_SCALE));
   const connectors=[];for(const {x,z,anchor,stackHeight} of layout)if(stackHeight||x!==anchor.x||z!==anchor.z)connectors.push(anchor.x,.2,anchor.z,x,.2+stackHeight,z);
   const key=connectors.join(',');
   if(key!==connectorKey){connectorGeometry.dispose();connectorGeometry.setAttribute('position',new THREE.Float32BufferAttribute(connectors,3));connectorGeometry.computeBoundingSphere();connectorKey=key;}
   refreshDetail();redraw();ensureAssets();ensureDetail();
  }
  function createHullFactory(source,model,stationHorizontal=false){
    if(model.format==='stl'){const g=source.clone();g.center();g.computeVertexNormals();applyVorchanColourScheme(g);g.computeBoundingBox();const size=g.boundingBox.getSize(new THREE.Vector3());const material=getVorchanMaterial({detailed:true});ownedGeometry.add(g);ownedMaterial.add(material);return ()=>{const group=new THREE.Group(),mesh=new THREE.Mesh(g,material);mesh.rotation.set(...(model.mapRotation||MODEL_DEFAULTS.mapRotation));if(model.visualSizeCategory)return normaliseMapObject(mesh,model.mapSize);mesh.scale.setScalar((model.mapSize||14)/Math.max(size.x,size.y,size.z,1));group.add(mesh);return group;};}
    // The 2K White Star has arbitrary source units and a non-centred origin; use the normalised hull factory for all its aliases.
    else if(!model.visualSizeCategory&&model.faction==='Minbari'&&model.url!==WHITE_STAR_MODEL_URL)return ()=>{const object=source.clone(true);if(model.mapRotation)object.rotation.set(...model.mapRotation);if(model.mapScale)object.scale.multiplyScalar(model.mapScale);return object;};
    else {const group=prepareTacticalHull(source,model,stationHorizontal);return ()=>group.clone(true);}
  }
  function refreshDetail(){
   const view=viewRef.current,width=Math.max(1,host.clientWidth),height=Math.max(1,host.clientHeight),scale=orbitCameraScale(cols,rows,width/height,view.zoom,view,map.shape);
   const s=layout.find(e=>e.unit.id===view.focusId)?.unit,model=s&&!['jump-point','ballistic-marker','fighter-flight','shuttle'].includes(s.kind)&&!s.withdrawn?tacticalHullModel(s):null;
   const next=graphicsId==='performance'?null:chooseDetailFocus({focusId:model&&variant(model).url!==model.url?s.id:null,previousId:detailFocus,projectedPixels:projectedModelPixels((model?.mapSize||14)*MAP_MODEL_SCALE,height,scale)});
   const changed=next!==detailFocus;detailFocus=next;return changed;
  }
  function ensureDetail(){
   const s=layout.find(e=>e.unit.id===detailFocus)?.unit,model=tacticalHullModel(s),id=tacticalHullModelKey(s,model);
   if(!model?.url||!hullFactories.has(id)||!hullLoaded.get(id)?.sourceUrl||fullFactories.has(id)||pending.has('detail:'+id)||failedDetails.has(id))return;
   pending.add('detail:'+id);loadOwned('detail:'+id,model).then(source=>{if(!alive)return;if(focusHull()!==id){releaseAsset('detail:'+id);return;}fullFactories.set(id,createHullFactory(source,model,isHorizontalStation(id)));redraw();}).catch(()=>{releaseAsset('detail:'+id);if(alive)failedDetails.add(id);}).finally(()=>pending.delete('detail:'+id));
  }
  function refreshView(){if(refreshDetail())redraw();else updateCamera();ensureDetail();}
  function ensureAssets(){
   const ships=inputs.current.ships;
  for(const [id,model] of new Map(layout.filter(({unit:s})=>!['jump-point','ballistic-marker','fighter-flight','shuttle'].includes(s.kind)).map(({unit:s})=>{const model=tacticalHullModel(s);return [tacticalHullModelKey(s,model),model];}))){
   if(!model?.url||model.id===DEFAULT_VORCHAN_MODEL_ID||hullFactories.has(id)||pending.has('h:'+id))continue;
   pending.add('h:'+id);loadBase('h:'+id,model).then(({source,asset})=>{if(!alive)return;if(!liveHulls().has(id)){releaseAsset('h:'+id);return;}
    hullFactories.set(id,createHullFactory(source,model,isHorizontalStation(id)));hullLoaded.set(id,asset);
    setModelStatus('Ship Models Loaded');redraw();ensureDetail();
   }).catch(()=>{releaseAsset('h:'+id);if(alive)setModelStatus(model.label+' Model Unavailable');}).finally(()=>pending.delete('h:'+id));
  }
  for(const [id,model] of new Map(ships.filter(s=>s.kind==='fighter-flight').map(s=>{const model=tacticalFighterModel(s);return [tacticalFighterModelKey(s,model),model];}))){
   if(!model.url||!['stl','glb','glb-gzip'].includes(model.format)||fighterGeometries.has(id)||pending.has('f:'+id))continue;
   pending.add('f:'+id);loadBase('f:'+id,model).then(({source,asset})=>{if(!alive)return;if(!liveFighters().has(id)){releaseAsset('f:'+id);return;}
    if(model.format==='stl'){
     const g=source.clone();g.center();const [x,y,z]=model.mapRotation||[0,0,0];g.rotateX(x);g.rotateY(y);g.rotateZ(z);g.computeBoundingBox();const size=g.boundingBox.getSize(new THREE.Vector3());const extent=Math.max(size.x,size.y,size.z);if(!Number.isFinite(extent)||extent<=0)throw Error('Invalid fighter model bounds');const scale=model.mapSize/extent;g.scale(scale,scale,scale);g.computeVertexNormals();colourSentri(g);ownedGeometry.add(g);fighterGeometries.set(id,()=>new THREE.Mesh(g,sentriMaterial));
    }else{
     const object=source.clone(true);const pivot=new THREE.Group();pivot.add(object);object.rotation.set(...(model.mapRotation||[0,0,0]));pivot.rotation.y=modelYawCorrection(model);pivot.updateMatrixWorld(true);
     const bounds=new THREE.Box3().setFromObject(pivot),size=bounds.getSize(new THREE.Vector3()),centre=bounds.getCenter(new THREE.Vector3());
     const extent=Math.max(size.x,size.y,size.z);if(!Number.isFinite(extent)||extent<=0)throw new Error('Invalid fighter model bounds');
     const centred=new THREE.Group();pivot.position.copy(centre.negate());centred.add(pivot);centred.scale.setScalar((model.mapSize||4.8)/extent);
     fighterGeometries.set(id,()=>centred.clone(true));
    }
    fighterLoaded.set(id,asset);redraw();
   }).catch(()=>{releaseAsset('f:'+id);if(alive)setModelStatus(model.label+' Model Unavailable · Using Map Token');}).finally(()=>pending.delete('f:'+id));
  }
  const shuttleModels=new Set(layout.filter(({unit})=>unit.kind==='shuttle').map(({unit})=>tacticalShuttleModel(unit)).filter(Boolean));
  for(const asset of shuttleModels){
   if(shuttleFactories.has(asset.id)||pending.has('s:'+asset.id))continue;
   pending.add('s:'+asset.id);loadBase('s:'+asset.id,asset).then(({source,asset:loadedAsset})=>{
    if(!alive)return;if(!liveShuttles().has(asset.id)){releaseAsset('s:'+asset.id);return;}
    if(!asset.mapSize)shuttleFactories.set(asset.id,()=>source.clone(true));
    else{
     const object=source.clone(true);if(asset.mapRotation)object.rotation.set(...asset.mapRotation);const yaw=modelYawCorrection(asset);if(yaw)object.rotateOnWorldAxis(new THREE.Vector3(0,1,0),yaw);
     const group=normaliseMapObject(object,asset.mapSize);
     shuttleFactories.set(asset.id,()=>group.clone(true));
    }
    shuttleLoaded.set(asset.id,loadedAsset);redraw();
   }).catch(()=>{releaseAsset('s:'+asset.id);if(alive)setModelStatus(asset.label+' Model Unavailable · Using Map Token');}).finally(()=>pending.delete('s:'+asset.id));
  }
  }
  const pickAt=(clientX,clientY,openSheet=false)=>{const rect=renderer.domElement.getBoundingClientRect();mouse.set((clientX-rect.left)/rect.width*2-1,-(clientY-rect.top)/rect.height*2+1);ray.setFromCamera(mouse,camera);if(!openSheet&&inputs.current.jumpPicker){jumpPlacementLayer.pick(ray,inputs.current.jumpPicker);return;}const hits=ray.intersectObjects(pick.filter(mesh=>!mesh.parent?.userData.jumpVisualFinished),false);if(hits.length){const id=unitPickId(hits[0]);if(id===undefined)return;if(openSheet){inputs.current.onOpenShipSheet?.(id);}else inputs.current.setSelected(id===inputs.current.selected?null:id);}else if(!openSheet)inputs.current.setSelected(null);};
  const removeWheel=installViewerWheel(renderer.domElement,factor=>inputs.current.zoomBy(factor));
  jumpAnimator=createJumpPointAnimator(scene,()=>render('jump-animation'));
  const weaponAnimator=createWeaponAnimator(scene,()=>render('weapon-animation'),hexPoint);engine.current={updateMovementPreview(){movementPreviewLayer.update(inputs.current.preferences.preview?inputs.current.preview:null,inputs.current.scenarioCells);render();},updateMapCalibration(){sky.setSettings(visualSettingsRef.current);terrainLayer.refreshBlackHoleCalibration();render();},updateEarthCalibration(){earthPass.setEarthProfile(earth4HRenderProfile(earthSettingsRef.current));applyEarth4FMaterials(scene,earthSettingsRef.current,renderer.capabilities.getMaxAnisotropy());terrainLayer.refreshEarthQuality();render();},updateCamera:refreshView,updateUnits,updateSelection,pickAt,updateJumpPlacement(){jumpPlacementLayer.update(inputs.current.jumpPicker);host.dataset.jumpPlacementHexCount=String(inputs.current.jumpPicker?.cells.length??0);render();},updateScenarioOverlay,updateTerrain,updateGravityVisibility,updateWhirlpoolBoundaries,playWeapons:weaponAnimator.play};updateUnits();engine.current.updateMovementPreview();updateGravityVisibility();updateWhirlpoolBoundaries();updateTerrain();updateScenarioOverlay();engine.current.updateJumpPlacement();weaponAnimator.play(volleyRef.current);
  const resize=new ResizeObserver(refreshView);resize.observe(host);refreshView();
   // Animate motion cues and rotating stations even on static skies; suspend hidden/reduced-motion views.
  motionAnimation.refresh();
   let skyLast=performance.now();const skyTimer=sky.animated?window.setInterval(()=>{const now=performance.now(),dt=(now-skyLast)/1000;skyLast=now;if(!alive||document.hidden||window.matchMedia('(prefers-reduced-motion: reduce)').matches||renderer.getContext().isContextLost())return;sky.advance(dt);render('sky');},125):null;
  return()=>{alive=false;contextGuard.retire();scheduler.dispose();motionAnimation.dispose();document.removeEventListener('visibilitychange',refreshMotion);reducedMotion.removeEventListener('change',refreshMotion);for(const {texture,material} of [...guideTextures.values(),...labelTextures.values()]){texture.dispose();material.dispose();}if(skyTimer!==null)window.clearInterval(skyTimer);sky?.dispose();jumpPlacementLayer.dispose();movementPreviewLayer.dispose();jumpAnimator.dispose();terrainLayer.dispose();earthPass.dispose();clearOverlay();weaponAnimator.dispose();resize.disconnect();removeWheel();unitPool.dispose();clearSceneUnits(instances,removeUnit);fullFactories.clear();hullFactories.clear();fighterGeometries.clear();shuttleFactories.clear();for(const key of [...leases.keys()])releaseAsset(key);disposeDecoderWhenIdle();for(const g of ownedGeometry)g.dispose();for(const m of ownedMaterial)m.dispose();renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.dispose();graphicsDiagnostics.closed();contextAudit.close();host.removeChild(renderer.domElement);engine.current=null;};
 },[preset,modelId,environment,visualKind,useTacticalModels,useGpuCompression,preferGpuTextures,graphicsId,diagnosticMode]);
 useEffect(()=>engine.current?.updateEarthCalibration(),[earthSettings]);
 useEffect(()=>engine.current?.updateMapCalibration(),[settings]);
 useEffect(()=>engine.current?.updateUnits(),[ships,preferences]);
 const hadPreview=useRef(false);
 useEffect(()=>{if(preview||hadPreview.current){engine.current?.updateMovementPreview();hadPreview.current=!!preview;}},[preview,preferences.preview,scenarioObjects,terrainHazards]);
 useEffect(()=>engine.current?.updateSelection(),[selected,actingId]);
 useEffect(()=>engine.current?.updateJumpPlacement(),[jumpPicker]);
 useEffect(()=>engine.current?.updateCamera(),[navigation.view]);
 useEffect(()=>engine.current?.playWeapons(volley),[volley]);
 useEffect(()=>engine.current?.updateScenarioOverlay(),[scenarioObjects,planetCrackerOptions,selected,terrainHazards]);
 useEffect(()=>{engine.current?.updateTerrain();engine.current?.updateCamera();},[terrainHazards,planetQuality,turn,scenarioObjects,ships]);
 useEffect(()=>{engine.current?.updateGravityVisibility();},[gravityVisible]);
 useEffect(()=>{engine.current?.updateWhirlpoolBoundaries();},[whirlpoolBoundaries]);
 return <div className="battle-map-content"><MapTools><MapNavigation navigation={navigation} ships={ships} selected={selected} setSelected={setSelected}/>{onTacticalGraphicsChange&&<TacticalGraphicsSelect value={tacticalGraphics} onChange={onTacticalGraphicsChange}/>}{terrainHazards.some(h=>h.type==='gravity')&&<label className="check-row"><input type="checkbox" checked={gravityVisible} onChange={e=>{const v=e.target.checked;setGravityVisible(v);try{localStorage.setItem('b5w_gravity_flow',v?'on':'off');}catch{}}}/>Show Gravity Flow</label>}{scenarioObjects?.some(o=>o.hyperspaceKind==='whirlpool')&&<label className="check-row"><input type="checkbox" checked={whirlpoolBoundaries} onChange={e=>setWhirlpoolBoundaries(e.target.checked)}/>Show Whirlpool Influence Boundaries</label>}</MapTools>{earthEditor&&<details className="earth-calibration" style={{padding:'8px',maxHeight:'32vh',overflow:'auto'}}><summary>Earth Material Editor — Stage 4H</summary><p className="hint">Live local calibration · no gameplay changes. Select Stage 4E for comparison, or export your final settings.</p><div style={{display:'flex',flexWrap:'wrap',gap:'8px'}}><button type="button" onClick={()=>setEarthSettings({...EARTH_4H_DEFAULT})}>Stage 4H solar defaults</button><button type="button" onClick={()=>setEarthSettings({...EARTH_4G_DEFAULT,...EARTH_4H_LIGHT_DEFAULT,solarMode:0})}>Stage 4G point light</button><button type="button" onClick={()=>setEarthSettings({...EARTH_4F_DEFAULT,...EARTH_4G_NEUTRAL,...EARTH_4H_LIGHT_DEFAULT,solarMode:0,directional:0,sunlight:2})}>Stage 4F (tactical light)</button><button type="button" onClick={()=>setEarthSettings({...EARTH_4F_BASELINE,...EARTH_4G_NEUTRAL,...EARTH_4H_LIGHT_DEFAULT,solarMode:0})}>Stage 4E settings</button><button type="button" onClick={()=>{const blob=new Blob([JSON.stringify({schema:'b5wars.earth-calibration',version:3,settings:sanitiseEarth4H(earthSettings),solarDiagnostics:JSON.parse(mount.current?.dataset.earthSolarDiagnostics||'[]'),camera:viewRef.current,renderPixelRatio:mount.current?.dataset.renderPixelRatio,textureDiagnosticsAtLoad:JSON.parse(mount.current?.dataset.earthTextureDiagnostics||'[]')},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='earth-stage4h-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Export JSON</button><label>Import JSON <input type="file" accept=".json,application/json" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{const d=JSON.parse(await f.text());if(d.schema!=='b5wars.earth-calibration'||![1,2,3].includes(d.version)||!d.settings)throw Error('Invalid calibration file');setEarthSettings(sanitiseEarth4H(d.version===1?{...EARTH_4G_NEUTRAL,...d.settings}:d.settings));}catch{window.alert('Invalid Earth calibration JSON');}e.target.value='';}}/></label></div><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:'4px 12px'}}>{EARTH_4H_FIELDS.map(([key,label,min,max,step])=><label key={key} style={{display:'flex',flexDirection:'column',fontSize:'12px'}}>{label}: {earthSettings[key].toFixed(3)}{key==='solarMode'?<select aria-label={label} value={earthSettings[key]} onChange={e=>setEarthSettings(s=>({...s,[key]:Number(e.target.value)}))}>{['Battlefield point (old)','Battlefield directional (new)','Captured directional (reference)'].map((name,i)=><option key={i} value={i}>{name}</option>)}</select>:key==='textureTier'?<select aria-label={label} value={earthSettings[key]} onChange={e=>setEarthSettings(s=>({...s,[key]:Number(e.target.value)}))}>{[0,1,2,4,8].map(v=><option key={v} value={v}>{v?v+'K':'Automatic'}</option>)}</select>:<input aria-label={label} type="range" min={min} max={max} step={step} value={earthSettings[key]} onChange={e=>setEarthSettings(s=>({...s,[key]:Number(e.target.value)}))}/>}</label>)}</div></details>}<div ref={mount} className="map3d-viewport" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={e=>finishPointer(e,true)} onPointerCancel={finishPointer} onLostPointerCapture={finishPointer} onContextMenu={onOpenShipSheet?e=>{e.preventDefault();if(e.button===2&&e.nativeEvent.pointerType!=='touch')engine.current?.pickAt(e.clientX,e.clientY,true);}:undefined} data-board-orientation="landscape" data-board-shape={map.shape||"axial"} style={{backgroundColor:theme.fallback,backgroundImage:`url(${theme.background})`,backgroundSize:"cover",backgroundPosition:"center"}} aria-label="Interactive 3D tactical hex battlefield"/><MapFooter><p className="hint"><ShipIndicatorLegend/></p><p className="hint">Click To Select · Drag To Rotate Viewpoint · Shift + Scroll To Zoom · Reset Viewpoint Restores The Default Angle · Facing Names Use The Default Map Orientation{onOpenShipSheet?' · Right-click Or Long-press A Ship For Live SCS':''}</p><p className="hint">{modelStatus}</p><ScenarioMapLegend objects={terrainObjects} cells={scenarioCells}/></MapFooter></div>;
}
