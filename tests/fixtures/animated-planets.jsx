import React,{useState} from 'react';
import {checkEarthPass} from './animated-planets-earth.js';
window.checkEarthPass=checkEarthPass;
import {createRoot} from 'react-dom/client';
import Map3D from '../../src/Map3D.jsx';
import {modelCacheStats} from '../../src/model-loaders.js';
import {PLANET_MODELS} from '../../shared/terrain-models.mjs';
import {MAP_PRESETS} from '../../shared/battle-setup.mjs';
import {newTerrainZone} from '../../shared/terrain-editor.mjs';
import '../../src/style.css';
window.modelCacheStats=modelCacheStats;
const body=newTerrainZone('planet',[],MAP_PRESETS.standard);
function Fixture(){
 const [id,setId]=useState('planet-continental'),[visible,setVisible]=useState(true),[present,setPresent]=useState(true),[selected,setSelected]=useState('');
 const hazards=present?[{...body,modelId:id}]:[];
 return <><label>Planet <select aria-label="Planet" value={id} onChange={e=>setId(e.target.value)}>{Object.values(PLANET_MODELS).map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label><button onClick={()=>setPresent(false)}>Remove Planet</button><button onClick={()=>setVisible(false)}>Close Map</button>{visible&&<Map3D ships={[]} selected={selected} setSelected={setSelected} terrainHazards={hazards} useGpuCompression={false}/>}</>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
