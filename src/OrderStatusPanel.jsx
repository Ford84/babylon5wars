import React,{useEffect} from 'react';
import {facingLabel} from '../shared/ship-facing.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';

export default function OrderStatusPanel({detail,userId,actingUnit,selectedUnit,onChoose,onOpenSheet}){
 const own=(detail?.ships??[]).filter(s=>s.owner_id===userId&&!s.withdrawn&&!s.public_state?.condition?.shipDestroyed);
 const eligible=own.filter(s=>!detail?.unitPhaseLocks?.[s.id]);
 const canChoose=!!detail?.needsAction&&['power','ew_commit','fire_commit','jump_formation','vortex_closure','hangar'].includes(detail?.game?.phase_id);
 const cycle=step=>{
  if(!canChoose||eligible.length<2)return;
  const index=eligible.findIndex(s=>s.id===actingUnit?.id);
  onChoose(eligible[(Math.max(0,index)+step+eligible.length)%eligible.length].id);
 };
 useEffect(()=>{
  const key=e=>{
   if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||
    e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]'))return;
   if(canChoose&&eligible.length>1&&['[',']'].includes(e.key)){e.preventDefault();cycle(e.key===']'?1:-1);}
  };
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 });
 const unit=actingUnit??selectedUnit;
 const trial=unit?.owner_id===userId?unit.private_state?.trial:null;
 const turn=detail?.game?.turn;
 const condition=trial?effectiveCondition(trial,turn):null;
 const spent=trial?.movement?.engineThrustSpent??0;
 const thrust=condition?condition.freeThrust+(trial.powerAllocation?.purchasedThrust??0):null;
 return <section className="panel order-status" aria-label="Compact Ship Status">
  <strong>{actingUnit?'Receiving Orders':unit?'Selected Ship':'Ship Status'}{unit?' · '+unit.label:''}</strong>
  {unit&&<div className="order-status-grid">
   <span>Speed <b>{unit.speed??'—'}</b></span>
   <span>Facing <b>{Number.isInteger(unit.facing)?facingLabel(unit.facing):'—'}</b></span>
   <span>Travel <b>{Number.isInteger(unit.public_state?.travelFacing)?facingLabel(unit.public_state.travelFacing):'Stationary'}</b></span>
   <span>Hex <b>{unit.q}, {unit.r}</b></span>
   {thrust!==null&&<span>Thrust left <b>{Math.max(0,thrust-spent)}</b></span>}
   {unit.public_state?.condition?.shipDestroyed&&<span>Destroyed</span>}
  </div>}
  {canChoose&&<p>{eligible.length} ships available for orders</p>}
  <div className="order-status-actions">
   {unit&&(detail?.ships??[]).some(s=>s.id===unit.id)&&<button type="button" className="secondary" onClick={()=>onOpenSheet(unit.id)}>View Live SCS</button>}
   {canChoose&&eligible.length>1&&<><button type="button" className="secondary" onClick={()=>cycle(-1)}>Previous Ship [</button><button type="button" onClick={()=>cycle(1)}>Next Ship ]</button></>}
  </div>
 </section>;
}
