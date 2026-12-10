import {HYPERSPACE_HAZARD_TYPES,validateScenarioHazards} from '../shared/hyperspace-scenario-setup.mjs';
import React from 'react';
import {TERRAIN_HAZARD_TYPES} from '../shared/terrain-hazards.mjs';

export default function HyperspaceHazardSetup({game,busy,onSave}){
 const [terrainType,setTerrainType]=React.useState(game.terrain_type||'clear-space');
 const [source,setSource]=React.useState(JSON.stringify(game.terrain_hazards||[],null,2));
 const [error,setError]=React.useState('');
 React.useEffect(()=>{setTerrainType(game.terrain_type||'clear-space');setSource(JSON.stringify(game.terrain_hazards||[],null,2));setError('');},[game.revision,game.terrain_type,game.terrain_hazards]);
 const save=()=>{try{const terrainHazards=validateScenarioHazards(JSON.parse(source),{mapPreset:game.map_preset,environment:game.map_environment??'normal-space',terrainType,mode:game.mode,privateFleets:game.private_fleets===1}).hazards;setError('');onSave({terrainType,terrainHazards});}catch(e){setError(e.message||'Invalid hazard configuration');}};
 return <details className="panel"><summary>Terrain and Hazards</summary><p>Configure scenario terrain and hex-based hazard zones. Hexes use axial coordinates, for example <code>{'{"q":3,"r":4}'}</code>. Each zone needs a unique id, type and non-empty hexes list.</p>
 <label>Terrain Type<select value={terrainType} onChange={e=>setTerrainType(e.target.value)}><option value="clear-space">Clear Space</option><option value="hyperspace">Hyperspace</option><option value="nebula">Nebula</option></select></label>
 <p>Hazard types: {TERRAIN_HAZARD_TYPES.join(', ')}. Type-specific fields follow the shared rules schema, such as atmosphere thickness, gravity strength/source or edge, and optional storm turns.</p>
 {game.map_environment==='hyperspace'&&<><p>Experimental Hyperspace Hazard Trial · Human Multiplayer, Public Fleets, One Hazard Type. Linked/Boarding Equipment And Unsupported Waveform Sizes Are Rejected At Start. Save Hyperspace As Terrain Type. Rapids Resistance Defaults To Two Levels; The Host May Record Each Player's Announced Choice In resistanceByOwner Before Start.</p><div className="actions">{HYPERSPACE_HAZARD_TYPES.map((type,i)=><button key={type} type="button" className="secondary" onClick={()=>{setTerrainType('hyperspace');const q=3,r=10,id='hyperspace-hazard';setSource(JSON.stringify([i===0?{id,type,centre:{q,r},clockwise:true}:i===1?{id,type,hexes:[{q,r},{q,r:r+1}],speed:0,direction:1}:{id,type,hexes:[{q,r}],severity:3,flowDirection:1}],null,2));}}>Example {type.replace('hyperspace-','')}</button>)}</div></>}
 <label>Hazard Zones (JSON)<textarea aria-label="Terrain hazard zones JSON" rows="12" spellCheck="false" value={source} onChange={e=>setSource(e.target.value)}/></label>
 {error&&<p role="alert" className="error">{error}</p>}<button disabled={busy} onClick={save}>Save Terrain Scenario</button>
 </details>;
}
