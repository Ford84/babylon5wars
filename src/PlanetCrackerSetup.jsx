import React from 'react';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';
import {planetaryEdgeHexes,hexKey} from '../shared/terrain-editor.mjs';
import {parseScenarioHexes} from '../shared/planet-cracker-scenario-ui.mjs';
import TerrainHexPicker from './TerrainHexPicker.jsx';
import {SCENARIO_OBJECT_KINDS,newScenarioObject} from '../shared/planet-cracker-scenario-ui.mjs';
import {planetCrackerObjectCategory} from '../shared/planet-cracker-beam.mjs';
const display=s=>s.replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase());
export default function PlanetCrackerSetup({draft,onChange,mapPreset,terrainHazards=[],disabled,required,error}){
 const map=MAP_PRESETS[mapPreset];
 const [selected,setSelected]=React.useState('');
 const parse=o=>{try{return parseScenarioHexes(o.hexText);}catch{return [];}};
 const patch=p=>onChange({...draft,...p});
 const update=(id,p)=>patch({objects:draft.objects.map(o=>o.id===id?{...o,...p}:o)});
 return <fieldset disabled={disabled} className="panel" aria-label="Planet-Cracker Scenario Setup"><legend>Planet-Cracker Scenario</legend>
 <p>Special deployment · 0 fleet points · one firing per battle. {required?'This fleet requires explicit scenario configuration.':'Enable only when a Planet-Killer is present in the saved fleets.'}</p>
 <label className="check-row"><input type="checkbox" checked={draft.enabled} onChange={e=>patch({enabled:e.target.checked})}/>Enable Planet-Cracker Scenario</label>
 {draft.enabled&&<><label>Earliest Beam Firing Turn<input type="number" min="1" step="1" value={draft.readyTurn} onChange={e=>patch({readyTurn:e.target.value})}/></label>
 <p>Planets and moons configured in Terrain And Hazards are linked automatically. Add other scenario objects here.</p>
 <p>Choose a planetary edge or click occupied hexes for smaller objects. Advanced coordinate entry is retained for existing scenarios. The entire physical object is removed if any occupied hex is hit. Stellar bodies and environmental zones survive. Linked hazard zones disappear only with destroyed objects.</p>
 {draft.objects.map(o=><fieldset key={o.id}><legend>{o.label||'Scenario Object'}</legend>
 <label>Object Name<input value={o.label} maxLength={120} onChange={e=>update(o.id,{label:e.target.value})}/></label>
 <label>Object Type<select value={o.kind} onChange={e=>update(o.id,{kind:e.target.value})}>{SCENARIO_OBJECT_KINDS.map(k=><option key={k} value={k}>{display(k)}</option>)}</select></label>
 <p>{planetCrackerObjectCategory(o.kind)==='physical'?'Destructible by beam':'Unaffected by beam'}</p>
 {o.kind==='planet'&&<><label>Planetary Board Edge<select value={o.planetEdge??''} onChange={e=>{const edge=e.target.value;if(edge)update(o.id,{planetEdge:edge,hexText:planetaryEdgeHexes(map,edge,o.curvature??0).map(hexKey).join('; ')});else update(o.id,{planetEdge:''});}}><option value="">Custom / Existing Footprint</option>{['top','bottom','left','right'].map(edge=><option key={edge} value={edge}>{display(edge)}</option>)}</select></label>{o.planetEdge&&<label>Surface Curvature<select value={o.curvature??0} onChange={e=>{const curvature=Number(e.target.value);update(o.id,{curvature,hexText:planetaryEdgeHexes(map,o.planetEdge,curvature).map(hexKey).join('; ')});}}>{['Straight Edge','Slight Curve','Pronounced Curve'].map((label,i)=><option key={i} value={i}>{label}</option>)}</select></label>}</>}
 <button type="button" className="secondary" aria-pressed={selected===o.id} onClick={()=>setSelected(o.id)}>Edit Object Hexes On Map</button><p>{parse(o).length} Occupied Hexes</p>
 <details open><summary>Advanced Hex Coordinates</summary><label>Occupied Hexes<textarea rows={2} value={o.hexText} onChange={e=>update(o.id,{hexText:e.target.value,planetEdge:''})}/></label></details>
 {terrainHazards.filter(h=>!['planet','moon'].includes(h.type)&&!h.bodyId).map(h=><label className="check-row" key={h.id}><input type="checkbox" checked={o.hazardIds.includes(h.id)} disabled={draft.objects.some(x=>x.id!==o.id&&x.hazardIds.includes(h.id))} onChange={e=>update(o.id,{hazardIds:e.target.checked?[...o.hazardIds,h.id]:o.hazardIds.filter(id=>id!==h.id)})}/>Link Hazard · {h.id} ({display(h.type)})</label>)}
 <button type="button" className="secondary" onClick={()=>patch({objects:draft.objects.filter(x=>x.id!==o.id)})}>Remove Object</button></fieldset>)}
 {draft.objects.length>0&&<TerrainHexPicker map={map} zones={draft.objects.map(o=>({...o,type:'planet',hexes:parse(o)}))} selectedId={selected} disabled={disabled||!draft.objects.some(o=>o.id===selected)} onPick={p=>{const o=draft.objects.find(x=>x.id===selected);if(!o)return;const cells=parse(o),next=cells.some(x=>hexKey(x)===hexKey(p))?cells.filter(x=>hexKey(x)!==hexKey(p)):[...cells,p];update(o.id,{planetEdge:'',hexText:next.map(hexKey).join('; ')});}} label="Scenario object hex map"/>}
 <button type="button" className="secondary" disabled={draft.objects.length>=128} onClick={()=>patch({objects:[...draft.objects,newScenarioObject(draft,mapPreset)]})}>Add Scenario Object</button></>}
 {error&&<p className="error" role="alert">{error}</p>}
 </fieldset>;
}
