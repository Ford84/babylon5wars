import {armedShuttleProfile} from '../shared/combat-flyers.mjs';
import {isCombatFlyer} from '../shared/flyer-shuttle.mjs';
import {combatFlyerTargeting} from '../shared/flyer-fire.mjs';
import AnimatedDice from './AnimatedDice.jsx';
import {fighterFlightData as pivotFlightData} from '../shared/centauri-combat-data.mjs';
import {fighterTargeting} from '../shared/fighter-targeting.mjs';
import {fighterWeaponReadiness} from '../shared/fighter-weapons.mjs';
import {fighterShipPreview} from '../shared/fighter-ship-combat.mjs';
import {fighterDefensiveReserve} from '../shared/fighter-defensive-fire.mjs';
import React,{useState} from 'react';
export function CarrierEscape({options:o,userId,send,busy}){const [selected,setSelected]=useState([]);return <section className="panel battle-actions"><h2>Carrier Escape</h2><p>D20: {o.roll} · {o.count} Of {o.craft.length} Craft May Escape</p>{o.actorId!==userId?<p>Waiting For The Carrier Owner To Select Survivors.</p>:<><p>Select exactly {o.count} surviving craft.</p>{o.craft.map(x=><label className="check-row" key={x.id}><input type="checkbox" checked={selected.includes(x.id)} disabled={busy||(!selected.includes(x.id)&&selected.length>=o.count)} onChange={e=>setSelected(old=>e.target.checked?[...old,x.id]:old.filter(id=>id!==x.id))}/>{x.label||x.id}</label>)}<button disabled={busy||selected.length!==o.count} onClick={()=>send({type:'carrier-escape',selected})}>Confirm Survivors ({selected.length}/{o.count})</button></>}</section>;}

export function FighterOrders({detail,userId,send,busy}){
 const [targets,setTargets]=useState({}),[weapons,setWeapons]=useState({}),[flyerTargets,setFlyerTargets]=useState({});
 const turn=detail.game.turn;
 const flights=(detail.fighterFlights||[]).filter(f=>f.status==='deployed'&&f.escapedTurn!==turn&&f.fighters.some(x=>!x.destroyed&&!x.droppedOut));
 const flyers=(detail.shuttles||[]).filter(x=>isCombatFlyer(x)&&x.owner_id===userId&&x.status==='deployed');
 const own=flights.filter(f=>f.owner_id===userId),enemy=[...flights,...(detail.shuttles||[]).filter(x=>x.status==='deployed'),...(detail.ships||[])].filter(f=>f.owner_id!==userId&&!f.withdrawn&&!f.public_state?.damage?.shipDestroyed);
 return <section className="panel battle-actions"><h2>Fighter And Armed Shuttle Weapon Orders</h2>{!detail.needsAction?<p>Waiting For Opponent</p>:<>{own.map(f=>{
 const options=fighterWeaponReadiness(pivotFlightData(f.flightType),f,turn),weaponId=weapons[f.id]||options.find(w=>w.ready)?.id||'primary',ready=options.some(w=>w.id===weaponId&&w.ready);
 let defensive=false;try{fighterDefensiveReserve(f,turn,weaponId);defensive=true;}catch{}
 return <div key={f.id}><h3>{f.label}</h3><label>Weapon<select value={weaponId} onChange={e=>{setWeapons(old=>({...old,[f.id]:e.target.value}));setTargets(old=>({...old,[f.id]:''}));}}>{options.map(w=><option key={w.id} value={w.id} disabled={!w.ready}>{w.name} · {w.damage} · {w.ready?'Ready':'Ready Turn '+w.readyOn}</option>)}</select></label><label>Target<select disabled={!ready} value={targets[f.id]||''} onChange={e=>setTargets(old=>({...old,[f.id]:e.target.value}))}><option value="">Hold Fire</option>{defensive&&<option value="__defensive">Reserve Defensive Fire</option>}{enemy.map(t=>{try{const g=['fighter-flight','shuttle'].includes(t.kind)?fighterTargeting(f,t,{weaponId}):fighterShipPreview(f,t,{turn,weaponId});return g.allowed?<option key={t.id} value={t.id}>{t.label} · {g.range} Hexes · {g.ready?'Hit On '+g.chanceToHit:'Defender Chooses Aspect'}</option>:null;}catch{return null;}})}</select></label></div>;
 })}{flyers.map(f=><div key={f.id}><h3>{f.label}</h3>{armedShuttleProfile(f).weapon.gunIds.map(gun=><label key={gun}>{armedShuttleProfile(f).weapon.name??'Light Fusion Cannon'} {gun} · {armedShuttleProfile(f).weapon.damage.toUpperCase()}<select value={flyerTargets[f.id+':'+gun]||''} onChange={e=>setFlyerTargets(old=>({...old,[f.id+':'+gun]:e.target.value}))}><option value="">Hold Fire</option>{enemy.map(t=>{try{const p=combatFlyerTargeting(f,t,{gun,turn});return p.allowed?<option key={t.id} value={t.id}>{t.label} · {p.ready?'Hit On '+p.threshold:'Defender Chooses Aspect'}</option>:null;}catch{return null;}})}</select></label>)}</div>)}<button disabled={busy} onClick={()=>send({type:'fighter-orders',flyerOrders:flyers.flatMap(f=>armedShuttleProfile(f).weapon.gunIds.filter(gun=>flyerTargets[f.id+':'+gun]).map(gun=>({attackerId:f.id,gun,targetId:flyerTargets[f.id+':'+gun]}))),orders:own.filter(f=>targets[f.id]).map(f=>({attackerId:f.id,weaponId:weapons[f.id]||fighterWeaponReadiness(pivotFlightData(f.flightType),f,turn).find(w=>w.ready)?.id||'primary',...(targets[f.id]==='__defensive'?{role:'defensive'}:{targetId:targets[f.id]})}))})}>Lock Small Craft Orders</button></>}</section>;
}
export function FighterShipDamage({detail,userId,send,busy}){
 const p=detail.fighterShipPending;
 return <section className="panel battle-actions"><h2>Fighter Attack Damage</h2>{p?.actorId===userId?<><p>Select {p.choiceType==='system'?'System':'Hit Chart'}</p>{p.choices.map(choice=><button key={choice} disabled={busy} onClick={()=>send({type:'fighter-ship-damage',choice})}>{choice.replaceAll('_',' ')}</button>)}</>:<p>Waiting For Defender</p>}</section>;
}

export function FighterDamage({detail,userId,send,busy}){
 const p=detail.fighterDamage,f=(detail.fighterFlights||[]).find(x=>x.id===p?.targetId);
 return <section className="panel battle-actions"><h2>Fighter Damage</h2>{!p||p.actorId!==userId?<p>Waiting For Defender</p>:<><p>{f?.label||p.targetId} · Weapon Damage: {p.volleys.join(' + ')}</p>{p.slots.map(slot=><button key={slot} disabled={busy} onClick={()=>send({type:'fighter-damage',slot})}>Fighter {slot} · {f?.fighters.find(x=>x.slot===slot)?.damage||0} Damage</button>)}</>}</section>;
}

export function CombatPivots({detail,userId,send,busy}){
 const flyers=(detail.shuttles||[]).filter(f=>isCombatFlyer(f)&&f.owner_id===userId&&f.status==='deployed'&&!(detail.tractorLinks??[]).some(l=>l.targetId===f.id));
 const flights=(detail.fighterFlights||[]).filter(f=>f.owner_id===userId&&f.status==='deployed'&&f.escapedTurn!==detail.game.turn&&f.fighters.some(x=>!x.destroyed&&!x.droppedOut));
 return <section className="panel battle-actions"><h2>Combat Pivots</h2>{!detail.needsAction?<p>Waiting For Opponent</p>:<>{flights.map(f=>{const left=pivotFlightData(f.flightType).freeThrust-(f.movement?.spent||0);return <div key={f.id}><h3>{f.label}</h3><p>Remaining Thrust: {left} · Facing: {f.facing}</p>{f.combatPivoted?<p>Combat Pivot Complete (−1 To Hit)</p>:[-3,-2,-1,1,2,3].filter(n=>2*Math.abs(n)<=left).map(n=><button key={n} disabled={busy} onClick={()=>send({type:'fighter-combat-pivot',unitId:f.id,steps:n})}>{n<0?'Left':'Right'} {Math.abs(n)*60}° ({2*Math.abs(n)} Thrust)</button>)}</div>;})}{flyers.map(f=>{const left=armedShuttleProfile(f).thrust-(f.movement?.spent??0);return <div key={f.id}><h3>{f.label}</h3><p>Remaining Thrust: {left} · Facing: {f.facing}</p>{f.combatPivoted?<p>Combat Pivot Complete (−1 To Hit)</p>:[-3,-2,-1,1,2,3].filter(n=>3*Math.abs(n)<=left).map(n=><button key={n} disabled={busy} onClick={()=>send({type:'flyer-combat-pivot',unitId:f.id,steps:n})}>{n<0?'Left':'Right'} {Math.abs(n)*60}° ({3*Math.abs(n)} Thrust)</button>)}</div>;})}<button disabled={busy} onClick={()=>send({type:'combat-pivot-done'})}>Finish Combat Pivots</button></>}</section>;
}

export function FighterAspect({detail,userId,send,busy}){const p=detail.fighterAspect;return <section className="panel battle-actions"><h2>Fighter Defence Aspect</h2>{p?.actorId===userId?<><p>Choose Incoming Direction</p>{p.choices.map(direction=><button key={direction} disabled={busy} onClick={()=>send({type:'fighter-aspect',direction})}>{direction}</button>)}</>:<p>Waiting For Defender</p>}</section>;}

export function FighterAttackResult({detail,userId,send,busy}){const p=detail.fighterAttackResult,[settled,setSettled]=useState(false);if(!p)return null;const r=p.result;return <section className="panel battle-actions"><h2>Fighter Attack Result</h2><AnimatedDice values={[r.roll]} sides={20} label="Flight Attack d20" onSettled={()=>setSettled(true)}/>{settled&&<><p>Target Number: {r.chanceToHit} · Roll: {r.roll} · {r.hits} Of {r.activeCount} Fighters Hit</p><p>Interception: {p.intercept?.total??0}</p><button disabled={busy||p.actorId!==userId} onClick={()=>send({type:'fighter-attack-ok',attackId:p.attackId})}>OK</button></>}{p.actorId!==userId&&<p>Waiting For Attacker</p>}</section>;}
