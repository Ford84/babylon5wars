import {mountDeck} from './raider-carrier-deck.mjs';
import {webglContextAudit} from './webgl-context-audit.mjs';
import {installViewerWheel} from './viewer-wheel.mjs';
import {MODEL_DEFAULTS,glbPreviewExtent} from '../shared/ship-assets.mjs';
import {acquireModelAsset} from './model-loaders.js';
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {applyVorchanColourScheme,getVorchanMaterial} from './vorchanMaterial.js';
import {createShowcaseCamera} from './showcase-camera.js';
import {createPreviewFormation,addGlbPreview} from './showcase-model-geometry.js';

export default function ModelViewport({ model, paused = false, canTogglePetals = false, onTogglePetals }) {
  const mount = useRef(null), playback = useRef(null), pausedRef = useRef(paused), zoomRef = useRef(null), cameraState = useRef({});
  useLayoutEffect(()=>{pausedRef.current=paused;playback.current?.(paused);},[paused]);
  const [status, setStatus] = useState('Loading model…');

  useEffect(() => {
    const host = mount.current;
    if (!host) return undefined;

    setStatus('Loading model…');
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch (error) {
      webglContextAudit.failed('preview',error?.message);
      setStatus('3D preview is unavailable in this browser.');
      return undefined;
    }

    const contextAudit=webglContextAudit.open('preview');
    let contextLost=false;
    const lost=event=>{event.preventDefault();contextLost=true;contextAudit.lose(event.statusMessage||'WebGL context lost');setStatus('3D preview graphics lost. Reopen the preview to retry.');};
    renderer.domElement.addEventListener('webglcontextlost',lost);
    let alive = true;
    let frame = null;
    let deck = null, geometry = null, lease = null, tokenMaterial = null;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x071328);
    const commonScale=!!model.visualSizeCategory;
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
    const {camera,controls,reportZoom,zoom:cameraZoom,resize:resizeCamera,remember}=createShowcaseCamera({host,renderer,commonScale,cameraState});
    const zoom=factor=>{if(alive&&!contextLost&&!pausedRef.current)cameraZoom(factor);};
    zoomRef.current=zoom;reportZoom();
    const removeWheel=installViewerWheel(renderer.domElement,zoom,{blockNativeWheel:true,isActive:()=>alive&&!contextLost&&!pausedRef.current});

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(Math.max(1,host.clientWidth), Math.max(1,host.clientHeight), false);
    host.replaceChildren(renderer.domElement);

    const resize = () => {
      // Hidden previews release their large drawing buffer; resize restores it on resume.
      if (!alive || contextLost || pausedRef.current) return;
      resizeCamera();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const animate = () => {
      frame = null;
      if (!alive || contextLost || pausedRef.current) return;
      controls.update();reportZoom();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    };
    let inputConnected = true;
    const setPaused = value => {
      if (value) {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
        controls.enabled = false;
        if(!contextLost){renderer.setPixelRatio(1);renderer.setSize(1,1,false);}
        // Remove OrbitControls' canvas/document listeners while the modal owns input.
        if (inputConnected) { controls.disconnect(); inputConnected = false; }
      } else if (alive&&!contextLost) {
        if (!inputConnected) { controls.connect(renderer.domElement); inputConnected = true; }
        controls.enabled = true;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2));
        resize();
        if (frame === null) frame = requestAnimationFrame(animate);
      }
    };
    playback.current = setPaused;
    resize();
    setPaused(pausedRef.current);

    // Clone the already-leased geometry/materials; never load six independent assets.
    const {formation,countLabel,addFormation}=createPreviewFormation(group,model);
    if(model.format==='token'){
      const shape=new THREE.Shape();const points=model.token==='civilian-passenger-liner'?[[-2,-10],[2,-10],[2,-7],[5,-5],[5,0],[8,4],[8,10],[3,7],[3,11],[1,11],[1,8],[-1,8],[-1,11],[-3,11],[-3,7],[-8,10],[-8,4],[-5,0],[-5,-5],[-2,-7]]:(model.token||model.id)==='primus'?[[-3,-10],[-1,-10],[-1,-3],[1,-3],[1,-10],[3,-10],[4,-2],[10,4],[9,7],[3,5],[2,11],[-2,11],[-3,5],[-9,7],[-10,4],[-4,-2]]:[[0,-2],[-2.4,-1],[-1.5,1.3],[0,2],[1.5,1.3],[2.4,-1]];points.forEach(([x,y],i)=>i?shape.lineTo(x,-y):shape.moveTo(x,-y));shape.closePath();geometry=new THREE.ExtrudeGeometry(shape,{depth:(model.token||model.id)==='primus'?1:.3,bevelEnabled:false});const mesh=new THREE.Mesh(geometry,tokenMaterial=new THREE.MeshStandardMaterial({color:0x805ba4,metalness:.35,roughness:.6}));mesh.rotation.x=-Math.PI/2;mesh.scale.setScalar(model.token==='civilian-passenger-liner'?1.25:(model.token||model.id)==='primus'?1.25:5);if(commonScale){mesh.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(mesh),size=b.getSize(new THREE.Vector3()),centre=b.getCenter(new THREE.Vector3()),factor=model.previewSize/glbPreviewExtent(model,size);mesh.position.sub(centre).multiplyScalar(factor);mesh.scale.multiplyScalar(factor);}addFormation(mesh);setStatus(model.label+countLabel+' · temporary tactical counter (3D model pending)');
    }else if(['glb','glb-gzip'].includes(model.format)){
      (async()=>{lease=acquireModelAsset(model);const source=await lease.ready;if(!alive||contextLost)return;addGlbPreview({source,model,commonScale,group,formation,addFormation});
      if(model.deckFighter){deck=mountDeck(group);deck?.preview();}
      setStatus(model.label+countLabel+' · drag to rotate · Shift + scroll to zoom');})().catch(()=>{if(alive&&!contextLost)setStatus('Model asset unavailable: '+model.label);});
    }else (lease=acquireModelAsset(model)).ready.then(source=>{
      if(!alive||contextLost)return;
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
        if (alive&&!contextLost) setStatus('Could not load this model. Please try another variant.');
      });

    return () => {
      remember();
      alive = false;
      if(frame !== null) cancelAnimationFrame(frame);
      playback.current = null;
      observer.disconnect();
      removeWheel();zoomRef.current=null;
      controls.dispose();
      deck?.dispose();group.clear();lease?.release();geometry?.dispose();tokenMaterial?.dispose();
      material.dispose();
      grid.geometry.dispose();
      if (Array.isArray(grid.material)) grid.material.forEach((item) => item.dispose());
      else grid.material.dispose();
      renderer.domElement.removeEventListener('webglcontextlost',lost);
      renderer.dispose();contextAudit.close();
      host.replaceChildren();
    };
  }, [model]);

  return (
    <div className="model-viewer-wrap" data-model-paused={paused} style={paused?{visibility:'hidden',pointerEvents:'none'}:undefined} inert={paused?true:undefined}>
      <div className="model-viewer-status" aria-live="polite">{status}</div>
      <div className="map3d-controls" role="group" aria-label="Model Zoom"><button type="button" onClick={()=>zoomRef.current?.(1/1.3)}>− Zoom Out</button><button type="button" onClick={()=>zoomRef.current?.(1.3)}>+ Zoom In</button></div>
      {canTogglePetals&&<button type="button" className="secondary" data-testid="model-petal-toggle" aria-pressed={model.petalPose==='open'} onClick={onTogglePetals}>{model.petalPose==='open'?'Close Petals':'Open Petals'}</button>}
      <div ref={mount} data-petal-pose={canTogglePetals?(model.petalPose??'closed'):undefined} className="model-showcase-canvas" style={paused?{display:'none'}:undefined} aria-label={`${model.label} interactive 3D preview`} />
    </div>
  );
}
