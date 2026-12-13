import React from 'react';
import {NPC_RELATIONSHIPS,NPC_OBJECTIVE_TYPES,npcRelationship} from '../shared/battle-ai-scenario.mjs';

export const newNpcScenario=()=>({agreed:false,relationships:[],objectives:[],victoryMode:'elimination'});
const unitLabel=(ship,members)=>ship.label+' · '+(members.find(m=>m.user_id===ship.owner_id)?.display_name??'Unknown Fleet');
export default function NpcScenarioSetup({draft,onChange,members,ships,disabled,error}){
 const pairs=members.flatMap((a,i)=>members.slice(i+1).map(b=>[a,b]));
 const bots=members.filter(m=>m.role==='passive');
 const update=(index,patch)=>onChange({...draft,objectives:draft.objectives.map((o,i)=>i===index?{...o,...patch}:o)});
 const editRelation=(a,b,relation)=>{
  const relations=draft.relationships.filter(r=>!(r.a===a&&r.b===b||r.a===b&&r.b===a));
  onChange({...draft,relationships:[...relations,{a,b,relation}]});
 };
 const add=()=>{
  const owner=bots[0],ship=ships.find(s=>s.owner_id===owner?.user_id);
  if(!owner||!ship||draft.objectives.length>=12)return;
  let n=1;while(draft.objectives.some(o=>o.id==='mission-'+n))n++;
  onChange({...draft,objectives:[...draft.objectives,{id:'mission-'+n,ownerId:owner.user_id,type:'protect',shipId:ship.id,untilTurn:5}]});
 };
 const changeType=(i,o,type)=>{
  const base={id:o.id,ownerId:o.ownerId,type,shipId:o.shipId};
  const next=type==='protect'?{...base,untilTurn:5}:type==='escort'?{...base,escortId:'',destination:{q:0,r:0}}:{...base,destination:{q:0,r:0}};
  onChange({...draft,objectives:draft.objectives.map((x,j)=>j===i?next:x)});
 };
 return <details className="panel"><summary>NPC Diplomacy And Mission Objectives</summary>
 <p>Confirm the players have agreed the scenario before starting. Choose reciprocal relationships between fleets. Allied and neutral vessels may not be deliberately targeted. Each participant retains its own orders and fleet. Incidental damage is still possible.</p>
 <fieldset disabled={disabled}>
 <label className="check-row"><input type="checkbox" checked={draft.agreed} onChange={e=>onChange({...draft,agreed:e.target.checked})}/>Enable Agreed NPC Scenario</label>
 {draft.agreed&&<>
 {pairs.map(([a,b])=><label key={JSON.stringify([a.user_id,b.user_id])}>{a.display_name} — {b.display_name}<select aria-label={'Relationship: '+a.display_name+' / '+b.display_name} value={npcRelationship(draft,a.user_id,b.user_id)} onChange={e=>editRelation(a.user_id,b.user_id,e.target.value)}>{NPC_RELATIONSHIPS.map(r=><option key={r} value={r}>{r[0].toUpperCase()+r.slice(1)}</option>)}</select></label>)}
 <p>Basic Combat AI follows mission waypoints; Passive AI only completes mandatory actions. Choose missions from saved ships. Escort requires a distinct NPC-owned escort.</p>
 {draft.objectives.map((o,i)=>{const targets=ships.filter(s=>s.owner_id===o.ownerId||o.type!=='escape'&&npcRelationship(draft,o.ownerId,s.owner_id)==='allied');return <fieldset key={o.id}><legend>Mission {i+1}</legend>
 <label>NPC Fleet<select value={o.ownerId} onChange={e=>update(i,{ownerId:e.target.value,shipId:'',...(o.type==='escort'?{escortId:''}:{})})}>{bots.map(m=><option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}</select></label>
 <label>Mission Type<select value={o.type} onChange={e=>changeType(i,o,e.target.value)}>{NPC_OBJECTIVE_TYPES.map(t=><option key={t} value={t}>{t[0].toUpperCase()+t.slice(1)}</option>)}</select></label>
 <label>Mission Ship<select value={o.shipId} onChange={e=>update(i,{shipId:e.target.value})}><option value="">Choose Saved Ship</option>{targets.map(s=><option key={s.id} value={s.id}>{unitLabel(s,members)}</option>)}</select></label>
 {o.type==='protect'?<label>Protect Through Turn<input type="number" min="1" max="99" value={o.untilTurn} onChange={e=>update(i,{untilTurn:Number(e.target.value)})}/></label>:<>
 {o.type==='escort'&&<label>Escort Ship<select value={o.escortId} onChange={e=>update(i,{escortId:e.target.value})}><option value="">Choose Escort</option>{ships.filter(s=>s.owner_id===o.ownerId&&s.id!==o.shipId).map(s=><option key={s.id} value={s.id}>{unitLabel(s,members)}</option>)}</select></label>}
 <label>Destination Q<input type="number" value={o.destination.q} onChange={e=>update(i,{destination:{...o.destination,q:Number(e.target.value)}})}/></label><label>Destination R<input type="number" value={o.destination.r} onChange={e=>update(i,{destination:{...o.destination,r:Number(e.target.value)}})}/></label></>}
 <button type="button" className="secondary" onClick={()=>onChange({...draft,objectives:draft.objectives.filter((_,j)=>j!==i)})}>Remove Mission {i+1}</button></fieldset>;})}
 <button type="button" disabled={!ships.length||draft.objectives.length>=12} onClick={add}>Add NPC Mission</button>
 <label>Battle Completion<select aria-label="Battle Completion" value={draft.victoryMode} onChange={e=>{const {turnLimit,...rest}=draft;onChange({...rest,victoryMode:e.target.value,...(e.target.value==='objectives'?{turnLimit:turnLimit??10}:{})});}}><option value="elimination">Hostilities End</option><option value="objectives">All Missions Resolve Or Deadline</option></select></label>
 {draft.victoryMode==='objectives'&&<><label>Mission Deadline Turn<input type="number" min="1" max="99" value={draft.turnLimit} onChange={e=>onChange({...draft,turnLimit:Number(e.target.value)})}/></label><p>Mission scoring: factions with assigned missions succeed only if every assigned mission succeeds. Other factions have no mission score.</p></>}
 </>}
 </fieldset>{error&&<p className="error" role="alert">{error}</p>}</details>;
}
