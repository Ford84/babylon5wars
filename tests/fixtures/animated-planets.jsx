import React,{useState} from 'react';
import {checkEarthPass,checkTwoPlanetPass} from './animated-planets-earth.js';
window.checkEarthPass=checkEarthPass;window.checkTwoPlanetPass=checkTwoPlanetPass;
import {createRoot} from 'react-dom/client';
import Map3D from '../../src/Map3D.jsx';
import {modelCacheStats} from '../../src/model-loaders.js';
import {PLANET_MODELS,planetaryEdgeHexes} from '../../shared/terrain-models.mjs';
import {MAP_PRESETS} from '../../shared/battle-setup.mjs';
import {newTerrainZone} from '../../shared/terrain-editor.mjs';
import '../../src/style.css';
window.modelCacheStats=modelCacheStats;
const body=newTerrainZone('planet',[],MAP_PRESETS.standard);
function Fixture(){
 const [id,setId]=useState('planet-continental'),[visible,setVisible]=useState(true),[present,setPresent]=useState(true),[selected,setSelected]=useState(''),[pair,setPair]=useState(false),[meteor,setMeteor]=useState(false);
 const hazards=meteor?[{id:'meteor',type:'meteor-swarm',hexes:[{q:9,r:15},{q:10,r:15},{q:11,r:15},{q:11,r:16},{q:15,r:18}]}]:present?(pair?[{...body,modelId:'planet-continental',boardEdge:'left',hexes:planetaryEdgeHexes(MAP_PRESETS.standard,'left',body.curvature)},{...body,id:'opposite-ice',modelId:'planet-frozen',boardEdge:'right',hexes:planetaryEdgeHexes(MAP_PRESETS.standard,'right',body.curvature)}]:[{...body,modelId:id}]):[];
 return <><label>Planet <select aria-label="Planet" value={id} onChange={e=>setId(e.target.value)}>{Object.values(PLANET_MODELS).map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label><button onClick={()=>setPair(true)}>Both Planets</button><button onClick={()=>setPair(false)}>Single Planet</button><button onClick={()=>setPresent(false)}>Remove Planet</button><button onClick={()=>setMeteor(true)}>Show Meteor Swarm</button><button onClick={()=>setMeteor(false)}>Remove Meteor Swarm</button><button onClick={()=>setVisible(false)}>Close Map</button>{visible&&<Map3D ships={[]} selected={selected} setSelected={setSelected} terrainHazards={hazards} useGpuCompression={false}/>}</>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
