import {structureRepairPlan} from './structure-repair-draft.mjs';
import React,{useState} from 'react';
import {labelSystem} from '../shared/ship-condition.mjs';
import {repairPlan} from './repair-draft.mjs';
export function RepairEditor({option,libraryId,draft={},onAdjust,onReset,send,busy=false,error='',onOpenSheet}){
 const plan=repairPlan(option,draft);
 const [petals,setPetals]=useState(option.petalsOpen),[discharge,setDischarge]=useState({});
 const diffusers=option.diffusers??[],dischargeOrders=diffusers.map(d=>({systemId:d.systemId,orders:d.segments.filter(t=>(discharge[t.id]??0)>0).map(t=>({segmentId:t.id,amount:discharge[t.id]}))})),dischargeValid=dischargeOrders.every((d,i)=>d.orders.reduce((n,o)=>n+o.amount,0)<=diffusers[i].available&&d.orders.every(o=>Number.isInteger(o.amount)&&o.amount<=diffusers[i].segments.find(t=>t.id===o.segmentId).stored));
 const name=id=>labelSystem(id,libraryId);
 const commit=(allocations,decline=false)=>send({type:'self-repair',shipId:option.shipId,allocations,...(diffusers.length?{diffuserDischarge:decline?[]:dischargeOrders}:{}),...(Object.hasOwn(option,'petalsOpen')?{petalsOpen:petals??option.petalsOpen}:{})});
 return <section className="repair-editor" aria-label={'Self-Repair Orders For '+option.label}>
  <p>Repair damage and critical effects from previous turns only. Changes are provisional until committed.</p>
  {Object.hasOwn(option,'petalsOpen')&&<fieldset><legend>{option.fighterPetals?'Fighter Petals':'Ship Petals'}</legend><label>Petal Position<select value={(petals??option.petalsOpen)?'open':'closed'} onChange={e=>setPetals(e.target.value==='open')} disabled={busy}><option value="closed">Closed</option><option value="open">Open</option></select></label><p>{option.fighterPetals?'Open: +1 defence numbers, −2 side armour, +2 free thrust.':'Open: +1 defence numbers, −2 primary armour, +50% recharge next turn.'}</p></fieldset>}
  {(option.diffuserDischarges??[]).map(d=><fieldset key={d.systemId}><legend>{name(d.systemId)} · Discharge</legend><p>{d.rate-d.tendrils.reduce((n,t)=>n+(discharge[t.id]??0),0)} / {d.rate} Points Remaining</p>{d.tendrils.map(t=><label key={t.id}>{name(t.id)} · {t.stored}/{t.capacity} Stored<input type="number" min="0" max={Math.min(t.stored,d.rate)} step="1" value={discharge[t.id]??0} disabled={busy} onChange={e=>setDischarge(old=>({...old,[t.id]:Number(e.target.value)}))}/></label>)}</fieldset>)}
  {option.systems.map(s=><fieldset key={s.systemId} className="repair-source">
   <legend>{name(s.systemId)}</legend>
   <p className="repair-budget" aria-live="polite"><strong>{s.available-(plan.sourceUsed[s.systemId]??0)} / {s.available}</strong> Points Available This Turn</p>
   <progress aria-label={name(s.systemId)+' Remaining Repair Points'} max={Math.max(1,s.available)} value={Math.max(0,s.available-(plan.sourceUsed[s.systemId]??0))}/>
   <p>Lifetime Allowance: {s.remaining} Remaining Of {s.lifetime} · {s.spent} Spent · {s.intact} Intact Repair Boxes</p>
   {['boxes','critical'].map(kind=><div key={kind}><h3>{kind==='boxes'?'Physical Damage':'Individual Critical Hits'}</h3>
    {plan.rows.filter(r=>r.repairSystemId===s.systemId&&r.kind===kind).length===0?<p>None Eligible</p>:plan.rows.filter(r=>r.repairSystemId===s.systemId&&r.kind===kind).map(r=>{
     const label=kind==='boxes'?name(r.systemId):name(r.systemId)+' · '+labelSystem(r.label);
     return <div className="repair-row" key={r.key}><div><strong>{label}</strong><p>{kind==='boxes'?r.limit+' Prior-Turn Damage Boxes':r.paid+'/'+r.cost+' Points Already Paid · Turn '+r.turn+(r.paid+r.amount===r.cost?' · Completes On Commit':'')}</p></div>
      <div className="repair-stepper"><button type="button" className="secondary" aria-label={'Remove Repair Point From '+label} disabled={busy||!plan.valid||r.amount<=0} onClick={()=>onAdjust(r.key,-1)}>−</button><output aria-label={'Allocated Points To '+label}>{r.amount}</output><button type="button" aria-label={'Add Repair Point To '+label} disabled={busy||!plan.valid||r.amount>=r.max} onClick={()=>onAdjust(r.key,1)}>+</button></div></div>;
    })}
   </div>)}
  </fieldset>)}
  {diffusers.map(d=><fieldset key={d.systemId}><legend>{name(d.systemId)} · Energy Discharge</legend><p>Up to {d.available} points this turn.</p>{d.segments.map(t=><label key={t.id}>{name(t.id)} · {t.stored} stored<input type="number" min="0" max={Math.min(t.stored,d.available)} value={discharge[t.id]??0} disabled={busy} onChange={e=>setDischarge(old=>({...old,[t.id]:Math.max(0,Math.min(t.stored,Number(e.target.value)||0))}))}/></label>)}</fieldset>)}
  {!dischargeValid&&<p className="error">Discharge exceeds the available rating.</p>}
  {!plan.valid&&<p className="error" role="alert">Repair options changed. Clear your draft before committing.</p>}
  {error&&<p className="error" role="alert">{error}</p>}
  <p aria-live="polite"><strong>{plan.planned} Repair Points Allocated</strong>{plan.planned===0?' · No Changes Selected':''}</p>
  <div className="repair-buttons">{onOpenSheet&&<button className="secondary" type="button" onClick={onOpenSheet}>Open Interactive SCS</button>}<button className="secondary" type="button" disabled={busy||!Object.keys(draft).length} onClick={onReset}>Clear Allocations</button><button type="button" disabled={busy||!plan.valid||!dischargeValid||plan.planned===0&&!diffusers.length&&!Object.hasOwn(option,'petalsOpen')} onClick={()=>commit(plan.allocations)}>{Object.hasOwn(option,'petalsOpen')||diffusers.length?'Commit Adjustment':'Commit Repairs'}</button><button className="secondary" type="button" disabled={busy} onClick={()=>commit([],true)}>Decline Adjustment</button></div>
 </section>;
}
export function StructureRepairEditor({option,send,busy}){
 const [draft,setDraft]=useState({}),plan=structureRepairPlan(option,draft);
 const commit=allocations=>send({type:'self-repair',shipId:option.shipId,allocations});
 return <section className="repair-editor" aria-label={'Structure Repair Orders For '+option.label}><p>Structure Only · Includes Current-Turn Damage. Capital Ships May Repair Surviving Friendly Vessels Within 5 Hexes.</p>
 {option.systems.map(s=><fieldset key={s.systemId} className="repair-source"><legend>{s.label}</legend><p>{s.available} Points Available This Turn</p>{plan.rows.filter(r=>r.repairSystemId===s.systemId).map(r=><div className="repair-row" key={r.key}><div><strong>{r.label}</strong><p>{r.boxes} Damage Boxes</p></div><div className="repair-stepper"><button type="button" className="secondary" disabled={busy||!plan.valid||r.amount<=0} onClick={()=>setDraft(d=>({...d,[r.key]:r.amount-1}))}>−</button><output>{r.amount}</output><button type="button" disabled={busy||!plan.valid||r.amount>=r.max} onClick={()=>setDraft(d=>({...d,[r.key]:r.amount+1}))}>+</button></div></div>)}</fieldset>)}
 {!plan.valid&&<p className="error">Options Changed. Clear Allocations.</p>}<button className="secondary" disabled={busy} onClick={()=>setDraft({})}>Clear Allocations</button><button disabled={busy||!plan.valid||!plan.allocations.length} onClick={()=>commit(plan.allocations)}>Commit Structure Repairs</button><button className="secondary" disabled={busy} onClick={()=>commit([])}>Decline Structure Repairs</button></section>;
}
export default function RepairActions({detail,userId,send,busy,repairDrafts,adjustRepair,resetRepair,onOpenRepairSheet}){
 const options=detail.game.status==='active'&&detail.needsAction?(detail.selfRepairOptions??[]).filter(o=>[...detail.ships,...(detail.fighterFlights??[])].some(s=>s.id===o.shipId&&s.owner_id===userId)):[];
 const [chosen,setChosen]=useState('');
 const option=options.find(o=>o.shipId===chosen)??options[0];
 return <section className="panel battle-actions" id="battle-actions"><h2>Adjust Ship Systems · Repairs And Special Systems</h2>
 {!option?<p>Waiting For Opponent To Complete Repairs.</p>:<>
 {options.length>1&&<label>Acting Unit<select value={option.shipId} onChange={e=>setChosen(e.target.value)}>{options.map(o=><option value={o.shipId} key={o.shipId}>{o.label}</option>)}</select></label>}
 <h3>{option.label}</h3>
 {option.structureRepair?<StructureRepairEditor key={'structure:'+option.shipId+':'+detail.game.turn} option={option} send={send} busy={busy}/>:<RepairEditor key={option.shipId+':'+detail.game.turn} option={option} libraryId={detail.ships.find(s=>s.id===option.shipId)?.public_state.libraryId} draft={repairDrafts[option.shipId]??{}} onAdjust={(k,d)=>adjustRepair(option.shipId,k,d)} onReset={()=>resetRepair(option.shipId)} send={send} busy={busy} onOpenSheet={option.fighterPetals?undefined:()=>onOpenRepairSheet(option.shipId)}/>}
 </>}</section>;
}
