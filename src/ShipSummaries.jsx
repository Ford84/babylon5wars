import {npcRelationship} from '../shared/battle-ai-scenario.mjs';
import {isCombatFlyer,shuttleBoxes} from '../shared/flyer-shuttle.mjs';
import React,{useState,useEffect} from 'react';
import {facingLabel} from '../shared/ship-facing.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
function ShipGroup({name,ships,actingId,render}){
 const [open,setOpen]=useState(ships.some(s=>s.id===actingId));
 useEffect(()=>{if(ships.some(s=>s.id===actingId))setOpen(true);},[actingId]);
 if(ships.length===1)return <div className="ship-status-grid">{render(ships[0])}</div>;
 return <details className="panel fleet-summary-group" open={open} onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary>{name} · {ships.length} Ships</summary><div className="ship-status-grid">{ships.map(render)}</div>
 </details>;
}
export default function ShipSummaries({ships,shuttles,fighterFlights,detail,user,setSelected,setSCS,onOpenApparent,actingId}){
 const ownerId=unit=>unit.owner_id??ships.find(s=>s.id===unit.carrierId)?.owner_id;
 const ownerLabel=unit=>detail?.members?.find(m=>m.user_id===ownerId(unit))?.display_name||(ownerId(unit)===user?.id?'Your Fleet':ownerId(unit)?'Opposing Fleet':'Unknown Owner');
 const relation=unit=>ownerId(unit)==null?'unknown':npcRelationship(detail.scenario?.npcScenario,user?.id,ownerId(unit));
 const palettes={own:['#60a5fa','#142b46','#93c5fd','Your Fleet'],hostile:['#f87171','#3b2029','#fca5a5','Opposing Fleet'],allied:['#4ade80','#163529','#86efac','Allied Fleet'],neutral:['#9ca3af','#252b35','#cbd5e1','Neutral Fleet'],unknown:['#9ca3af','#252b35','#cbd5e1','Unknown Owner']};
 const palette=unit=>palettes[relation(unit)]??palettes.unknown;
 const ownerStyle=unit=>{const [colour,background]=palette(unit);return {borderColor:colour,borderLeft:'4px solid '+colour,background,color:'#f1f5f9'};};
 const ownerCaption=unit=><span style={{color:palette(unit)[2],fontWeight:700}}>{palette(unit)[3]} · {ownerLabel(unit)}</span>;

 const shipCard=s=><button className="secondary" style={ownerStyle(s)} key={s.id} onClick={()=>{setSelected(s.id);setSCS(true);}}><strong>{s.label} · {s.public_state.combatPoints||LIB.combatPoints} Points</strong>{ownerCaption(s)}<span>{s.public_state.condition.shipDestroyed?'Destroyed':s.withdrawn?'Withdrawn':'Speed '+s.speed+' · '+(s.public_state.condition.commandDisabled?'Command Disabled':'Hex '+s.q+', '+s.r)}</span><span>Facing: {facingLabel(s.facing)}</span><span>Travel Direction: {s.public_state.travelFacing===null?'Stationary':facingLabel(s.public_state.travelFacing)}</span><span>Open Live SCS</span></button>;
 const destroyed=ships.filter(s=>s.public_state?.condition?.shipDestroyed);
 const groups=new Map();
 for(const ship of ships.filter(s=>!s.public_state?.condition?.shipDestroyed)){
  const key=[ownerId(ship),ship.public_state?.libraryId??ship.id,!!detail.unitPhaseLocks?.[ship.id]].join(':');
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(ship);
 }
 return <><div className="fleet-summary-groups">{[...groups].map(([key,group])=><ShipGroup key={key} name={ownerLabel(group[0])+' · '+(group[0].public_state?.libraryId?group[0].label.replace(/ \d+$/,''):group[0].label)+(detail.unitPhaseLocks?.[group[0].id]?' · Orders Complete':'')} ships={group} actingId={actingId} render={shipCard}/>)}</div>{destroyed.length>0&&<details className="panel"><summary>Destroyed Ships ({destroyed.length})</summary><div className="ship-status-grid">{destroyed.map(shipCard)}</div></details>}{ships.filter(s=>s.owner_id===user?.id&&s.private_state?.apparentShip).map(s=><button className="secondary" key={'apparent:'+s.id} onClick={()=>onOpenApparent?.(s.id)}>Open Private Apparent SCS · {s.label}</button>)}<div className="ship-status-grid">{shuttles.filter(x=>x.status!=='aboard').map(x=><button key={x.id} className="secondary" style={ownerStyle(x)} onClick={()=>{setSelected(x.id);setSCS(true);}}><strong>{x.label}</strong>{ownerCaption(x)}<span>{x.status} · Damage {x.public_state.damage.shuttleDamage}/{shuttleBoxes(x)} · Armour {x.stats?.armour??0}</span><span>Speed {x.speed} · Hex ({x.q}, {x.r})</span><span>Facing: {facingLabel(x.facing)} · Travel: {x.public_state.travelFacing===null?'Stationary':facingLabel(x.public_state.travelFacing)}</span></button>)}</div><div className="ship-status-grid">{fighterFlights.map(x=><button key={x.id} className="secondary" style={ownerStyle(x)} onClick={()=>{setSelected(x.id);setSCS(true);}}><strong>{x.label}</strong>{ownerCaption(x)}<span>{x.fighters.filter(f=>!f.destroyed&&!f.droppedOut).length}/6 Active Fighters</span>{x.fighters.some(f=>f.missileObservation)&&<span>Observed Hardpoints: {x.fighters.map(f=>f.missileObservation?.total??0).reduce((a,b)=>a+b,0)} Missiles{x.fighters.some(f=>f.missileObservation?.dummy!==undefined)?' · '+x.fighters.map(f=>f.missileObservation?.real??0).reduce((a,b)=>a+b,0)+' Live / '+x.fighters.map(f=>f.missileObservation?.dummy??0).reduce((a,b)=>a+b,0)+' Dummy':''}</span>}<span>Speed {x.speed} · Hex ({x.q}, {x.r})</span><span>Facing: {facingLabel(x.facing)}</span></button>)}</div>{detail.jumpPoints?.map(p=><p key={p.id}>{p.label} · {p.status==='forming'?'Forming · Usable From Turn '+p.activeTurn:p.forcedClose?'Open · Closes At Turn’s End':'Open'} · Hex ({p.q}, {p.r}) · Entry From {facingLabel(p.facing)}</p>)}</>;
}
