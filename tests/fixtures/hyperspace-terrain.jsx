import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import HyperspaceHazardSetup from '../../src/HyperspaceHazardSetup.jsx';
import '../../src/style.css';
const members=[{user_id:'p1',display_name:'Player One'},{user_id:'p2',display_name:'Player Two'}];
function Fixture(){
 const [saved,setSaved]=useState([]),[epoch,setEpoch]=useState(0);
 return <main><button onClick={()=>setEpoch(n=>n+1)}>Reopen Saved Terrain</button>
 <HyperspaceHazardSetup key={epoch} game={{mode:'multiplayer',private_fleets:0,map_preset:'standard',terrain_hazards:saved}} members={members} busy={false} onSave={patch=>{window.savedTerrain=patch;setSaved(patch.terrainHazards);}}/>
 </main>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
