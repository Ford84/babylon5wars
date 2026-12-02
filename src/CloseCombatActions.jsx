import React,{useState} from 'react';
import {Amount,numbers} from './BattleActionInputs.jsx';
export function CloseCombatEW({detail,send,busy}){
 const [allocation,setAllocation]=useState({});const o=detail.closeCombatOptions?.[0];const spent=Object.values(allocation).reduce((a,b)=>a+b,0);
 return <section className="panel battle-actions"><h2>Close Combat EW</h2>{!o||!detail.needsAction?<p>Waiting For Opponent</p>:<><h3>{o.label}</h3><p>{o.reserved-spent} / {o.reserved} Points Remaining</p>{o.targets.map(t=><Amount key={t.id} label={t.label} value={allocation[t.id]||0} max={Math.max(0,o.reserved-spent+(allocation[t.id]||0))} onChange={n=>setAllocation(old=>({...old,[t.id]:n}))}/>)}<button disabled={busy||spent>o.reserved} onClick={()=>send({type:'close-combat-ew',shipId:o.shipId,allocation})}>Lock Close Combat EW</button></>}</section>;
}
