import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

// Camera geometry and ordinary orbit/zoom only; modal pause and renderer lifetime
// are deliberately owned by ModelViewport.
export function createShowcaseCamera({host,renderer,commonScale,cameraState}){
    const cameraMode=commonScale?'orthographic':'perspective';
    host.dataset.cameraProjection=cameraMode;
    const camera=commonScale?new THREE.OrthographicCamera(-36,36,36,-36,.1,1000):new THREE.PerspectiveCamera(38,1,.1,1000);
    camera.position.set(34, 25, 42);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.2;
    controls.minDistance = 15;
    controls.maxDistance = 140;
    if(commonScale){controls.minZoom=.4;controls.maxZoom=12;}
    controls.target.set(0, 0, 0);
    const initialDistance=camera.position.distanceTo(controls.target);
    if(cameraState.current[cameraMode]){const saved=cameraState.current[cameraMode];camera.position.copy(saved.position);controls.target.copy(saved.target);camera.zoom=saved.zoom;camera.updateProjectionMatrix();controls.update();}
    const reportZoom=()=>{const value=(commonScale?camera.zoom:initialDistance/camera.position.distanceTo(controls.target)).toFixed(5);if(host.dataset.cameraZoom!==value)host.dataset.cameraZoom=value;};
    const zoom=factor=>{
      if(commonScale){camera.zoom=THREE.MathUtils.clamp(camera.zoom*factor,controls.minZoom,controls.maxZoom);camera.updateProjectionMatrix();}
      else{const offset=camera.position.clone().sub(controls.target);offset.setLength(THREE.MathUtils.clamp(offset.length()/factor,controls.minDistance,controls.maxDistance));camera.position.copy(controls.target).add(offset);}
      controls.update();reportZoom();
    };

 const resize=()=>{
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      if(commonScale){const aspect=width/height,half=36;camera.left=-half*Math.max(1,aspect);camera.right=-camera.left;camera.top=half*Math.max(1,1/aspect);camera.bottom=-camera.top;}else camera.aspect=width/height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
 };
 const remember=()=>{cameraState.current[cameraMode]={position:camera.position.clone(),target:controls.target.clone(),zoom:camera.zoom};};
 return {camera,controls,reportZoom,zoom,resize,remember};
}
