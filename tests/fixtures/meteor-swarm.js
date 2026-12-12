import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {acquireModelAsset} from '../../src/model-loaders.js';
import {createMeteorSwarmObject,createMeteorSwarmTracks,METEOR_SWARM_LIBRARY} from '../../src/meteor-swarm-object.js';
const host=document.querySelector('#view'),status=document.querySelector('#status'),count=document.querySelector('#count'),button=document.querySelector('#pause');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x080b12);
const camera=new THREE.PerspectiveCamera(45,1,.1,200);camera.position.set(22,20,30);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));host.append(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.target.set(0,0,0);
scene.add(new THREE.HemisphereLight(0xc2d8ef,0x48403a,2.2));
const key=new THREE.DirectionalLight(0xffe5ca,3.1);key.position.set(-10,20,12);scene.add(key);
const grid=new THREE.GridHelper(24,12,0x363d49,0x242a35);grid.position.y=-3.4;scene.add(grid);
let source=null,swarm=null,paused=false,closed=false,last=null,frame=0;
const lease=acquireModelAsset(METEOR_SWARM_LIBRARY);
function rebuild(){
 if(closed)return;swarm?.dispose();
 swarm=createMeteorSwarmObject({source,tracks:createMeteorSwarmTracks({count:Number(count.value),seed:42})});scene.add(swarm.root);
 status.textContent=swarm.detailCount+' textured / '+swarm.proxyCount+' lightweight rocks';
 status.dataset.rockCount=String(swarm.rockCount);
}
rebuild();lease.ready.then(value=>{if(!closed){source=value;rebuild();}}).catch(()=>{if(!closed)status.textContent+=' · asset unavailable';});
count.addEventListener('change',rebuild);
button.addEventListener('click',()=>{paused=!paused;button.textContent=paused?'Resume':'Pause';});
function resize(){const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
const observer=new ResizeObserver(resize);observer.observe(host);resize();
function tick(now){if(closed)return;const dt=last===null?0:Math.min((now-last)/1000,.1);last=now;if(!paused&&!document.hidden)swarm?.update(dt);controls.update();renderer.render(scene,camera);frame=requestAnimationFrame(tick);}
frame=requestAnimationFrame(tick);
window.addEventListener('pagehide',()=>{closed=true;cancelAnimationFrame(frame);observer.disconnect();swarm?.dispose();lease.release();grid.geometry.dispose();grid.material.dispose();controls.dispose();renderer.dispose();},{once:true});
