import React from 'react';
import {worthusCellPolygon} from '../shared/worthus-layout.mjs';
import {labelSystem} from '../shared/ship-condition.mjs';
import {fixedSystemPower} from '../shared/advanced-ship-state.mjs';
export function ComponentHotspots({hull,selected,onSelect}){
 return <g className="scs-component-hotspots">{hull.scs.systems.map(s=>{
  const active=selected===s.id,choose=()=>onSelect(s.id);
  return <g key={s.id} role="button" tabIndex={0} aria-label={'Inspect '+labelSystem(s.id,hull.id)} aria-pressed={active} data-scs-component={s.id} style={{cursor:'pointer'}} onClick={choose} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}}}>
   <title>{labelSystem(s.id,hull.id)} · Armour {s.armour} · {s.boxes} Boxes</title>
   {s.damageBoxes.map(b=>{const [x,y,r,d]=b.rect,polygon=worthusCellPolygon(hull,b);if(polygon)return <polygon key={b.id} points={polygon.map(v=>v.join(',')).join(' ')} fill={active?'#2d79c4':'transparent'} fillOpacity={active?.18:1} stroke={active?'#145c9d':'none'} strokeWidth=".8" pointerEvents="all"/>;return <rect key={b.id} x={x} y={y} width={r-x} height={d-y} fill={active?'#2d79c4':'transparent'} fillOpacity={active ? .18 : 1} stroke={active?'#145c9d':'none'} strokeWidth=".8" pointerEvents="all"/>;})}
  </g>;
 })}</g>;
}
export function ComponentInspector({hull,systemId,damage,trial,turn,preview,controlPhase,onFocusSystem}){
 const s=hull.scs.systems.find(x=>x.id===systemId);
 if(!s)return <p className="scs-component-inspector">Select A Component's Damage Track To Inspect Its Status.</p>;
 const mount=hull.weaponMounts.find(m=>m.id===s.id),weapon=hull.weapons.find(w=>w.id===mount?.weaponId),power=fixedSystemPower(hull)[s.id],marked=Math.min(s.boxes,damage?.tracks?.[s.id]?.marked??0),armour=Math.max(0,s.armour-(damage?.armourLoss?.[s.id]??0));
 const destroyed=marked===s.boxes,offline=trial?.powerAllocation?.deactivated?.includes(s.id);
 const canFocus=!preview&&!destroyed&&typeof onFocusSystem==='function'&&(controlPhase==='power'&&(power!==undefined||s.kind==='tractor')||controlPhase==='fire_commit'&&!!mount);
 return <section className="scs-component-inspector" aria-live="polite" data-selected-component={s.id} style={{border:'1px solid currentColor',padding:'.6rem',margin:'.5rem 0'}}>
  <h3>{labelSystem(s.id,hull.id)}</h3><p>Damage {marked}/{s.boxes} · Armour {armour} · {destroyed?'Destroyed':offline?'Deactivated':'Intact Capacity '+(s.boxes-marked)}{power!==undefined?' · '+power+' Power':s.kind==='tractor'?' · Variable Power':''}{s.iconValue!==undefined?' · Rating '+s.iconValue:''}</p>
  {mount&&<p>{weapon?.name} · Mount {mount.mountNumber} · {mount.arc.start}°–{mount.arc.end}° ({mount.arc.coverageDegrees}°) · {weapon?.damage} · {weapon?.modes?.join(' / ')}{weapon?.armingTurns?' · '+weapon.armingTurns+'-Turn Arming':''}</p>}
  {trial?.advancedSystems?.sustained?.[s.id]&&<p>Double-Armed {trial.advancedSystems.sustained[s.id].armed} Turns{trial.advancedSystems.sustained[s.id].cooldownTurn===turn?' · Cooling Down':''}</p>}
  {canFocus&&<button type="button" onClick={()=>onFocusSystem(s.id)}>{controlPhase==='power'?'Open Power Controls':'Open Weapon Orders'}</button>}
 </section>;
}
