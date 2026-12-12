import React,{useState} from 'react';
import {checkEarthPass,checkTwoPlanetPass} from './animated-planets-earth.js';
window.checkEarthPass=checkEarthPass;window.checkTwoPlanetPass=checkTwoPlanetPass;
import {createRoot} from 'react-dom/client';
import Map3D from '../../src/Map3D.jsx';
import {modelCacheStats} from '../../src/model-loaders.js';
import {EDGE_BODY_MODELS,planetaryEdgeHexes} from '../../shared/terrain-models.mjs';
import {MAP_PRESETS,boardHexes} from '../../shared/battle-setup.mjs';
import {newTerrainZone} from '../../shared/terrain-editor.mjs';
import '../../src/style.css';
window.modelCacheStats=modelCacheStats;
const body=newTerrainZone('planet',[],MAP_PRESETS.standard);
function Fixture(){
 const [id,setId]=useState('planet-continental'),[visible,setVisible]=useState(true),[present,setPresent]=useState(true),[selected,setSelected]=useState(''),[pair,setPair]=useState(false),[atmosphere,setAtmosphere]=useState(false),[dark,setDark]=useState(false),[energy,setEnergy]=useState(false),[turn,setTurn]=useState(2),[rapids,setRapids]=useState(false);
 const planets=present?(pair?[{...body,modelId:'planet-continental',boardEdge:'left',hexes:planetaryEdgeHexes(MAP_PRESETS.standard,'left',body.curvature)},{...body,id:'opposite-ice',modelId:'planet-frozen',boardEdge:'right',hexes:planetaryEdgeHexes(MAP_PRESETS.standard,'right',body.curvature)}]:[{...body,modelId:id}]):[];
 const hazards=[...planets,...(atmosphere&&present&&!pair?[{id:'linked-atmosphere',type:'atmosphere',bodyId:body.id,thickness:1,hexes:[...boardHexes(MAP_PRESETS.standard)]}]:[]),...(present&&id==='stellar-black-hole'&&!pair?[{id:'black-hole-gravity',type:'gravity',bodyId:body.id,strength:4,hexes:[{q:8,r:12},{q:9,r:12},{q:10,r:12}]}]:[]),...(energy?[{id:'local-nebula',type:'nebula',hexes:[{q:6,r:8},{q:7,r:8},{q:7,r:9}]},{id:'local-storm',type:'electromagnetic-storm',turns:[2],hexes:[{q:10,r:12},{q:11,r:12},{q:11,r:13}]}]:[]),...(dark?[{id:'dark',type:'dark-matter-cloud',hexes:[{q:8,r:12},{q:9,r:12},{q:10,r:12},{q:10,r:13}]}]:[])];
 const scenarioObjects=rapids?[{id:'hyperspace:rapids:preview',kind:'zone',hyperspaceKind:'rapids',label:'Rapids · Strength 7 · Direction 2',severity:7,flowDirection:1,hexes:[{q:8,r:12},{q:9,r:12},{q:10,r:12},{q:11,r:12},{q:8,r:13},{q:9,r:13},{q:10,r:13},{q:11,r:13}]}]:[];
 return <><label>Planet <select aria-label="Planet" value={id} onChange={e=>setId(e.target.value)}>{Object.values(EDGE_BODY_MODELS).map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label><button onClick={()=>setPair(true)}>Both Planets</button><button onClick={()=>setPair(false)}>Single Planet</button><button onClick={()=>setAtmosphere(true)}>Full Atmosphere</button><button onClick={()=>setAtmosphere(false)}>Clear Atmosphere</button><button onClick={()=>setDark(true)}>Show Dark Matter</button><button onClick={()=>setDark(false)}>Hide Dark Matter</button><button onClick={()=>{setEnergy(true);setTurn(2);}}>Show Energy Clouds</button><button onClick={()=>setTurn(3)}>Inactive Storm Turn</button><button onClick={()=>setEnergy(false)}>Hide Energy Clouds</button><button onClick={()=>setPresent(false)}>Remove Planet</button><button onClick={()=>setRapids(true)}>Show Hyperspace Rapids</button><button onClick={()=>setRapids(false)}>Hide Hyperspace Rapids</button><button onClick={()=>setVisible(false)}>Close Map</button>{visible&&<Map3D ships={[]} selected={selected} setSelected={setSelected} terrainHazards={hazards} scenarioObjects={scenarioObjects} environment={rapids?'hyperspace':'normal-space'} turn={turn} useGpuCompression={false}/>}</>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
