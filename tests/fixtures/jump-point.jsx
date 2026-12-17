import * as THREE from 'three';
import {createJumpPointAnimator} from '../../src/jump-point-effects-3d.js';
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import Map3D from '../../src/Map3D.jsx';
import Map2D from '../../src/Map2D.jsx';
import {JumpFormation} from '../../src/OperationsActions.jsx';
import {useJumpPlacement} from '../../src/jump-placement-ui.mjs';
import '../../src/style.css';
const point={id:'jump-a',shipId:'a',kind:'jump-point',label:'Gold Vortex',q:4,r:4,facing:0,status:'forming'};
function PlacementFixture(){
 const [mode,setMode]=useState('2d'),[selected,setSelected]=useState('ship'),[locked,setLocked]=useState(false),[sent,setSent]=useState(null),[environment,setEnvironment]=useState('normal-space');
 const ship={id:'ship',owner_id:'player',label:'Test Ship',q:10,r:15,facing:0,public_state:{libraryId:'centauri-vorchar-v2-2e-sf',condition:{shipDestroyed:false}}};
 const detail={game:{status:'active',phase_id:'jump_formation',turn:3,map_preset:'standard',map_environment:environment},needsAction:!locked,ships:[ship],jumpStatus:{ship:{ready:true,risk:0,reasons:[]}},jumpPoints:[],scenario:{terrainHazards:[]}};
 const control=useJumpPlacement(detail,'player',false,'placement:'+environment),Map=mode==='3d'?Map3D:Map2D;
 return <><button id="switch-environment" onClick={()=>setEnvironment(e=>e==='hyperspace'?'normal-space':'hyperspace')}>Switch Environment</button><button id="switch-map" onClick={()=>setMode(m=>m==='3d'?'2d':'3d')}>Switch Map</button><button id="lock" onClick={()=>setLocked(true)}>Lock</button><Map ships={[]} selected={selected} setSelected={setSelected} jumpPicker={control?.picker} preset="standard" environment={environment} onPerformanceSample={()=>{}}/>{!locked&&<JumpFormation detail={detail} ship={ship} jumpPicker={control?.picker} send={setSent} busy={locked}/>}<output id="sent">{JSON.stringify(sent)}</output></>;
}
function Fixture(){const [placement,setPlacement]=useState(false),[points,setPoints]=useState([point]),[visible,setVisible]=useState(true),[selected,setSelected]=useState(point.id);
 if(placement)return <PlacementFixture/>;
 return <><button id="placement" onClick={()=>setPlacement(true)}>Placement Test</button><button id="activate" onClick={()=>setPoints(p=>p.map(x=>({...x,status:'open'})))}>Activate</button><button id="refresh" onClick={()=>setPoints(p=>p.map(x=>({...x})))}>Refresh</button><button id="close" onClick={()=>setPoints([])}>Authoritative Closure</button><button id="reopen" onClick={()=>setPoints([{...point,id:'jump-b',status:'open'}])}>Load Open Point</button><button id="arrive" onClick={()=>setPoints([{...point,id:'arrival-a',label:'Blue Exit Vortex',vortexRole:'exit',visualOnly:true,arrivalComplete:true,status:'open'}])}>Arrival</button><button id="unmount" onClick={()=>setVisible(false)}>Unmount</button>{visible&&<Map3D ships={points} selected={selected} setSelected={setSelected} preset="standard" onPerformanceSample={s=>window.sample=s}/>}</>;
}
// Isolate the actual material on a UV plane to measure the two fades,
// colour variants and coherent texture motion independently of camera angle.
window.checkJumpSpiralMaterial=()=>{
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:false});
 renderer.setClearColor(0,0);
 const target=new THREE.WebGLRenderTarget(128,128),scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,10);
 camera.position.z=2;
 const animator=createJumpPointAnimator(scene,()=>{},{now:()=>0,schedule:()=>1,cancel:()=>{},reducedMotion:()=>false});
 const group=animator.create({id:'material-probe',status:'open'}),material=group.children[0].material;
 const geometry=new THREE.PlaneGeometry(2,2),plane=new THREE.Mesh(geometry,material);scene.add(plane);
 const sample=()=>{const pixels=new Uint8Array(128*128*4);renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,128,128,pixels);return pixels;};
 const band=(pixels,start,end)=>{let sums=[0,0,0],n=0;for(let y=start;y<end;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4;for(let c=0;c<3;c++)sums[c]+=pixels[i+c];n++;}return sums.map(v=>v/n);};
 try{
  const gold=sample();material.uniforms.exitVortex.value=1;const blue=sample();
  material.uniforms.time.value=1;const rotated=sample();
  material.uniforms.time.value=1/.12;const loop=sample();
  let motion=0,loopDifference=0;for(let i=0;i<blue.length;i+=4){if(Math.abs(blue[i+2]-rotated[i+2])>3)motion++;loopDifference+=Math.abs(blue[i+2]-loop[i+2]);}
  return {gold:band(gold,45,80),blue:band(blue,45,80),throat:band(blue,0,4),lip:band(blue,124,128),motion,loopMeanDifference:loopDifference/(128*128),error:renderer.getContext().getError()};
 }finally{scene.remove(plane);animator.dispose();geometry.dispose();target.dispose();renderer.dispose();}
};
createRoot(document.getElementById('root')).render(<Fixture/>);
