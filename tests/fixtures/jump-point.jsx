import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import Map3D from '../../src/Map3D.jsx';
import '../../src/style.css';
import * as THREE from 'three';
import {createJumpPointAnimator} from '../../src/jump-point-effects-3d.js';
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
const point={id:'jump-a',shipId:'a',kind:'jump-point',label:'Gold Vortex',q:4,r:4,facing:0,status:'forming'};
function Fixture(){const [points,setPoints]=useState([point]),[visible,setVisible]=useState(true),[selected,setSelected]=useState(point.id);
 return <><button id="activate" onClick={()=>setPoints(p=>p.map(x=>({...x,status:'open'})))}>Activate</button><button id="refresh" onClick={()=>setPoints(p=>p.map(x=>({...x})))}>Refresh</button><button id="close" onClick={()=>setPoints([])}>Authoritative Closure</button><button id="reopen" onClick={()=>setPoints([{...point,id:'jump-b',status:'open'}])}>Load Open Point</button><button id="arrive" onClick={()=>setPoints([{...point,id:'arrival-a',label:'Blue Exit Vortex',vortexRole:'exit',visualOnly:true,arrivalComplete:true,status:'open'}])}>Arrival</button><button id="unmount" onClick={()=>setVisible(false)}>Unmount</button>{visible&&<Map3D ships={points} selected={selected} setSelected={setSelected} preset="standard" onPerformanceSample={s=>window.sample=s}/>}</>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
