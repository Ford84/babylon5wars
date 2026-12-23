import React from 'react';
const faces=['forward','port','aft','starboard'];
const number=v=>Math.max(0,Math.floor(Number(v)||0));
export default function ConfederationPowerActions({preview,maintaining,hull,trial,turn,off,dead,inactive,orders,setOrders,depart,setDepart,shutdownEngine,setShutdownEngine}){
 const warp=hull.warpDrive,regen=hull.regenerativeShields,ws=trial.condition.damage.warpDrive,rs=trial.condition.damage.regenerativeShields;
 const patch=(key,id,value)=>setOrders(old=>({...old,[key]:{...old[key],[id]:value}}));
 if(!warp&&!regen)return null;
 const available=regen?.projectors.filter(p=>!dead.includes(p.id)&&!inactive.includes(p.id))??[];
 const active=orders.activeIds??available.map(p=>p.id);
 const toggleProjector=id=>setOrders(old=>{
  const ids=old.activeIds??available.map(p=>p.id),next=ids.includes(id)?ids.filter(x=>x!==id):[...ids,id];
  const clean={...old,activeIds:next};
  if(!next.includes(id))for(const key of ['allocations','extensions','extraRegeneration']){clean[key]={...old[key]};delete clean[key][id];}
  return clean;
 });
 const transfers=orders.transfers??[];
 const setTransfer=(index,patch)=>setOrders(old=>({...old,transfers:(old.transfers??[]).map((t,i)=>i===index?{...t,...patch}:t)}));
 const canDepart=warp&&ws&&Object.values(ws.engines).some(e=>!e.shutdown&&!e.disabled)&&turn>=ws.readyTurn&&!ws.breached&&!trial.condition.effects.containmentBreach&&!off;
 return <>
 {warp&&<fieldset disabled={off}><legend>Warp Drive</legend>
 <p>Departure Ready Turn {ws?.readyTurn??'Unavailable'}</p>
 <label className="check-row"><input type="checkbox" checked={depart} disabled={!canDepart} onChange={e=>setDepart(e.target.checked)}/>Declare Warp Departure</label>
 <label>Shut Down Nacelle<select value={shutdownEngine} disabled={depart} onChange={e=>setShutdownEngine(e.target.value)}><option value="">None</option>{warp.engineIds.filter(id=>!dead.includes(id)&&!ws?.engines[id]?.shutdown&&!ws?.engines[id]?.disabled).map(id=><option key={id} value={id}>{id}</option>)}</select></label>
 </fieldset>}
 {regen&&<section aria-label="Shield Status">
 <strong>Regenerative Shields · Absorption {regen.absorption}</strong>
 <table style={{width:'100%',fontVariantNumeric:'tabular-nums'}}>
 <thead><tr><th>Facing</th><th>Current</th><th>Planned</th><th>Coverage</th></tr></thead>
 <tbody>{faces.map(f=><tr key={f}><th style={{textTransform:'capitalize'}}>{f}</th>
 <td>{rs?.strength[f]??0}/{rs?.maximum[f]??regen.maxStrength[f]}</td>
 <td>{preview?preview.state.strength[f]+'/'+preview.state.maximum[f]:'—'}</td>
 <td>{!preview?'Check Orders':preview.state.plan.coverage[f]?'Supported':'Collapses At Upkeep'}</td></tr>)}</tbody>
 </table>
 {preview&&<p>Extra Shield Power <strong>{preview.power}</strong></p>}
 {Object.entries(preview?.criticalModifiers??{}).map(([id,n])=><p key={id} role="alert">{id} · Extra Critical Check (+{n})</p>)}
 <button type="button" onClick={()=>setOrders({})}>Reset Shield Orders</button>
 </section>}
 {regen&&<fieldset disabled={off||maintaining||inactive.includes(regen.generatorId)||dead.includes(regen.generatorId)}><legend>Shield Orders</legend>
 {faces.map(f=><label key={f}>{f} · Extra Capacity<input type="number" min="0" max={Math.floor(regen.maxStrength[f]/2)} value={orders.capacityPurchases?.[f]??0} onChange={e=>patch('capacityPurchases',f,number(e.target.value))}/></label>)}
 {available.map(p=><label key={p.id} className="check-row"><input type="checkbox" checked={active.includes(p.id)} onChange={()=>toggleProjector(p.id)}/>Activate {p.id}</label>)}
 {available.filter(p=>active.includes(p.id)).map(p=><fieldset key={p.id}><legend>{p.id} · Rating {p.regeneration-(rs?.losses[p.id]??0)}</legend>
 <label>Extra Regeneration<input type="number" min="0" value={orders.extraRegeneration?.[p.id]??0} onChange={e=>patch('extraRegeneration',p.id,number(e.target.value))}/></label>
 {[...p.coverage,...(orders.extensions?.[p.id]??[])].map(f=><label key={f}>{f} Regeneration<input type="number" min="0" value={orders.allocations?.[p.id]?.[f]??0} onChange={e=>patch('allocations',p.id,{...orders.allocations?.[p.id],[f]:number(e.target.value)})}/></label>)}
 <label>Extend Coverage<select multiple value={orders.extensions?.[p.id]??[]} onChange={e=>patch('extensions',p.id,Array.from(e.target.selectedOptions,o=>o.value))}>{faces.filter(f=>!p.coverage.includes(f)).map(f=><option key={f} value={f}>{f}</option>)}</select></label>
 </fieldset>)}
 <fieldset><legend>Transfer Strength</legend>
 {transfers.map((t,i)=><div key={i}>
 {['from','to'].map(k=><label key={k}>{k}<select value={t[k]} onChange={e=>setTransfer(i,{[k]:e.target.value})}>{faces.map(f=><option key={f}>{f}</option>)}</select></label>)}
 <label>Amount<input type="number" min="0" value={t.amount} onChange={e=>setTransfer(i,{amount:number(e.target.value)})}/></label>
 <button type="button" onClick={()=>setOrders(old=>({...old,transfers:(old.transfers??[]).filter((_,n)=>n!==i)}))}>Remove Transfer</button></div>)}
 <button type="button" onClick={()=>setOrders(old=>({...old,transfers:[...(old.transfers??[]),{from:'forward',to:'starboard',amount:0}]}))}>Add Transfer</button></fieldset>
 <p>Allocate regeneration before transferring strength between adjacent facings.</p>
 </fieldset>}
 </>;
}
