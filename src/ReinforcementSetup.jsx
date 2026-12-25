import React from 'react';
import {tirrithGatePoint} from '../shared/tirrith-system.mjs';
import {MAP_PRESETS,boardContains} from '../shared/battle-setup.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {FACING_OPTIONS} from '../shared/ship-facing.mjs';
export function reinforcementDraftOptions(draft,ships,preset){
 if(!draft.length)return {};
 const selected=new Set();
 for(const g of draft){
  const units=g.shipIds.map(id=>ships.find(u=>u.id===id)),generator=g.fixedGate?units[0]:units.find(u=>u?.id===g.generatorId);
  if(!generator||(!g.fixedGate&&!getBuiltinShip(generator.public_state.libraryId)?.jumpDelay)||!units.every(u=>u&&u.owner_id===generator.owner_id&&!selected.has(u.id)))throw Error('Choose distinct reinforcement ships and a jump generator.');
  if(g.fixedGate&&preset!=='tirrith_system')throw Error('Fixed gate arrivals require Tirrith');
  if(!Number.isInteger(g.arrivalTurn)||g.arrivalTurn<2||g.arrivalTurn>99||!Number.isInteger(g.q)||!Number.isInteger(g.r)||!boardContains(MAP_PRESETS[preset],g))throw Error('Choose a valid reinforcement hex and arrival turn (2–99).');
  units.forEach(u=>selected.add(u.id));
 }
 if(ships.some(u=>!ships.some(v=>v.owner_id===u.owner_id&&!selected.has(v.id))))throw Error('Leave at least one deployed ship per player.');
 return {jumpReinforcements:draft};
}
export default function ReinforcementSetup({ships,members,draft,onChange,disabled,preset}){
 const gate=tirrithGatePoint(preset);
 const update=(i,patch)=>onChange(draft.map((g,j)=>i===j?{...g,...patch}:g));
 return <section className="panel"><h3>Hyperspace Reinforcements</h3><p>Optional Agreed Scenario. Reserve Units Are Purchased In The Saved Fleet. Specify Their Arrival Turn, Generator, Desired Hex And Facing. Their Saved Speeds Apply. Historical Arrivals Do Not Scatter; Free-Form Arrivals Use The Compendium Table.</p>{draft.map((g,i)=>{const generator=ships.find(u=>u.id===g.generatorId),owner=generator?.owner_id??g.ownerId,available=ships.filter(u=>u.owner_id===owner&&!draft.some((other,j)=>j!==i&&other.shipIds.includes(u.id)));return <fieldset key={i} disabled={disabled}><legend>Reinforcement Group {i+1}</legend>{g.fixedGate?<p>Fixed gate arrival · (127, 45) · No jump engine required</p>:<label>Generating Ship<select value={g.generatorId} onChange={e=>update(i,{generatorId:e.target.value,shipIds:[...new Set([...g.shipIds,e.target.value])]})}><option value="">Choose Generator</option>{available.filter(u=>getBuiltinShip(u.public_state.libraryId)?.jumpDelay>0).map(u=><option key={u.id} value={u.id}>{u.label}</option>)}</select></label>}{available.map(u=><label className="check-row" key={u.id}><input type="checkbox" checked={g.shipIds.includes(u.id)} disabled={!g.fixedGate&&u.id===g.generatorId} onChange={e=>update(i,{shipIds:e.target.checked?[...g.shipIds,u.id]:g.shipIds.filter(id=>id!==u.id)})}/>{u.label}</label>)}<label>Arrival Turn<input type="number" min="2" max="99" value={g.arrivalTurn} onChange={e=>update(i,{arrivalTurn:Number(e.target.value)})}/></label>{!g.fixedGate&&<><label>Desired Q<input type="number" value={g.q} onChange={e=>update(i,{q:Number(e.target.value)})}/></label><label>Desired R<input type="number" value={g.r} onChange={e=>update(i,{r:Number(e.target.value)})}/></label><label>Arrival Facing<select value={g.facing} onChange={e=>update(i,{facing:Number(e.target.value)})}>{FACING_OPTIONS.map(f=><option key={f.value} value={f.value}>{f.label}</option>)}</select></label><label className="check-row"><input type="checkbox" checked={g.historical} onChange={e=>update(i,{historical:e.target.checked})}/>Historical Exact Arrival</label></>}<button className="secondary" onClick={()=>onChange(draft.filter((_,j)=>j!==i))}>Remove Group</button></fieldset>;})}{members.map(m=><button key={m.user_id} className="secondary" disabled={disabled||!ships.some(u=>u.owner_id===m.user_id&&getBuiltinShip(u.public_state.libraryId)?.jumpDelay>0&&!draft.some(g=>g.shipIds.includes(u.id)))} onClick={()=>onChange([...draft,{ownerId:m.user_id,generatorId:'',shipIds:[],arrivalTurn:2,q:5,r:10,facing:0,historical:false}])}>Add {m.display_name} Reinforcement Group</button>)}{gate&&members.map(m=><button key={'gate-'+m.user_id} className="secondary" disabled={disabled||!ships.some(u=>u.owner_id===m.user_id&&!draft.some(g=>g.shipIds.includes(u.id)))} onClick={()=>onChange([...draft,{ownerId:m.user_id,fixedGate:true,shipIds:[],arrivalTurn:2,q:gate.q,r:gate.r,facing:(gate.facing+3)%6,historical:true}])}>Add {m.display_name} Gate Arrival</button>)}</section>;
}
