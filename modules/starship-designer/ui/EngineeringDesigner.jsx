import React,{useMemo,useState} from 'react';
import {engineeringReview} from '../engineering/ship-engineering-review.mjs';
const n=v=>Number.isFinite(v)?v.toLocaleString('en-GB'):'Not established';
const signed=v=>Number.isFinite(v)?(v>0?'+':'')+n(v):'Not established';
const pretty=s=>String(s??'').replaceAll('_',' ').replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase());
const defaults={reactorIncrease:0,dedicatedReserve:0,purchasedThrust:0,extraEW:0,sustainedPower:0,deactivated:[]};
function NumberField({label,value,onChange}){return <label className="sd-field">{label}<input aria-label={label} type="number" min="0" max="200" step="1" value={value} onChange={e=>{const v=e.target.valueAsNumber;if(Number.isSafeInteger(v)&&v>=0&&v<=200)onChange(v)}}/></label>}
function Table({rows}){return <dl className="sd-eng-values">{rows.map(([label,v])=><React.Fragment key={label}><dt>{label}</dt><dd>{v}</dd></React.Fragment>)}</dl>}
export default function EngineeringDesigner({design,base,draft,onTab}){
 const [scenario,setScenario]=useState(defaults),[filter,setFilter]=useState('all');
 const set=(k,v)=>setScenario(s=>({...s,[k]:v}));
 const result=useMemo(()=>{try{return {report:engineeringReview({design,base,draft,scenario})}}catch(e){return {error:e.message}}},[design,base,draft,scenario]);
 const r=result.report;
 if(!r)return <section className="panel" aria-label="Engineering Review"><h3>Engineering Review</h3><p role="alert">{result.error}</p><button onClick={()=>setScenario(defaults)}>Reset Power Scenario</button></section>;
 const p=r.power,m=r.movement,h=r.hangar,b=p.budget;
 function download(){const url=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='starship-engineering-review.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 const categories=[...new Set(r.checks.map(c=>c.category))];
 return <section className="panel sd-engineering" aria-label="Engineering Review">
  <div className="sectionhead"><div><h3>Engineering Review</h3><p>Reference-Anchored Mechanical Assessment · Draft Only</p></div><button className="secondary" onClick={download}>Export Engineering Report</button></div>
  <div className="sd-metrics"><span>{r.counts.pass} Passed</span><span>{r.counts.review} Require Review</span><span>{r.counts.blocked} Blockers</span></div>
  <p className="sd-eng-status" role="status">{r.status==='blocked'?'Engineering Blockers Found':'Manual Engineering Approval Required'}</p>
  <h3>Reactor And Power</h3>
  <Table rows={[
   ['Printed Reference Surplus',signed(p.referenceSurplus)],
   ['Reference Recoverable System Load',n(p.referenceRecoverableDemand)],
   ['Draft Recoverable System Load',n(p.recoverableDemand)],
   ['Change In Known Normal Load',signed(p.demandDelta)],
   ['Dedicated Normal Weapon Supply',n(p.dedicatedWeaponPower)],
   ['Change In General Reactor Load',signed(p.generalDemandDelta)],
   ['Surplus With Unchanged Reactor',signed(p.unchangedReactorSurplus)],
   ['Declared Draft Surplus',signed(p.declaredSurplus)],
   ['Net Supply Change Needed For Declared Surplus',signed(p.requiredReactorIncrease)],
   ['Selected Reactor Upgrade',signed(p.reactorBonus)],
   ['Selected Crew Power Bonus',signed(p.crewBonus)]
  ]}/>
  <p className="hint">Recoverable Load Is The Sum Of Recorded Power Diamonds, Not Absolute Reactor Output. The Printed Surplus Already Includes Normal Consumption. Unknown Non-Recoverable Consumption Is Not Inferred From Reactor Boxes.</p>
  <h3>Power Scenario</h3><p>Test A Hypothetical Intact-Ship Turn. These Controls Do Not Alter Hardware, CP, Or The Saved Design.</p>
  <div className="sd-fields">{[['Proposed Additional Reactor Power','reactorIncrease'],['Hypothetical Additional Power Demand','dedicatedReserve'],['Purchased Thrust','purchasedThrust'],['Extra EW','extraEW'],['Additional Sustained Arming Power','sustainedPower']].map(([label,k])=><NumberField key={k} label={label} value={scenario[k]} onChange={v=>set(k,v)}/>)}</div>
  <details><summary>Deactivate Systems ({scenario.deactivated.length})</summary><div className="sd-hit-targets">{p.deactivatable.map(s=><label key={s.id} className="sd-check"><input type="checkbox" checked={scenario.deactivated.includes(s.id)} onChange={e=>setScenario(old=>({...old,deactivated:e.target.checked?[...old.deactivated,s.id]:old.deactivated.filter(id=>id!==s.id)}))}/>{pretty(s.label)} (+{s.power})</label>)}</div></details>
  <button className="secondary" onClick={()=>setScenario(defaults)}>Reset Power Scenario</button>
  {p.scenarioError?<p className="error" role="alert">{p.scenarioError}</p>:b&&<section className="sd-eng-budget" aria-label="Power Scenario Result"><strong>{n(b.unusedPower)} Power Remaining</strong><Table rows={[[ 'Available Power',n(b.availablePower)],['Power Recovered',n(b.freedPower)],['Thrust Power',n(b.thrustPower)],['EW Power',n(b.ewPower)],['Sustained Power',n(b.sustainedPower)],['Hypothetical Additional Demand',n(b.tractorPower)]]}/></section>}
  <details><summary>Weapon Power And Charging ({p.weaponLoads.length})</summary>{p.weaponLoads.map(w=><div className="sd-line" key={w.id}><span>{pretty(w.id)} · {w.name}</span><span>{n(w.power)} Power · {w.firingIntervals.length?w.firingIntervals.join(' / '):n(w.armingTurns)} Turn(s)</span></div>)}</details>
  <h3>Propulsion And Manoeuvring</h3><Table rows={[[ 'Free Thrust Including Crew',n(m.freeThrust)],['Engine Efficiency',n(m.ratio?.power)+' / '+n(m.ratio?.thrust)],['Acceleration Cost',n(m.accelerationCost)],['Nominal Speed Change (Free Thrust)',n(m.nominalSpeedChange)],['Purchasable Thrust In Scenario',n(m.maxPurchasedThrust)]]}/>
  <div className="sd-fields">{Object.entries(m.thrustBySection).map(([k,v])=><div className="sd-eng-box" key={k}><small>{pretty(k)} Section Thrust</small><strong>{v}</strong></div>)}</div>
  <details><summary>Reference Manoeuvring Tables</summary><div className="sd-eng-table-scroll"><table><thead><tr><th>Speed</th>{Array.from({length:12},(_,i)=><th key={i}>{i+1}</th>)}</tr></thead><tbody><tr><th>Turn Cost</th>{(m.turnCost??[]).map((v,i)=><td key={i}>{v}</td>)}</tr><tr><th>Turn Delay</th>{(m.turnDelay??[]).map((v,i)=><td key={i}>{v}</td>)}</tr></tbody></table></div><p>Pivot: {JSON.stringify(m.pivotCost)} · Roll: {JSON.stringify(m.rollCost)}</p></details>
  <p className="hint">Nominal Speed Change Is An Engine-Limited Estimate Before Directional Allocation, Turning And Other Restrictions.</p>
  <h3>Hangar And Small Craft</h3><Table rows={[[ 'Physical Hangar Boxes',n(h.physicalCapacity)],['Declared Typed Slots',n(h.declaredSlots)],['Fighter Complement',n(h.fighterCount)+' / '+n(h.fighterCapacity)],['Printed Launch Rate',n(h.launchRate)]]}/>
  {h.bays.map(bay=><div className="sd-line" key={bay.systemId}><span>{pretty(bay.systemId)} · {n(bay.capacity)} Boxes</span><span>{n(bay.effectiveRate)} Crew-Adjusted Rate</span></div>)}
  {h.allocations&&<details><summary>Provisional Flight Allocation</summary>{Object.entries(h.allocations).map(([group,bay])=><p key={group}>{group} → {bay}</p>)}</details>}
  <h3>Engineering Checklist</h3><label className="sd-field">Review Filter<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All Checks</option><option value="blocked">Blockers</option><option value="review">Manual Review</option><option value="pass">Passed</option></select></label>
  {categories.map(c=>{const list=r.checks.filter(x=>x.category===c&&(filter==='all'||x.status===filter));return list.length>0&&<div className="sd-section" key={c}><h4>{c}</h4>{list.map((x,i)=><div className={'sd-eng-check '+x.status} key={i}><strong>{pretty(x.status)} · {pretty(x.code)}</strong><p>{x.detail}</p></div>)}</div>})}
  <div className="sd-actions"><button className="secondary" onClick={()=>onTab('graphics')}>Review Graphical SCS</button><button className="secondary" onClick={()=>onTab('combat')}>Review Arcs And Hit Charts</button><button className="secondary" onClick={()=>onTab('hull')}>Review Hull Characteristics</button></div>
  <p className="hint">No Engineering Report Can Activate A Vessel. Physical Construction Limits, Unpriced Technology And Complete Source Approval Remain Separate.</p>
 </section>;
}
