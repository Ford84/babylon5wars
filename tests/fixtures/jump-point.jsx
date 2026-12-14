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
createRoot(document.getElementById('root')).render(<Fixture/>);
