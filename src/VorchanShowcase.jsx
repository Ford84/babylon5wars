import {installViewerWheel} from './viewer-wheel.mjs';
import ShowcaseSheet from './ShowcaseSheet.jsx';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {SHOWCASE_MODELS,MODEL_DEFAULTS,modelYawCorrection,glbPreviewExtent,showcaseFormation,showcaseOpenPetalModel} from '../shared/ship-assets.mjs';
import {acquireModelAsset} from './model-loaders.js';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {VORCHAN_MODELS} from '../shared/vorchan-models.mjs';
import {applyVorchanColourScheme, getVorchanMaterial} from './vorchanMaterial.js';
import {SHIP_RACES,shipRaceId,shipsForRace,shipDisplayName} from '../shared/ship-races.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';

export {SHOWCASE_MODELS};
const showcaseRaces=SHIP_RACES.filter(r=>SHOWCASE_MODELS.some(m=>shipRaceId(m)===r.id));
function ModelViewport({ model, paused = false, canTogglePetals = false, onTogglePetals }) {
  const mount = useRef(null), playback = useRef(null), pausedRef = useRef(paused), zoomRef = useRef(null), resetViewRef = useRef(null);
  useLayoutEffect(()=>{pausedRef.current=paused;playback.current?.(paused);},[paused]);
  const [status, setStatus] = useState('Loading model…');

  useEffect(() => {
    const host = mount.current;
    if (!host) return undefined;

    setStatus('Loading model…');
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setStatus('3D preview is unavailable in this browser.');
      return undefined;
    }

    let alive = true;
    let frame = null;
    let geometry = null, lease = null, tokenMaterial = null;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x071328);
    const commonScale=!!model.visualSizeCategory;
    const cameraMode=commonScale?'orthographic':'perspective';
    host.dataset.cameraProjection=cameraMode;
    const camera=commonScale?new THREE.OrthographicCamera(-36,36,36,-36,.1,1000):new THREE.PerspectiveCamera(38,1,.1,1000);
    // The tactical asset convention is a canonical bow along -Z.
    // Start on that axis, slightly elevated to reveal the grid and hull.
    camera.position.set(...(commonScale?[0,35,-50]:[0,30,-96]));
    scene.add(new THREE.HemisphereLight(0xd8e7ff, 0x25213b, 2.2));
    const key = new THREE.DirectionalLight(0xffffff, 3.2);
    key.position.set(24, 40, 28);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x60bce4, 1.6);
    rim.position.set(-30, 12, -20);
    scene.add(rim);
    const grid = new THREE.GridHelper(80, 20, 0x426484, 0x203b58);
    grid.position.y = -12;
    scene.add(grid);

    const material = getVorchanMaterial({detailed:true});
    const group = new THREE.Group();
    scene.add(group);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.autoRotate = false;
    controls.minDistance = 15;
    controls.maxDistance = 140;
    if(commonScale){controls.minZoom=.4;controls.maxZoom=12;}
    controls.target.set(0, 0, 0);
    const initialDistance=camera.position.distanceTo(controls.target);
    controls.update();
    controls.saveState();
    const reportZoom=()=>{const value=(commonScale?camera.zoom:initialDistance/camera.position.distanceTo(controls.target)).toFixed(5);if(host.dataset.cameraZoom!==value)host.dataset.cameraZoom=value;};
    const resetView=()=>{
      if(!alive||pausedRef.current)return;
      // Clear pending orbit damping before restoring the exact starting view.
      const damping=controls.enableDamping;controls.enableDamping=false;controls.update();controls.reset();controls.enableDamping=damping;
      reportZoom();
    };
    resetViewRef.current=resetView;
    const zoom=factor=>{
      if(!alive||pausedRef.current)return;
      if(commonScale){camera.zoom=THREE.MathUtils.clamp(camera.zoom*factor,controls.minZoom,controls.maxZoom);camera.updateProjectionMatrix();}
      else{const offset=camera.position.clone().sub(controls.target);offset.setLength(THREE.MathUtils.clamp(offset.length()/factor,controls.minDistance,controls.maxDistance));camera.position.copy(controls.target).add(offset);}
      controls.update();reportZoom();
    };
    zoomRef.current=zoom;reportZoom();
    const removeWheel=installViewerWheel(renderer.domElement,zoom,{blockNativeWheel:true,isActive:()=>alive&&!pausedRef.current});

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(Math.max(1,host.clientWidth), Math.max(1,host.clientHeight), false);
    host.replaceChildren(renderer.domElement);
    // Labels are projected from fixed grid coordinates, not the rotating
    // model group. They remain legible from either end and ignore pointer input.
    const markers=[['Forward',-36],['Aft',36]].map(([label,z])=>{
      const element=document.createElement('span');element.className='model-grid-marker '+label.toLowerCase();
      element.textContent=label;element.dataset.gridDirection=label.toLowerCase();element.dataset.worldZ=String(z);
      host.append(element);return {element,point:new THREE.Vector3(0,grid.position.y+.15,z)};
    });
    const projected=new THREE.Vector3();
    const updateMarkers=()=>{
      camera.updateMatrixWorld();
      const azimuth=controls.getAzimuthalAngle().toFixed(6);if(host.dataset.cameraAzimuth!==azimuth)host.dataset.cameraAzimuth=azimuth;
      const w=host.clientWidth,h=host.clientHeight;
      for(const {element,point} of markers){
        projected.copy(point).project(camera);
        const visible=projected.z>=-1&&projected.z<=1&&Math.abs(projected.x)<=1&&Math.abs(projected.y)<=1;
        element.hidden=!visible;
        if(visible){element.style.left=((projected.x+1)*w/2)+'px';element.style.top=((1-projected.y)*h/2)+'px';}
      }
    };

    const resize = () => {
      // A hidden canvas has a zero-sized host. Retain its render buffer until resumed.
      if (!alive || pausedRef.current) return;
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      if(commonScale){const aspect=width/height,half=36;camera.left=-half*Math.max(1,aspect);camera.right=-camera.left;camera.top=half*Math.max(1,1/aspect);camera.bottom=-camera.top;}else camera.aspect=width/height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const animate = () => {
      frame = null;
      if (!alive || pausedRef.current) return;
      controls.update();reportZoom();updateMarkers();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    };
    let inputConnected = true;
    const setPaused = value => {
      if (value) {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
        controls.enabled = false;
        // Remove OrbitControls' canvas/document listeners while the modal owns input.
        if (inputConnected) { controls.disconnect(); inputConnected = false; }
      } else if (alive) {
        if (!inputConnected) { controls.connect(renderer.domElement); inputConnected = true; }
        controls.enabled = true;
        resize();
        if (frame === null) frame = requestAnimationFrame(animate);
      }
    };
    playback.current = setPaused;
    resize();
    setPaused(pausedRef.current);

    // Clone the already-leased geometry/materials; never load six independent assets.
    const formation=showcaseFormation(model);
    const countLabel=formation.length>1?' · '+formation.length+' craft':'';
    const addFormation=object=>{
      for(const [x,y,z,pitch=0,bank=0] of formation){
        const slot=new THREE.Group();
        slot.position.set(x,y,z);slot.rotation.set(pitch,0,bank);
        const yaw=formation.length>1?modelYawCorrection(model):0;
        if(yaw){const oriented=new THREE.Group();oriented.rotation.y=yaw;oriented.add(object.clone(true));slot.add(oriented);}else slot.add(object.clone(true));
        group.add(slot);
      }
    };
    if(model.format==='token'){
      const shape=new THREE.Shape();const points=model.token==='civilian-passenger-liner'?[[-2,-10],[2,-10],[2,-7],[5,-5],[5,0],[8,4],[8,10],[3,7],[3,11],[1,11],[1,8],[-1,8],[-1,11],[-3,11],[-3,7],[-8,10],[-8,4],[-5,0],[-5,-5],[-2,-7]]:(model.token||model.id)==='primus'?[[-3,-10],[-1,-10],[-1,-3],[1,-3],[1,-10],[3,-10],[4,-2],[10,4],[9,7],[3,5],[2,11],[-2,11],[-3,5],[-9,7],[-10,4],[-4,-2]]:[[0,-2],[-2.4,-1],[-1.5,1.3],[0,2],[1.5,1.3],[2.4,-1]];points.forEach(([x,y],i)=>i?shape.lineTo(x,-y):shape.moveTo(x,-y));shape.closePath();geometry=new THREE.ExtrudeGeometry(shape,{depth:(model.token||model.id)==='primus'?1:.3,bevelEnabled:false});const mesh=new THREE.Mesh(geometry,tokenMaterial=new THREE.MeshStandardMaterial({color:0x805ba4,metalness:.35,roughness:.6}));mesh.rotation.x=-Math.PI/2;mesh.scale.setScalar(model.token==='civilian-passenger-liner'?1.25:(model.token||model.id)==='primus'?1.25:5);if(commonScale){mesh.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(mesh),size=b.getSize(new THREE.Vector3()),centre=b.getCenter(new THREE.Vector3()),factor=model.previewSize/glbPreviewExtent(model,size);mesh.position.sub(centre).multiplyScalar(factor);mesh.scale.multiplyScalar(factor);}addFormation(mesh);setStatus(model.label+countLabel+' · temporary tactical counter (3D model pending)');
    }else if(['glb','glb-gzip'].includes(model.format)){
      (async()=>{lease=acquireModelAsset(model);const source=await lease.ready;if(!alive)return;const object=source.clone(true);if(model.previewRotation)object.rotation.set(...model.previewRotation);const bounds=new THREE.Box3().setFromObject(object),size=bounds.getSize(new THREE.Vector3()),centre=bounds.getCenter(new THREE.Vector3());const scale=(model.previewSize||28)/glbPreviewExtent(model,size);if(commonScale){const pivot=new THREE.Group();pivot.add(object);pivot.position.copy(centre.negate());const scaled=new THREE.Group();scaled.add(pivot);scaled.scale.setScalar(scale);addFormation(scaled);}else{object.position.copy(centre.multiplyScalar(-scale));object.scale.setScalar(scale);addFormation(object);}group.rotation.y=formation.length===1?modelYawCorrection(model):0;setStatus(model.label+countLabel+' · drag to rotate · Shift + scroll to zoom');})().catch(()=>{if(alive)setStatus('Model asset unavailable: '+model.label);});
    }else (lease=acquireModelAsset(model)).ready.then(source=>{
      if(!alive)return;
      const loaded=source.clone();
        geometry = loaded;
        geometry.computeVertexNormals();
        geometry.computeBoundingBox();
        const bounds = geometry.boundingBox;
        const size = bounds.getSize(new THREE.Vector3());
        const centre = bounds.getCenter(new THREE.Vector3());
        geometry.translate(-centre.x, -centre.y, -centre.z);
        if(model.palette==='sentri'){const p=geometry.attributes.position,colors=[];for(let i=0;i<p.count;i++){const z=p.getZ(i),x=p.getX(i),shade=.83+.17*Math.cos(z*.12+x*.08)**2;const col=new THREE.Color().setRGB(.46*shade,.33*shade,.65*shade,THREE.SRGBColorSpace);colors.push(col.r,col.g,col.b);}geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));}else applyVorchanColourScheme(geometry);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.set(...(model.previewRotation||MODEL_DEFAULTS.previewRotation));
        mesh.scale.setScalar((model.previewSize||28) / glbPreviewExtent(model,size));
        addFormation(mesh);
        setStatus(`${model.label}${countLabel} · drag to rotate · Shift + scroll to zoom`);
      }).catch(() => {
        if (alive) setStatus('Could not load this model. Please try another variant.');
      });

    return () => {
      alive = false;
      if(frame !== null) cancelAnimationFrame(frame);
      playback.current = null;
      observer.disconnect();
      removeWheel();zoomRef.current=null;resetViewRef.current=null;
      controls.dispose();
      group.clear();lease?.release();geometry?.dispose();tokenMaterial?.dispose();
      material.dispose();
      grid.geometry.dispose();
      if (Array.isArray(grid.material)) grid.material.forEach((item) => item.dispose());
      else grid.material.dispose();
      renderer.dispose();
      host.replaceChildren();
    };
  }, [model]);

  return (
    <div className="model-viewer-wrap" data-model-paused={paused} style={paused?{visibility:'hidden',pointerEvents:'none'}:undefined} inert={paused?true:undefined}>
      <div className="model-viewer-status" aria-live="polite">{status}</div>
      <div className="map3d-controls" role="group" aria-label="Model Zoom"><button type="button" onClick={()=>zoomRef.current?.(1/1.3)}>− Zoom Out</button><button type="button" onClick={()=>zoomRef.current?.(1.3)}>+ Zoom In</button><button type="button" onClick={()=>resetViewRef.current?.()}>Reset Forward View</button></div>
      {canTogglePetals&&<button type="button" className="secondary" data-testid="model-petal-toggle" aria-pressed={model.petalPose==='open'} onClick={onTogglePetals}>{model.petalPose==='open'?'Close Petals':'Open Petals'}</button>}
      <div ref={mount} data-petal-pose={canTogglePetals?(model.petalPose??'closed'):undefined} className="model-showcase-canvas" style={paused?{display:'none'}:undefined} aria-label={`${model.label} interactive 3D preview`} />
    </div>
  );
}

export {VORCHAN_MODELS};

export default function VorchanShowcase({selectedModelId, onSelectedModelChange, showSelector = true} = {}) {
  const [localSelected, setLocalSelected] = useState(SHOWCASE_MODELS.some(m=>m.id===selectedModelId)?selectedModelId:VORCHAN_MODELS[0].id);
  const [race,setRace]=useState(()=>shipRaceId(SHOWCASE_MODELS.find(m=>m.id===selectedModelId))||'centauri');
  const [open, setOpen] = useState(false),[scsOpen,setScsOpen]=useState(false),scsOpener=useRef(null);
  const raceModels=shipsForRace(SHOWCASE_MODELS,race);
  const model = raceModels.find(item => item.id === localSelected) || raceModels[0];
  const [petalsOpen,setPetalsOpen]=useState(false);
  const openPetalModel=useMemo(()=>showcaseOpenPetalModel(model),[model]);
  const displayModel=petalsOpen&&openPetalModel?openPetalModel:model;
  const previewHull=hullProfile(model.id);
  const sheet=showcaseSheet(model);
  // Browsing presentation models must not change the battle's shared STL choice.
  const setSelected = id=>{setScsOpen(false);setPetalsOpen(false);setLocalSelected(id);};
  const changeRace=id=>{setRace(id);setSelected(shipsForRace(SHOWCASE_MODELS,id)[0]?.id??'');};

  return (
    <section className="panel vorchan-showcase" aria-labelledby="vorchan-showcase-title">
      <div className="sectionhead">
        <h2 id="vorchan-showcase-title">3D Model Viewer</h2>
        <span>Public 3D preview</span>
      </div>
      <p>Choose A Race, Then Inspect Its Ships, Light Combat Vessel Groups, Fighter Flights, Breaching Pod Groups And Shuttles. Models Start Bow-On. Forward And Aft Mark The Expected Orientation On The Grid. Drag To Rotate And Hold Shift While Scrolling To Zoom.</p>
      <div className="model-showcase-controls">
        {showSelector && <><label htmlFor="model-race-choice">Race</label>
        <select id="model-race-choice" value={race} onChange={event=>changeRace(event.target.value)}>{showcaseRaces.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select>
        <label htmlFor="vorchan-model-choice">Select Model</label>
        <select id="vorchan-model-choice" value={model.id} onChange={(event) => setSelected(event.target.value)}>
          {raceModels.map(item => <option key={item.id} value={item.id}>{shipDisplayName(item.label)}</option>)}
        </select></>}
      </div>
      <div className="model-showcase-actions">
        <button type="button" data-testid="model-3d-preview" aria-expanded={open} title={model.label} onClick={() => setOpen((value) => !value)}>
          {open ? 'Close 3D Viewer' : 'Preview Model'}
        </button>
        <button type="button" className="secondary" ref={scsOpener} data-testid="model-scs-preview" aria-haspopup="dialog" aria-expanded={scsOpen} disabled={!sheet} title={sheet?.button??'No control sheet available'} onClick={()=>setScsOpen(true)}>Preview SCS</button>
      </div>
      {scsOpen&&sheet&&<ShowcaseSheet key={sheet.id} sheet={sheet} openerRef={scsOpener} onClose={()=>setScsOpen(false)}/>}
      {previewHull?.source?.publicationStatus==='official-published'&&!previewHull.automaticCombatReady&&<p className="hint">Official AoG Ship · Model And SCS Preview · Battle Activation Pending</p>}
      {open && <ModelViewport model={displayModel} paused={scsOpen} canTogglePetals={!!openPetalModel} onTogglePetals={()=>setPetalsOpen(value=>!value)} />}
      {/* Original model attribution retained in docs/MODEL_ATTRIBUTION.md. */}
    </section>
  );
}
