import React from 'react';
import {SCENARIO_OBJECT_KINDS,newScenarioObject} from '../shared/planet-cracker-scenario-ui.mjs';
import {planetCrackerObjectCategory} from '../shared/planet-cracker-beam.mjs';
const display=s=>s.replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase());
export default function PlanetCrackerSetup({draft,onChange,mapPreset,terrainHazards=[],disabled,required,error}){
 const patch=p=>onChange({...draft,...p});
 const update=(id,p)=>patch({objects:draft.objects.map(o=>o.id===id?{...o,...p}:o)});
 return <fieldset disabled={disabled} className="panel" aria-label="Planet-Cracker Scenario Setup"><legend>Planet-Cracker Scenario</legend>
 <p>Special deployment · 0 fleet points · one firing per battle. {required?'This fleet requires explicit scenario configuration.':'Enable only when a Planet-Killer is present in the saved fleets.'}</p>
 <label className="check-row"><input type="checkbox" checked={draft.enabled} onChange={e=>patch({enabled:e.target.checked})}/>Enable Planet-Cracker Scenario</label>
 {draft.enabled&&<><label>Earliest Beam Firing Turn<input type="number" min="1" step="1" value={draft.readyTurn} onChange={e=>patch({readyTurn:e.target.value})}/></label>
 <p>Enter occupied axial map hexes as q,r pairs separated by semicolons or new lines. The entire physical object is removed if any occupied hex is hit. Stellar bodies and environmental zones survive. Linked hazard zones disappear only with destroyed objects.</p>
 {draft.objects.map(o=><fieldset key={o.id}><legend>{o.label||'Scenario Object'}</legend>
 <label>Object Name<input value={o.label} maxLength={120} onChange={e=>update(o.id,{label:e.target.value})}/></label>
 <label>Object Type<select value={o.kind} onChange={e=>update(o.id,{kind:e.target.value})}>{SCENARIO_OBJECT_KINDS.map(k=><option key={k} value={k}>{display(k)}</option>)}</select></label>
 <p>{planetCrackerObjectCategory(o.kind)==='physical'?'Destructible by beam':'Unaffected by beam'}</p>
 <label>Occupied Hexes<textarea rows={2} value={o.hexText} onChange={e=>update(o.id,{hexText:e.target.value})}/></label>
 {terrainHazards.map(h=><label className="check-row" key={h.id}><input type="checkbox" checked={o.hazardIds.includes(h.id)} disabled={draft.objects.some(x=>x.id!==o.id&&x.hazardIds.includes(h.id))} onChange={e=>update(o.id,{hazardIds:e.target.checked?[...o.hazardIds,h.id]:o.hazardIds.filter(id=>id!==h.id)})}/>Link Hazard · {h.id} ({display(h.type)})</label>)}
 <button type="button" className="secondary" onClick={()=>patch({objects:draft.objects.filter(x=>x.id!==o.id)})}>Remove Object</button></fieldset>)}
 <button type="button" className="secondary" disabled={draft.objects.length>=128} onClick={()=>patch({objects:[...draft.objects,newScenarioObject(draft,mapPreset)]})}>Add Scenario Object</button></>}
 {error&&<p className="error" role="alert">{error}</p>}
 </fieldset>;
}
