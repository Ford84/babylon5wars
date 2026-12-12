import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import Map3D from '../../src/Map3D.jsx';
import '../../src/style.css';
const point={id:'jump-a',shipId:'a',kind:'jump-point',label:'Gold Vortex',q:4,r:4,facing:0,status:'forming'};
function Fixture(){const [points,setPoints]=useState([point]),[visible,setVisible]=useState(true),[selected,setSelected]=useState(point.id);
 return <><button id="activate" onClick={()=>setPoints(p=>p.map(x=>({...x,status:'open'})))}>Activate</button><button id="refresh" onClick={()=>setPoints(p=>p.map(x=>({...x})))}>Refresh</button><button id="close" onClick={()=>setPoints([])}>Authoritative Closure</button><button id="reopen" onClick={()=>setPoints([{...point,id:'jump-b',status:'open'}])}>Load Open Point</button><button id="arrive" onClick={()=>setPoints([{...point,id:'arrival-a',label:'Blue Exit Vortex',vortexRole:'exit',visualOnly:true,arrivalComplete:true,status:'open'}])}>Arrival</button><button id="unmount" onClick={()=>setVisible(false)}>Unmount</button>{visible&&<Map3D ships={points} selected={selected} setSelected={setSelected} preset="standard" onPerformanceSample={s=>window.sample=s}/>}</>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
