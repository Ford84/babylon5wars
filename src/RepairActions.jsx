import React,{useState} from 'react';
import {labelSystem} from '../shared/ship-condition.mjs';
import {repairPlan} from './repair-draft.mjs';
export function RepairEditor({option,libraryId,draft={},onAdjust,onReset,send,busy=false,error='',onOpenSheet}){
 const plan=repairPlan(option,draft);
 const [petals,setPetals]=useState(option.petalsOpen),[discharge,setDischarge]=useState({});
 const dischargePlan=(option.diffuserDischarges??[]).flatMap(d=>d.tendrils.flatMap(t=>{const amount=discharge[t.id]??0;return amount>0?[{systemId:d.systemId,tendrilId:t.id,amount}]:[]}));
 const dischargeValid=(option.diffuserDischarges??[]).every(d=>d.tendrils.every(t=>Number.isSafeInteger(discharge[t.id]??0)&&(discharge[t.id]??0)>=0&&(discharge[t.id]??0)<=t.stored)&&d.tendrils.reduce((n,t)=>n+(discharge[t.id]??0),0)<=d.rate);
 const name=id=>labelSystem(id,libraryId);
 const commit=(allocations,decline=false)=>send({type:'self-repair',shipId:option.shipId,allocations,...(option.diffuserDischarges?{diffuserDischarges:decline?[]:dischargePlan}:{}),...(Object.hasOwn(option,'petalsOpen')?{petalsOpen:petals??option.petalsOpen}:{})});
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
  {!plan.valid&&<p className="error" role="alert">Repair options changed. Clear your draft before committing.</p>}
  {error&&<p className="error" role="alert">{error}</p>}
  <p aria-live="polite"><strong>{plan.planned} Repair Points Allocated</strong>{plan.planned===0?' · No Changes Selected':''}</p>
  <div className="repair-buttons">{onOpenSheet&&<button className="secondary" type="button" onClick={onOpenSheet}>Open Interactive SCS</button>}<button className="secondary" type="button" disabled={busy||!Object.keys(draft).length} onClick={onReset}>Clear Allocations</button><button type="button" disabled={busy||!plan.valid||!dischargeValid||plan.planned===0&&!Object.hasOwn(option,'petalsOpen')&&!dischargePlan.length} onClick={()=>commit(plan.allocations)}>{Object.hasOwn(option,'petalsOpen')||option.diffuserDischarges?'Commit Adjustment':'Commit Repairs'}</button><button className="secondary" type="button" disabled={busy} onClick={()=>commit([],true)}>Decline Adjustment</button></div>
 </section>;
}
export default function RepairActions({detail,userId,send,busy,repairDrafts,adjustRepair,resetRepair,onOpenRepairSheet}){
 const options=detail.game.status==='active'&&detail.needsAction?(detail.selfRepairOptions??[]).filter(o=>[...detail.ships,...(detail.fighterFlights??[])].some(s=>s.id===o.shipId&&s.owner_id===userId)):[];
 const [chosen,setChosen]=useState('');
 const option=options.find(o=>o.shipId===chosen)??options[0];
 return <section className="panel battle-actions" id="battle-actions"><h2>Adjust Ship Systems · Repairs And Special Systems</h2>
 {!option?<p>Waiting For Opponent To Complete Repairs.</p>:<>
 {options.length>1&&<label>Acting Unit<select value={option.shipId} onChange={e=>setChosen(e.target.value)}>{options.map(o=><option value={o.shipId} key={o.shipId}>{o.label}</option>)}</select></label>}
 <h3>{option.label}</h3>
 <RepairEditor key={option.shipId+':'+detail.game.turn} option={option} libraryId={detail.ships.find(s=>s.id===option.shipId)?.public_state.libraryId} draft={repairDrafts[option.shipId]??{}} onAdjust={(k,d)=>adjustRepair(option.shipId,k,d)} onReset={()=>resetRepair(option.shipId)} send={send} busy={busy} onOpenSheet={option.fighterPetals?undefined:()=>onOpenRepairSheet(option.shipId)}/>
 </>}</section>;
}
