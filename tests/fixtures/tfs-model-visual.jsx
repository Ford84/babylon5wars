import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import Map3D from '../../src/Map3D.jsx';
import ModelViewport from '../../src/ModelViewport.jsx';
import {fighterModel} from '../../shared/ship-assets.mjs';
import '../../src/style.css';
const ids=['narn-gorith-v2-2e-sf','raider-delta-v-v2-2e-rpp','raider-double-v-v1-2e-rpp','drazi-star-snake-v2-2e-sf','gaim-koist-v2-2e-sf'];
function Fixture(){
 const [id,setId]=useState(ids[0]),[facing,setFacing]=useState(0),[view,setView]=useState('map'),[selected,setSelected]=useState('craft');
 const craft={id:'craft',label:id,owner_id:'p1',q:10,r:10,facing,speed:0,status:'deployed',kind:'fighter-flight',flightType:id,fighters:Array.from({length:6},(_,i)=>({slot:i+1,damage:0,destroyed:false,droppedOut:false}))};
 return <><div><select id="model" value={id} onChange={e=>{window.audit=null;setId(e.target.value);}}>{ids.map(x=><option key={x}>{x}</option>)}</select><button id="face" onClick={()=>setFacing(x=>(x+1)%6)}>Facing {facing}</button><button id="map" onClick={()=>setView('map')}>Map</button><button id="preview" onClick={()=>setView('preview')}>Preview</button></div><div style={{width:900,height:650}}>{view==='map'?<Map3D ships={[craft]} selected={selected} setSelected={setSelected} auditFighters auditTokens useTacticalModels={false} useGpuCompression={false} onRenderAudit={rows=>window.audit=rows}/>:<ModelViewport key={id} model={fighterModel(id)}/>}</div></>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
