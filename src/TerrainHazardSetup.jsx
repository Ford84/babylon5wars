import React from 'react';
import {TERRAIN_HAZARD_TYPES,validateTerrainHazards} from '../shared/terrain-hazards.mjs';

export default function TerrainHazardSetup({game,busy,onSave}){
 const [terrainType,setTerrainType]=React.useState(game.terrain_type||'clear-space');
 const [source,setSource]=React.useState(JSON.stringify(game.terrain_hazards||[],null,2));
 const [error,setError]=React.useState('');
 React.useEffect(()=>{setTerrainType(game.terrain_type||'clear-space');setSource(JSON.stringify(game.terrain_hazards||[],null,2));setError('');},[game.revision,game.terrain_type,game.terrain_hazards]);
 const save=()=>{try{const terrainHazards=validateTerrainHazards(JSON.parse(source));setError('');onSave({terrainType,terrainHazards});}catch(e){setError(e.message||'Invalid hazard configuration');}};
 return <details className="panel"><summary>Terrain and Hazards</summary><p>Configure scenario terrain and hex-based hazard zones. Hexes use axial coordinates, for example <code>{'{"q":3,"r":4}'}</code>. Each zone needs a unique id, type and non-empty hexes list.</p>
 <label>Terrain Type<select value={terrainType} onChange={e=>setTerrainType(e.target.value)}><option value="clear-space">Clear Space</option><option value="hyperspace">Hyperspace</option><option value="nebula">Nebula</option></select></label>
 <p>Hazard types: {TERRAIN_HAZARD_TYPES.join(', ')}. Type-specific fields follow the shared rules schema, such as atmosphere thickness, gravity strength/source or edge, and optional storm turns.</p>
 <label>Hazard Zones (JSON)<textarea aria-label="Terrain hazard zones JSON" rows="12" spellCheck="false" value={source} onChange={e=>setSource(e.target.value)}/></label>
 {error&&<p role="alert" className="error">{error}</p>}<button disabled={busy} onClick={save}>Save Terrain Scenario</button>
 </details>;
}
