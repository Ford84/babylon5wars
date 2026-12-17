import React,{useState} from 'react';
import {HYPERSPACE_HAZARD_TYPES,validateScenarioHazards} from '../shared/hyperspace-scenario-setup.mjs';
import {MAP_PRESETS,boardHexAt,boardContains} from '../shared/battle-setup.mjs';
import {FACING_OPTIONS} from '../shared/ship-facing.mjs';
import {paintTerrainHexes,hexKey,terrainFeatureRules} from '../shared/terrain-editor.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';
import TerrainHexPicker from './TerrainHexPicker.jsx';

const labels={'hyperspace-whirlpool':'Hyperspace Whirlpool','hyperspace-waveform':'Hyperspace Waveform','hyperspace-rapids':'Hyperspace Rapids'};
const colours={'hyperspace-whirlpool':'#b187ff','hyperspace-waveform':'#ffb14b','hyperspace-rapids':'#5cdbff'};
const line=(map,start,direction,length)=>{const cells=[start];for(let i=1;i<length;i++){const p=advanceHex(cells.at(-1),direction);if(!boardContains(map,p))break;cells.push(p);}return cells;};
const rowDirection=cells=>cells.length>1?Array.from({length:6},(_,d)=>d).find(d=>hexKey(advanceHex(cells[0],d))===hexKey(cells[1]))??1:1;
export default function HyperspaceHazardSetup({game,members=[],busy,onSave,replacingOrdinary=false}){
 const eligible=game.mode==='multiplayer'&&game.private_fleets!==1;
 const saved=(game.terrain_hazards??[]).filter(h=>HYPERSPACE_HAZARD_TYPES.includes(h.type));
 const [zones,setZones]=useState(()=>structuredClone(saved)),[choice,setChoice]=useState(()=>saved[0]?.type??HYPERSPACE_HAZARD_TYPES[0]),[selected,setSelected]=useState(()=>saved[0]?.id??''),[rowHeading,setRowHeading]=useState(1),[brush,setBrush]=useState(0),[erase,setErase]=useState(false),[error,setError]=useState('');
 const map=MAP_PRESETS[game.map_preset]??MAP_PRESETS.standard;
 const firstRapids=zones.find(h=>h.type==='hyperspace-rapids');
 const zone=zones.find(h=>h.id===selected),heading=zone?.hexes?.length>1?rowDirection(zone.hexes):rowHeading;
 const update=fn=>{setZones(old=>old.map(h=>h.id===selected?fn(h):h));setError('');};
 const patch=p=>update(h=>({...h,...p}));
 const add=()=>{
  if(choice==='hyperspace-whirlpool'&&zones.some(h=>h.type===choice)){setError('Only one whirlpool is supported.');return;}
  let n=1;while(zones.some(h=>h.id==='hyperspace-hazard-'+n))n++;
  const id='hyperspace-hazard-'+n,type=choice,q=Math.floor(map.columns/2),row=Math.floor(map.rows/2),centre=boardHexAt(map,q,row);
  const field=type==='hyperspace-whirlpool'?{id,type,centre,clockwise:true}:type==='hyperspace-waveform'?{id,type,hexes:[centre],speed:0,direction:1}:{id,type,hexes:[],severity:3,flowDirection:1};
  setZones(old=>[...old,field]);setSelected(id);setRowHeading(1);setErase(false);setError('');
 };
 const remove=()=>{setZones(old=>{const rest=old.filter(h=>h.id!==selected);const index=rest.findIndex(h=>h.type==='hyperspace-rapids');if(zone?.type==='hyperspace-rapids'&&zone.resistanceByOwner&&index>=0)rest[index]={...rest[index],resistanceByOwner:zone.resistanceByOwner};return rest;});setSelected('');setError('');};
 const pick=p=>{
  if(!zone)return;
  if(zone.type==='hyperspace-whirlpool')patch({centre:p});
  else if(zone.type==='hyperspace-waveform'){const cells=line(map,p,heading,zone.hexes.length);if(cells.length!==zone.hexes.length){setError('Waveform row would extend outside the map. Choose another starting hex.');return;}patch({hexes:cells});}
  else update(h=>({...h,hexes:paintTerrainHexes(map,h.hexes,p,brush,erase)}));
 };
 const setRow=(direction,length)=>{const cells=line(map,zone.hexes[0],direction,length);if(cells.length!==length){setError('Waveform row would extend outside the map. Move its starting hex or shorten it.');return;}setRowHeading(direction);patch({hexes:cells});};
 const save=()=>{try{
  const terrainHazards=validateScenarioHazards(zones,{mapPreset:game.map_preset,environment:'hyperspace',terrainType:'hyperspace',mode:game.mode,privateFleets:game.private_fleets===1}).hazards;
  setError('');onSave({battlefieldType:'hyperspace',terrainHazards});
 }catch(e){setError(e.message||'Invalid hazard configuration');}};
 return <div aria-label="Hyperspace terrain">
 <h3>Hyperspace Terrain</h3>
 {replacingOrdinary&&<p className="hint">Saving this hyperspace scenario replaces the existing normal-space terrain. No planets, asteroids or other normal-space terrain will be carried across.</p>}
 {eligible?<><p>Choose a hyperspace terrain feature and place it on the map. Combine waveforms, rapids and one whirlpool in the same public-fleet multiplayer battle.</p>
 <label>New Terrain Feature<select aria-label="New Terrain Feature" value={choice} onChange={e=>setChoice(e.target.value)}>{HYPERSPACE_HAZARD_TYPES.map(type=><option key={type} value={type}>{labels[type]}</option>)}</select></label>
 <button type="button" disabled={busy||zones.length>=128||zones.filter(h=>h.type===choice).length>=(choice==='hyperspace-whirlpool'?1:32)} onClick={add}>Add Terrain Feature</button>
 {zones.length>0&&<><label>Selected Terrain Zone<select value={selected} onChange={e=>{setSelected(e.target.value);setRowHeading(1);setErase(false);setError('');}}><option value="">Choose Zone</option>{zones.map(h=><option key={h.id} value={h.id}>{labels[h.type]} · {h.id}</option>)}</select></label><button type="button" className="secondary" disabled={busy||!zone} onClick={remove}>Remove Terrain Feature</button></>}
 {zone&&<fieldset><legend>{labels[zone.type]}</legend>
 <div className="terrain-feature-rules" role="region" aria-label={labels[zone.type]+' Rules'}><strong>{labels[zone.type]} Rules</strong><ul>{terrainFeatureRules(zone,'hyperspace').map(rule=><li key={rule}>{rule}</li>)}</ul></div>
 {zone.type==='hyperspace-whirlpool'?<><p>Click a hex to set the singularity centre. Current centre: {hexKey(zone.centre)}.</p><label>Rotation<select value={zone.clockwise?'clockwise':'anticlockwise'} onChange={e=>patch({clockwise:e.target.value==='clockwise'})}><option value="clockwise">Clockwise</option><option value="anticlockwise">Anticlockwise</option></select></label></>:zone.type==='hyperspace-waveform'?<><p>Click a hex to position the start of the straight waveform row.</p><label>Row Direction<select value={heading} onChange={e=>setRow(Number(e.target.value),zone.hexes.length)}>{FACING_OPTIONS.map(f=><option key={f.value} value={f.value}>{f.label}</option>)}</select></label><label>Row Length<input type="number" min="1" max={Math.max(map.columns,map.rows)} value={zone.hexes.length} onChange={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=1&&n<=Math.max(map.columns,map.rows))setRow(heading,n);}}/></label><label>Waveform Speed<input type="number" min="0" max="20" value={zone.speed} onChange={e=>patch({speed:Number(e.target.value)})}/></label><label>Movement Direction<select value={zone.direction} onChange={e=>patch({direction:Number(e.target.value)})}>{FACING_OPTIONS.map(f=><option key={f.value} value={f.value}>{f.label}</option>)}</select></label></>:<>
 <p>Paint the rapids field on the map. {zone.hexes.length} hexes selected.</p><label>Severity<input type="number" min="1" max="10" value={zone.severity} onChange={e=>patch({severity:Number(e.target.value)})}/></label><label>Flow Direction<select value={zone.flowDirection} onChange={e=>patch({flowDirection:Number(e.target.value)})}>{FACING_OPTIONS.map(f=><option key={f.value} value={f.value}>{f.label}</option>)}</select></label><label>Placement Tool<select value={erase?'erase':'paint'} onChange={e=>setErase(e.target.value==='erase')}><option value="paint">Add Hexes</option><option value="erase">Remove Hexes</option></select></label><label>Brush Radius<select value={brush} onChange={e=>setBrush(Number(e.target.value))}>{[0,1,2,3,4].map(n=><option key={n} value={n}>{n===0?'Single Hex':n+' Rings'}</option>)}</select></label><button type="button" className="secondary" onClick={()=>patch({hexes:[]})}>Clear Zone Hexes</button></>}
 </fieldset>}
 <TerrainHexPicker map={map} zones={zones.map(h=>({...h,hexes:h.centre?[h.centre]:h.hexes,colour:colours[h.type]}))} selectedId={selected} source={zone?.centre} onPick={pick} disabled={busy||!zone} label="Hyperspace terrain hex map"/>
 {firstRapids&&<fieldset><legend>Agreed Rapids Resistance</legend><p className="hint">Defaults to two levels. Record each player's agreed declaration before saving.</p>{members.map(m=><label key={m.user_id}>{m.display_name??m.user_id}<select aria-label={m.display_name??m.user_id} value={firstRapids.resistanceByOwner?.[m.user_id]??2} onChange={e=>{const value=Number(e.target.value);setZones(old=>old.map(h=>h.id===firstRapids.id?{...h,resistanceByOwner:{...h.resistanceByOwner,[m.user_id]:value}}:h));}}>{[0,1,2].map(n=><option key={n} value={n}>{n}</option>)}</select></label>)}</fieldset>}
 </>:<p className="hint">Hyperspace hazards are currently available only in public-fleet multiplayer. Other battle modes can use hyperspace currents without additional terrain.</p>}
 {error&&<p role="alert" className="error">{error}</p>}<button type="button" disabled={busy} onClick={save}>Save Terrain Scenario</button>
 </div>;
}
