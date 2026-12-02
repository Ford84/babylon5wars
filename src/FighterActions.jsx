import {fighterFlightData as pivotFlightData} from '../shared/centauri-combat-data.mjs';
import {fighterTargeting} from '../shared/fighter-targeting.mjs';
import React,{useState} from 'react';
export function CarrierEscape({options:o,userId,send,busy}){const [selected,setSelected]=useState([]);return <section className="panel battle-actions"><h2>Carrier Escape</h2><p>D20: {o.roll} · {o.count} Of {o.craft.length} Craft May Escape</p>{o.actorId!==userId?<p>Waiting For The Carrier Owner To Select Survivors.</p>:<><p>Select exactly {o.count} surviving craft.</p>{o.craft.map(x=><label className="check-row" key={x.id}><input type="checkbox" checked={selected.includes(x.id)} disabled={busy||(!selected.includes(x.id)&&selected.length>=o.count)} onChange={e=>setSelected(old=>e.target.checked?[...old,x.id]:old.filter(id=>id!==x.id))}/>{x.label||x.id}</label>)}<button disabled={busy||selected.length!==o.count} onClick={()=>send({type:'carrier-escape',selected})}>Confirm Survivors ({selected.length}/{o.count})</button></>}</section>;}

export function FighterOrders({detail,userId,send,busy}){
 const [targets,setTargets]=useState({});
 const flights=(detail.fighterFlights||[]).filter(f=>f.status==='deployed'&&f.escapedTurn!==detail.game.turn&&f.fighters.some(x=>!x.destroyed&&!x.droppedOut));
 const own=flights.filter(f=>f.owner_id===userId),enemy=flights.filter(f=>f.owner_id!==userId);
 return <section className="panel battle-actions"><h2>Fighter Weapon Orders</h2>{!detail.needsAction?<p>Waiting For Opponent</p>:<>{own.map(f=><label key={f.id}>{f.label}<select value={targets[f.id]||''} onChange={e=>setTargets(old=>({...old,[f.id]:e.target.value}))}><option value="">Hold Fire</option>{enemy.map(t=>{const g=fighterTargeting(f,t);return g.allowed?<option key={t.id} value={t.id}>{t.label} · {g.range} Hexes · {g.ready?'Hit On '+g.chanceToHit:'Defender Chooses Aspect'}</option>:null;})}</select></label>)}<button disabled={busy} onClick={()=>send({type:'fighter-orders',orders:own.filter(f=>targets[f.id]).map(f=>({attackerId:f.id,targetId:targets[f.id]}))})}>Lock Fighter Orders</button></>}</section>;
}

export function FighterDamage({detail,userId,send,busy}){
 const p=detail.fighterDamage,f=(detail.fighterFlights||[]).find(x=>x.id===p?.targetId);
 return <section className="panel battle-actions"><h2>Fighter Damage</h2>{!p||p.actorId!==userId?<p>Waiting For Defender</p>:<><p>{f?.label||p.targetId} · Linked Weapon Damage: {p.volleys.join(' + ')}</p>{p.slots.map(slot=><button key={slot} disabled={busy} onClick={()=>send({type:'fighter-damage',slot})}>Fighter {slot} · {f?.fighters.find(x=>x.slot===slot)?.damage||0} Damage</button>)}</>}</section>;
}

export function CombatPivots({detail,userId,send,busy}){
 const flights=(detail.fighterFlights||[]).filter(f=>f.owner_id===userId&&f.status==='deployed'&&f.escapedTurn!==detail.game.turn&&f.fighters.some(x=>!x.destroyed&&!x.droppedOut));
 return <section className="panel battle-actions"><h2>Combat Pivots</h2>{!detail.needsAction?<p>Waiting For Opponent</p>:<>{flights.map(f=>{const left=pivotFlightData(f.flightType).freeThrust-(f.movement?.spent||0);return <div key={f.id}><h3>{f.label}</h3><p>Remaining Thrust: {left} · Facing: {f.facing}</p>{f.combatPivoted?<p>Combat Pivot Complete (−1 To Hit)</p>:[-3,-2,-1,1,2,3].filter(n=>2*Math.abs(n)<=left).map(n=><button key={n} disabled={busy} onClick={()=>send({type:'fighter-combat-pivot',unitId:f.id,steps:n})}>{n<0?'Left':'Right'} {Math.abs(n)*60}° ({2*Math.abs(n)} Thrust)</button>)}</div>;})}<button disabled={busy} onClick={()=>send({type:'combat-pivot-done'})}>Finish Combat Pivots</button></>}</section>;
}

export function FighterAspect({detail,userId,send,busy}){const p=detail.fighterAspect;return <section className="panel battle-actions"><h2>Fighter Defence Aspect</h2>{p?.actorId===userId?<><p>Choose Incoming Direction</p>{p.choices.map(direction=><button key={direction} disabled={busy} onClick={()=>send({type:'fighter-aspect',direction})}>{direction}</button>)}</>:<p>Waiting For Defender</p>}</section>;}
