import {hullAssets} from '../shared/ship-assets.mjs';
import React from 'react';
import ScsArtwork from './ScsArtwork.jsx';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
import {hullSystems,hullProfile,VORCHAR_ID} from '../shared/vorchar.mjs';
import {fighterFlightData} from '../shared/centauri-combat-data.mjs';
import {currentNegativeEffects} from './ship-negative-effects.mjs';
import {labelSystem} from '../shared/ship-condition.mjs';
export default function ShipSystems({ship,onClose,shuttles=[],fighterFlights=[],turn}){
 const libraryId=ship.public_state?.libraryId;
 const damage=ship.public_state?.damage||ship.private_state?.trial?.condition?.damage;
 const effects=currentNegativeEffects(ship,turn);
 return <div className="scs-diagram-overlay" role="dialog" aria-modal="true" aria-label={ship.label+' Ship Systems'} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
  <section className="scs-diagram-dialog live-scs"><div className="sectionhead"><h2>{ship.label} — Ship Systems</h2><button onClick={onClose}>Close</button></div>
   <p>Damage marks update automatically after fire resolves. Each red cross is one destroyed box.</p>
   {Object.entries(damage?.armourLoss||{}).some(([,n])=>n>0)&&<section><h3>Permanent Armour Reductions</h3>{Object.entries(damage.armourLoss).filter(([,n])=>n>0).map(([id,n])=><p key={id}>{labelSystem(id)} · Current Armour {Math.max(0,(hullSystems(libraryId).find(s=>s.id===id)?.armour||0)-n)} · Reduced By {n}</p>)}</section>}
   <svg viewBox="0 0 612 792" className="live-scs-page" role="img" aria-label={ship.label+" Control Sheet"}>
    <ScsArtwork source={hullAssets(libraryId)?.scsImage||"/images/vorchan-v3-schematic.svg"}/>
    {scsDamageMarkers(damage,libraryId).map(box=>{const [x,y,right,bottom]=box.rect;return <g key={box.id}><title>{labelSystem(box.systemId)}: Destroyed Box</title><rect x={x} y={y} width={right-x} height={bottom-y} fill="#df1538" opacity=".4"/><path d={`M${x+.6},${y+.6} L${right-.6},${bottom-.6} M${right-.6},${y+.6} L${x+.6},${bottom-.6}`} stroke="#ab0724" strokeWidth="1.3"/></g>;})}
   </svg>
   {shuttles.length>0&&<details><summary>Shuttle Tracks ({shuttles.length})</summary>{shuttles.map(x=><div key={x.id}><p>{x.label} · {x.status} · Damage {x.public_state.damage.shuttleDamage}/10 · Thrust 4 · Armour 0 · Defence 8/10</p><div className="shuttle-damage-track" aria-label={x.label+' Damage '+x.public_state.damage.shuttleDamage+' Of 10'}>{Array.from({length:10},(_,i)=><span key={i} className={i<x.public_state.damage.shuttleDamage?'marked':''}>{i<x.public_state.damage.shuttleDamage?'×':''}</span>)}</div></div>)}</details>}
   {fighterFlights.length>0&&<details><summary>Fighter Flights ({fighterFlights.length})</summary>{fighterFlights.map(f=>{const data=fighterFlightData(f.flightType);return <section key={f.id}><h3>{f.label} · {f.status}</h3><p>{f.fighters.filter(x=>!x.destroyed&&!x.droppedOut).length}/{f.fighters.length} Active Fighters</p>{f.fighters.map(x=><div key={x.slot}><p>Fighter {x.slot} · {x.destroyed?'Destroyed':x.droppedOut?'Dropped Out':'Damage '+x.damage+'/'+data.structureBoxes}</p><div className="shuttle-damage-track" aria-label={'Fighter '+x.slot+' Damage'}>{Array.from({length:data.structureBoxes},(_,i)=><span key={i} className={i<x.damage||x.destroyed?'marked':''}>{i<x.damage||x.destroyed?'×':''}</span>)}</div></div>)}</section>;})}</details>}
   <details><summary>Current Negative Effects ({effects.length})</summary>{effects.length?<ul>{effects.map((effect,i)=><li key={i}>{effect}</li>)}</ul>:<p>{ship.private_state?.trial?'No Current Negative Effects':'No Visible Negative Effects'}</p>}{!ship.private_state?.trial&&<p>Only publicly visible conditions are shown for opposing ships.</p>}</details>
   {damage&&<details><summary>Component Condition</summary><table><thead><tr><th>System</th><th>Damage</th><th>Current Armour</th></tr></thead><tbody>{hullSystems(libraryId).map(s=><tr key={s.id}><td>{labelSystem(s.id)}</td><td>{damage.tracks[s.id]?.marked||0}/{s.boxes}</td><td>{Math.max(0,s.armour-(damage.armourLoss?.[s.id]||0))}</td></tr>)}</tbody></table></details>}
  </section>
 </div>;
}
