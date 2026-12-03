import {tractorLinkKey} from '../shared/battle-tractors.mjs';
import React,{useState} from 'react';
export function TractorActions({detail,send,busy}){
 const [chosen,setChosen]=useState({}),[release,setRelease]=useState([]),[consent,setConsent]=useState([]);
 const options=detail.tractorOptions??[],toggle=(setter,id)=>setter(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
 if(!detail.needsAction)return <section className="panel"><h2>Tractor Link / Unlink</h2><p>Waiting For Remaining Tractor Decisions.</p></section>;
 return <section className="panel"><h2>Tractor Link / Unlink</h2><p>Reserved Reactor Power Is Used To Attach Or Maintain Tractor Links. Unused Or Excess Reservations Are Not Refunded.</p>
 {options.map(o=><div key={o.sourceId+':'+o.beamId}><h3>{o.label} · {o.beamLabel??'Tractor Beam'}</h3><p>Reserved Power: {o.power}</p>{o.link?<label className="check-row"><input type="checkbox" checked={release.includes(tractorLinkKey(o.link))} onChange={()=>toggle(setRelease,tractorLinkKey(o.link))}/>Release {detail.ships.concat(detail.shuttles??[]).find(x=>x.id===o.link.targetId)?.label??o.link.targetId}</label>:<label>Target<select value={chosen[o.sourceId+':'+o.beamId]??''} onChange={e=>setChosen(old=>({...old,[o.sourceId+':'+o.beamId]:e.target.value}))}><option value="">Do Not Attach</option>{o.choices.map(c=><option key={c.targetId} value={c.targetId}>{c.label} · {c.kind==='tow'?'Tow':'Capture'} · {c.requiredPower} Power{c.needsConsent?' (Consent Required)':c.resistingPower!==c.requiredPower?' / '+c.resistingPower+' Resisting':''}</option>)}</select></label>}</div>)}
 <h3>Consent To Tractor</h3><p>By Default Your Units Do Not Voluntarily Submit. Select Only Units You Permit To Be Tractored This Turn. Disabled Ships May Be Towed Without Consent.</p>
 {(detail.tractorConsentOptions??[]).map(x=><label key={x.id} className="check-row"><input type="checkbox" checked={consent.includes(x.id)} onChange={()=>toggle(setConsent,x.id)}/>{x.label}</label>)}
 <button disabled={busy} onClick={()=>send({type:'tractor-orders',attach:options.filter(o=>!o.link&&chosen[o.sourceId+':'+o.beamId]).map(o=>({sourceId:o.sourceId,beamId:o.beamId,targetId:chosen[o.sourceId+':'+o.beamId]})),release,consent})}>Commit Tractor Orders</button></section>;
}
