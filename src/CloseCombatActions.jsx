import React,{useState} from 'react';
import {Amount} from './BattleActionInputs.jsx';
function Allocation({o,send,busy}){
 const [allocation,setAllocation]=useState({});const [aegis,setAegis]=useState({});
 const spent=Object.values(allocation).reduce((a,b)=>a+b,0);
 const pods=o.aegis?.pods??[],targets=o.aegis?.targets??[];
 const validAegis=Object.fromEntries(Object.entries(aegis).filter(([pod,id])=>pods.some(p=>p.systemId===pod)&&targets.some(t=>t.id===id)));
 const assigned=new Set(Object.values(validAegis));
 const invalid=Object.keys(aegis).length!==Object.keys(validAegis).length||assigned.size!==Object.keys(validAegis).length||[...assigned].some(id=>allocation[id]>0);
 return <><h3>{o.label}</h3><p>Close Combat EW Available After Disruption: <strong>{o.reserved}</strong> · Assigned: <strong>{spent}</strong> · Unassigned CCEW: <strong>{o.reserved-spent}</strong></p><p>Only Enemy Fighter Or Shuttle Flights Within 10 Hexes Are Eligible. Unassigned CCEW Is Lost For This Turn.</p>{o.targets.map(t=><Amount key={t.id} label={t.label} value={allocation[t.id]||0} max={assigned.has(t.id)?0:Math.max(0,o.reserved-spent+(allocation[t.id]||0))} onChange={n=>setAllocation(old=>({...old,[t.id]:assigned.has(t.id)?0:n}))}/>)}
 {pods.length>0&&<fieldset><legend>Aegis Sensor Pods</legend><p>Assign each powered pod to a separate enemy fighter flight. Pod CCEW cannot combine with this ship’s other EW.</p>{pods.map(p=><label key={p.systemId}>{p.systemId.replaceAll('_',' ')} · {p.rating} CCEW <select value={validAegis[p.systemId]??''} onChange={e=>{const id=e.target.value;setAegis(old=>{const next={...old};if(id)next[p.systemId]=id;else delete next[p.systemId];return next;});}}><option value="">Unassigned</option>{targets.filter(t=>!(allocation[t.id]>0)&&(!assigned.has(t.id)||validAegis[p.systemId]===t.id)).map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>)}</fieldset>}
 {invalid&&<button onClick={()=>setAegis({})}>Clear Stale Pod Assignments</button>}
 <button disabled={busy||spent>o.reserved||invalid} onClick={()=>send({type:'close-combat-ew',shipId:o.shipId,allocation,aegis:validAegis})}>Lock Close Combat EW Targets</button></>;
}
export function CloseCombatEW({detail,send,busy}){
 const o=detail.closeCombatOptions?.[0];
 return <section className="panel battle-actions"><h2>Assign Close Combat EW</h2>{!o||!detail.needsAction?<p>Waiting For Opponent</p>:<Allocation key={o.shipId+':'+(detail.turn??'')} o={o} send={send} busy={busy}/>}</section>;
}
