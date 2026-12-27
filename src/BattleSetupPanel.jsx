import TirrithMapPreview from './TirrithMapPreview.jsx';
import {scenarioMapCells} from '../shared/planet-cracker-scenario-ui.mjs';
import {ScenarioHexOverlay,ScenarioMapLegend} from './ScenarioMapOverlay.jsx';
import {landscapePoint,landscapeBoardFrame} from '../shared/map-camera.mjs';
import {landscapeFacingDegrees,FACING_OPTIONS} from '../shared/ship-facing.mjs';
import React, {useState} from 'react';
import TacticalGraphicsSelect from './TacticalGraphicsSelect.jsx';
import {MAP_PRESETS,boardHexes} from '../shared/battle-setup.mjs';
import {mapEnvironment} from '../shared/map-environment.mjs';
import {terrainDisplayObjects} from '../shared/terrain-models.mjs';
import {battlefieldType,BATTLEFIELD_TYPES} from '../shared/terrain-editor.mjs';
export default function BattleSetupPanel({game,user,mapPreset,onMapPresetChange,mapMode,onMapModeChange,tacticalGraphics,onTacticalGraphicsChange,busy=false,readOnly=false}){
 if(!game)return null;
 const hostCanEdit=!readOnly&&game.status==='setup'&&game.host_id===user?.id;
 return <section className="panel battle-setup-panel" aria-labelledby="battle-setup-title">
 <h2 id="battle-setup-title">Battlefield Setup</h2>
 <p>{hostCanEdit?'Choose the shared board size and shape before starting. Set terrain in Terrain And Hazards and deployment in Fleet Selection.':'Saved battlefield settings. Only the host can edit an unstarted battle after loading it.'}</p>
 <div className="battle-setup-grid">
 <label>Map Size<select aria-label="Map Size" value={mapPreset} onChange={e=>onMapPresetChange(e.target.value)} disabled={busy||!hostCanEdit}>{Object.entries(MAP_PRESETS).map(([id,preset])=><option key={id} value={id}>{preset.label}</option>)}</select></label>
 <div>Battle Year<p>{game.battle_year??'Undated (Legacy Battle)'}</p></div>
 <div>Map Environment<p>{BATTLEFIELD_TYPES[battlefieldType(game)]}</p></div>
 <div>Deployment<p>{game.deployment_mode==='meeting'?'Meeting Engagement':'Free Deployment'}</p></div>
 <label>Battlefield View<select value={mapMode} onChange={e=>onMapModeChange(e.target.value)}><option value="3d">3D Tactical Board</option><option value="2d">Classic 2D Board</option></select></label>
 {onTacticalGraphicsChange&&<TacticalGraphicsSelect value={tacticalGraphics} onChange={onTacticalGraphicsChange}/>}
 </div><TirrithMapPreview preset={mapPreset}/></section>;
}

export function StartingPositions({mapPreset, positions, onChange, disabled,labels=[],environment,scenarioObjects,planetCrackerOptions,terrainHazards=[]}) {
  const [editing,setEditing]=useState(0),theme=mapEnvironment(environment);
  const map=MAP_PRESETS[mapPreset]||MAP_PRESETS.standard,{columns,rows,shape}=map;
  const size=7, dx=Math.sqrt(3)*size, dy=1.5*size, margin=12;
  const frame=landscapeBoardFrame(map),ratio=size/12;
  const xy=(q,r)=>{const p=landscapePoint(dx*(q+r/2),dy*r);return {x:margin+p.x-frame.minX*ratio,y:margin+p.z-frame.minZ*ratio};};
  const width=2*margin+frame.width*ratio,height=2*margin+frame.depth*ratio;
  const terrainObjects=terrainDisplayObjects(terrainHazards,scenarioObjects),scenarioCells=scenarioMapCells(map,terrainObjects,planetCrackerOptions);
  const choose=(i,key,value)=>onChange(positions.map((p,j)=>j===i?{...p,[key]:value}:p));
  const setFacing=(i,value)=>choose(i,'facing',value);
  return <section className="starting-position" aria-labelledby="starting-position-title">
    <h3 id="starting-position-title">Starting Hexes And Facing</h3>
    <p className="hint">Choose each ship’s starting hex and direction. Click a hex on the preview to set a position. The arrow shows the ship's facing.</p>
    <div className="starting-position-grid">
      <div className="starting-position-controls">{positions.map((p,i)=><fieldset key={i} disabled={disabled}>
        <legend><button type="button" className={editing===i?'':'secondary'} onClick={()=>setEditing(i)} aria-pressed={editing===i}>Edit {labels[i]||('Ship '+(i+1))}</button></legend>
        <p>Starting Hex: ({p.q}, {p.r})</p>
        <label>Facing<select aria-label="Facing" value={p.facing} onChange={e=>setFacing(i,Number(e.target.value))}>{FACING_OPTIONS.map(({value,label})=><option key={value} value={value}>{label}</option>)}</select></label>
      </fieldset>)}</div>
      <div className="starting-map-scroll"><svg viewBox={`0 0 ${width} ${height}`} className="starting-map" style={{minWidth:Math.min(width,1800)}} data-board-shape={shape||"axial"} role="img" aria-label={`Starting position map, ${columns} columns by ${rows} rows`}>
        <rect width={width} height={height} rx="8" fill={theme.fallback}/><image href={theme.background} width={width} height={height} preserveAspectRatio="xMidYMid slice" pointerEvents="none"/>
        {Array.from(boardHexes(map),({q,r})=>{const p=xy(q,r);return <polygon data-q={q} data-r={r} key={`${q}-${r}`} onClick={()=>!disabled&&onChange(positions.map((item,j)=>j===editing?{...item,q,r}:item))} points={Array.from({length:6},(_,k)=>`${p.x+size*Math.cos((60*k-30)*Math.PI/180)},${p.y+size*Math.sin((60*k-30)*Math.PI/180)}`).join(' ')} fill="transparent" stroke={theme.grid} strokeOpacity=".72" strokeWidth=".7"/>})}
        <ScenarioHexOverlay cells={scenarioCells} xy={xy} size={size}/>
        {positions.map((p,i)=>{const c=xy(p.q,p.r);return <g key={i} pointerEvents="none" transform={`translate(${c.x} ${c.y})`}><circle r="6" fill={i?'#d8ad77':'#82d3ed'} stroke="white"/><path d="M0 -12 L4 -4 L0 -6 L-4 -4 Z" fill="#fff" transform={`rotate(${landscapeFacingDegrees(p.facing)})`}/><text y="17" textAnchor="middle" fill="white" fontSize="8">{labels[i]||('Ship '+(i+1))}</text></g>})}
      </svg><ScenarioMapLegend objects={terrainObjects} cells={scenarioCells}/></div>
    </div>
  </section>;
}
