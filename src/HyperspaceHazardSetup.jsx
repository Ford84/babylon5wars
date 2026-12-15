import React,{useState} from 'react';
import {HYPERSPACE_HAZARD_TYPES,validateScenarioHazards} from '../shared/hyperspace-scenario-setup.mjs';
import {MAP_PRESETS,boardHexAt} from '../shared/battle-setup.mjs';

const labels={'hyperspace-whirlpool':'Hyperspace Whirlpool','hyperspace-waveform':'Hyperspace Waveform','hyperspace-rapids':'Hyperspace Rapids'};
export default function HyperspaceHazardSetup({game,busy,onSave,replacingOrdinary=false}){
 const eligible=game.mode==='multiplayer'&&game.private_fleets!==1;
 const saved=(game.terrain_hazards??[]).filter(h=>HYPERSPACE_HAZARD_TYPES.includes(h.type));
 const [source,setSource]=useState(()=>JSON.stringify(saved,null,2));
 const [choice,setChoice]=useState(()=>saved[0]?.type??HYPERSPACE_HAZARD_TYPES[0]);
 const [error,setError]=useState('');
 const map=MAP_PRESETS[game.map_preset]??MAP_PRESETS.standard;
 const addExample=()=>{try{
  const previous=JSON.parse(source);
  if(!Array.isArray(previous))throw Error('Hazards must be an array');
  if(previous.length&&previous.some(h=>h.type!==choice))throw Error('Remove the existing hazard category before adding a different one');
  if(choice==='hyperspace-whirlpool'&&previous.length)throw Error('Only one whirlpool is supported');
  let n=1;while(previous.some(h=>h.id==='hyperspace-hazard-'+n))n++;
  const id='hyperspace-hazard-'+n,type=choice,q=Math.floor(map.columns/2),row=Math.floor(map.rows/2),centre=boardHexAt(map,q,row);
  const field=type==='hyperspace-whirlpool'?{id,type,centre,clockwise:true}:type==='hyperspace-waveform'?{id,type,hexes:[centre,boardHexAt(map,q,row+1)],speed:0,direction:1}:{id,type,hexes:[centre],severity:3,flowDirection:1};
  setSource(JSON.stringify([...previous,field],null,2));setError('');
 }catch(e){setError(e.message);}};
 const save=()=>{try{
  const terrainHazards=validateScenarioHazards(eligible?JSON.parse(source):saved,{mapPreset:game.map_preset,environment:'hyperspace',terrainType:'hyperspace',mode:game.mode,privateFleets:game.private_fleets===1}).hazards;
  setError('');onSave({battlefieldType:'hyperspace',terrainHazards});
 }catch(e){setError(e.message||'Invalid hazard configuration');}};
 return <div aria-label="Hyperspace terrain">
 <h3>Hyperspace Terrain</h3>
 {replacingOrdinary&&<p className="hint">Saving this hyperspace scenario replaces the existing normal-space terrain. No planets, asteroids or other normal-space terrain will be carried across.</p>}
 {eligible?<><p>Only these three hyperspace hazard types are available. The current rules support one hazard category per public-fleet human multiplayer battle. Rapids resistance defaults to two levels; agreed declarations can be entered as resistanceByOwner.</p>
 <label>New Terrain Feature<select aria-label="New Terrain Feature" value={choice} onChange={e=>setChoice(e.target.value)}>{HYPERSPACE_HAZARD_TYPES.map(type=><option key={type} value={type}>{labels[type]}</option>)}</select></label>
 <button type="button" disabled={busy} onClick={addExample}>Add Terrain Feature</button> <button type="button" className="secondary" disabled={busy} onClick={()=>{setSource('[]');setError('');}}>Remove All Hyperspace Terrain</button>
 <label>Hazard Zones (JSON)<textarea aria-label="Terrain hazard zones JSON" rows="12" spellCheck="false" value={source} onChange={e=>setSource(e.target.value)}/></label>
 <p className="hint">Adjust the generated zone's axial hex coordinates and type-specific settings above. Waveform rows must be straight and contiguous; rapids fields may not overlap.</p>
 </>:<p className="hint">Hyperspace hazards are currently available only in public-fleet human multiplayer. Other battle modes can use hyperspace currents without additional terrain.</p>}
 {error&&<p role="alert" className="error">{error}</p>}<button type="button" disabled={busy} onClick={save}>Save Terrain Scenario</button>
 </div>;
}
