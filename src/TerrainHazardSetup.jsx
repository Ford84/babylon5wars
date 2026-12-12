import React,{useState} from 'react';
import {MAP_PRESETS,boardHexes,boardContains} from '../shared/battle-setup.mjs';
import {BATTLEFIELD_TYPES,TERRAIN_LABELS,TERRAIN_COLOURS,battlefieldType,battlefieldSettings,isGlobalStorm,newTerrainZone,paintTerrainHexes,hexKey} from '../shared/terrain-editor.mjs';
import {FACING_OPTIONS} from '../shared/ship-facing.mjs';
import TerrainHexPicker from './TerrainHexPicker.jsx';
import {PLANET_MODELS,PLANET_EDGES,planetaryEdgeHexes,ASTEROID_MODELS,isIndividualAsteroid,placeIndividualAsteroid} from '../shared/terrain-models.mjs';
import HyperspaceHazardSetup from './HyperspaceHazardSetup.jsx';
import {HYPERSPACE_HAZARD_TYPES} from '../shared/hyperspace-scenario-setup.mjs';
export default function TerrainHazardSetup(props){
 const {game}=props,advanced=(game.terrain_hazards??[]).some(h=>HYPERSPACE_HAZARD_TYPES.includes(h.type));
 return <>{!advanced&&<GraphicalTerrainHazardSetup {...props}/>}{game.map_environment==='hyperspace'&&game.mode==='multiplayer'&&game.private_fleets!==1&&(advanced||!(game.terrain_hazards??[]).length)&&<HyperspaceHazardSetup {...props}/>}</>;
}
const zoneLabel=h=>isIndividualAsteroid(h)?ASTEROID_MODELS[h.modelId]?.label??'Individual Asteroid':TERRAIN_LABELS[h.type];
function GraphicalTerrainHazardSetup({game,busy,onSave}){
 const map=MAP_PRESETS[game.map_preset]??MAP_PRESETS.standard;
 const [type,setType]=useState(()=>battlefieldType(game)),[zones,setZones]=useState(()=>structuredClone((game.terrain_hazards??[]).filter(h=>!isGlobalStorm(h)))),[selected,setSelected]=useState(''),[newType,setNewType]=useState('asteroid'),[brush,setBrush]=useState(0),[tool,setTool]=useState('paint'),[error,setError]=useState('');
 const zone=zones.find(h=>h.id===selected),bodies=zones.filter(h=>['planet','moon'].includes(h.type));
 const update=fn=>setZones(old=>old.map(h=>h.id===selected?fn(h):h));
 const patch=p=>update(h=>({...h,...p}));
 const add=()=>{const z=newTerrainZone(newType,zones,map);setZones(old=>[...old,z]);setSelected(z.id);setTool('paint');};
 const rockPatch=p=>{try{const next={...zone,...p};const placed=next.asteroidCentre?placeIndividualAsteroid(map,next):next;patch(placed);setError('');}catch(e){setError(e.message);}};
 const pick=p=>{if(!zone||zone.type==='planet')return;if(isIndividualAsteroid(zone)){rockPatch({asteroidCentre:p});return;}if(tool==='source'&&zone.type==='gravity'){update(h=>{const {edge,...rest}=h;return {...rest,source:p};});setTool('paint');}else update(h=>({...h,hexes:paintTerrainHexes(map,h.hexes,p,brush,tool==='erase')}));};
 const attachBody=value=>{update(h=>{const {bodyId,source,edge,physicalSource,...rest}=h;if(value)return {...rest,bodyId:value};return h.type==='gravity'?{...rest,edge:edge??0}:rest;});setTool('paint');};
 const setEdge=value=>update(h=>{const {source,physicalSource,...rest}=h;return {...rest,edge:Number(value)};});
 const save=()=>{try{battlefieldSettings(type,game.map_preset,zones);setError('');onSave({battlefieldType:type,terrainHazards:zones});}catch(e){setError(e.message);}};
 const dirty=type!==battlefieldType(game)||JSON.stringify(zones)!==JSON.stringify((game.terrain_hazards??[]).filter(h=>!isGlobalStorm(h)));
 return <section className="panel" aria-label="Terrain and Hazards"><h2>Terrain And Hazards</h2>
 <fieldset disabled={busy}><legend>Map Type</legend><label>Battlefield Environment<select value={type} onChange={e=>setType(e.target.value)}>{Object.entries(BATTLEFIELD_TYPES).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
 <p className="hint">{type==='nebula'?'Nebula rules apply to the entire battlefield.':type==='electromagnetic-storm'?'The entire board is affected by an electromagnetic storm every turn.':type==='hyperspace'?'Hyperspace currents are enabled.':'Ordinary normal-space conditions.'}</p>
 <label>New Terrain Feature<select value={newType} onChange={e=>setNewType(e.target.value)}>{Object.entries(TERRAIN_LABELS).filter(([id])=>id!=='nebula'&&(id!=='electromagnetic-storm'||type!=='electromagnetic-storm')).map(([id,label])=><option key={id} value={id}>{label}</option>)}<option value="individual-asteroid">Individual Asteroid</option></select></label><button type="button" disabled={zones.length>=126||type==='electromagnetic-storm'&&newType==='electromagnetic-storm'} onClick={add}>Add Terrain Feature</button>
 {zones.length>0&&<label>Selected Terrain Zone<select value={selected} onChange={e=>{setSelected(e.target.value);setTool('paint');}}><option value="">Choose Zone</option>{zones.map(h=><option key={h.id} value={h.id}>{zoneLabel(h)} · {h.id} · {h.hexes.length} Hexes</option>)}</select></label>}
 {zone&&<fieldset><legend>{zoneLabel(zone)} · {zone.hexes.length} Hexes</legend>
 {zone.type==='planet'||zone.type==='moon'?<label>Planetary Appearance<select value={zone.modelId} onChange={e=>patch({modelId:e.target.value})}>{Object.values(PLANET_MODELS).map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label>:null}
 {isIndividualAsteroid(zone)?<>
 <label>Asteroid Shape<select value={zone.modelId} onChange={e=>rockPatch({modelId:e.target.value})}>{Object.values(ASTEROID_MODELS).map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
 <label>Hex Coverage<select value={zone.asteroidRadius} onChange={e=>rockPatch({asteroidRadius:Number(e.target.value)})}>{[0,1,2,3,4].map(n=><option key={n} value={n}>{1+3*n*(n+1)} Hexes ({2*n+1} Across)</option>)}</select></label>
 <label>Asteroid Rotation (Degrees)<input type="range" min="0" max="359" step="1" value={zone.asteroidRotation} onChange={e=>rockPatch({asteroidRotation:Number(e.target.value)})}/><output>{zone.asteroidRotation}°</output></label>
 <p className="hint">{zone.asteroidCentre?'Centre Hex: '+hexKey(zone.asteroidCentre):'Click a centre hex to place the asteroid.'} Click another hex to move it. The full footprint must fit on the board. Rotation changes appearance only; occupied hexes use the existing asteroid hazard rules.</p>
 </>:zone.type==='planet'?<><label>Board Edge<select value={zone.boardEdge} onChange={e=>patch({boardEdge:e.target.value,hexes:planetaryEdgeHexes(map,e.target.value,zone.curvature)})}>{PLANET_EDGES.map(edge=><option key={edge} value={edge}>{edge[0].toUpperCase()+edge.slice(1)}</option>)}</select></label><label>Surface Curvature<select value={zone.curvature} onChange={e=>patch({curvature:Number(e.target.value),hexes:planetaryEdgeHexes(map,zone.boardEdge,Number(e.target.value))})}>{['Straight','Slight','Pronounced'].map((label,i)=><option key={i} value={i}>{label}</option>)}</select></label><p className="hint">The globe is rendered beyond the selected edge. Surface hexes are fixed by this choice. Solid surface hexes trigger collisions, landing checks and weapon obstruction. Add atmosphere or gravity zones and attach them to this body to connect their effects. A linked atmosphere enlarges the rendered globe and fits its envelope to the painted hexes; top or bottom placement is recommended. The surface and hazard hexes do not change.</p></>:<>
 <label>Placement Tool<select value={tool} onChange={e=>setTool(e.target.value)}><option value="paint">Add Hexes</option><option value="erase">Remove Hexes</option>{zone.type==='gravity'&&!zone.bodyId&&<option value="source">Pick Gravity Source Hex</option>}</select></label>
 <label>Brush Radius<select value={brush} onChange={e=>setBrush(Number(e.target.value))}>{[0,1,2,3,4].map(n=><option key={n} value={n}>{n===0?'Single Hex':n+' Rings'}</option>)}</select></label>
 <button type="button" className="secondary" onClick={()=>patch({hexes:[]})}>Clear Zone Hexes</button> <button type="button" className="secondary" onClick={()=>{if(map.columns*map.rows>10000){setError('A single local zone is limited to 10,000 hexes');return;}patch({hexes:[...boardHexes(map)]});}}>Fill Board</button>
 </>}
 {['atmosphere','gravity'].includes(zone.type)&&<><label>Attached Planet Or Moon<select value={zone.bodyId??''} onChange={e=>attachBody(e.target.value)}><option value="">Independent Zone</option>{bodies.map(b=><option key={b.id} value={b.id}>{PLANET_MODELS[b.modelId]?.label??b.type} · {b.id}</option>)}</select></label>{zone.bodyId&&<p className="hint">This zone is removed if its planetary body is destroyed. {zone.type==='gravity'?'Gravity pulls towards the planet edge or the moon centre.':'The atmosphere also determines whether a craft may land safely. For an edge planet, painting atmospheric hexes automatically fits its 3D envelope; Fill Board creates a full-atmosphere view.'} Paint the affected hexes and set the {zone.type==='gravity'?'strength':'thickness'} below.</p>}</>}
 {zone.type==='debris'&&<label>Debris Strength<input type="number" min="1" max="20" value={zone.strength} onChange={e=>patch({strength:Number(e.target.value)})}/></label>}
 {zone.type==='atmosphere'&&<label>Atmospheric Thickness<input type="number" min="1" max="20" value={zone.thickness} onChange={e=>patch({thickness:Number(e.target.value)})}/></label>}
 {zone.type==='gravity'&&<><label>Gravity Strength<input type="number" min="1" max="20" value={zone.strength} onChange={e=>patch({strength:Number(e.target.value)})}/></label>{!zone.bodyId&&<><label>Gravity Direction<select value={zone.source?'source':String(zone.edge)} onChange={e=>{if(e.target.value==='source')setTool('source');else{setEdge(e.target.value);setTool('paint');}}}>{FACING_OPTIONS.map(f=><option key={f.value} value={f.value}>Towards {f.label} Edge</option>)}<option value="source">Specific Source Hex</option></select></label><p>{zone.source?'Source: '+hexKey(zone.source):tool==='source'?'Click the source hex on the map.':'Optional: choose a specific source hex.'}</p>{zone.source&&<label className="check-row"><input type="checkbox" checked={zone.physicalSource===true} onChange={e=>patch({physicalSource:e.target.checked})}/>Physical Gravity Source</label>}</>}</>}
 {zone.type==='meteor-swarm'&&<label>Meteor Hit Modifier<input type="number" min="-10" max="10" value={zone.classModifier??0} onChange={e=>patch({classModifier:Number(e.target.value)})}/></label>}
 {zone.type==='electromagnetic-storm'&&<label>Storm Turns (blank = every turn)<input value={zone.turns?.join(',')??''} onChange={e=>update(h=>{const {turns,...rest}=h;return e.target.value.trim()?{...rest,turns:e.target.value.split(',').map(Number)}:rest;})}/></label>}
 {bodies.some(b=>b.id===zone.id)&&zones.some(h=>h.bodyId===zone.id)&&<p className="hint">Removing this body also removes its attached atmosphere and gravity zones.</p>}
 {zone.type==='moon'&&<p className="hint">Paint the occupied hexes; the globe is scaled to that footprint.</p>}
 {zone.type==='nebula'&&<p className="hint">Legacy zone retained; choose the Nebula map type for active nebula rules.</p>}
 <button type="button" className="secondary" onClick={()=>{setZones(old=>old.filter(h=>h.id!==selected&&h.bodyId!==selected));setSelected('');}}>Remove Terrain Feature</button></fieldset>}
 <p className="hint">{isIndividualAsteroid(zone)?'Click a hex to position the selected asteroid. Its occupied hexes are highlighted.':'Click hexes to paint the selected zone. Different zones can overlap. Select Remove Hexes to erase.'}</p>
 <TerrainHexPicker map={map} zones={zones} selectedId={selected} source={zone?.source} onPick={pick} disabled={busy||!zone||zone.type==='planet'}/>
 <div className="hint">{zones.map(h=><span key={h.id} style={{display:'inline-block',marginRight:'1em'}}><span style={{color:TERRAIN_COLOURS[h.type]}}>■ </span>{zoneLabel(h)} · {h.hexes.length} Hexes</span>)}</div>
 {error&&<p role="alert" className="error">{error}</p>}<button type="button" disabled={busy||!dirty} onClick={save}>Save Terrain Scenario</button></fieldset>
 </section>;
}
