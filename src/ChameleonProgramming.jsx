import React,{useState} from 'react';
// This panel receives only the authenticated owner's programming orders. Never
// derive available disguises or real identities from another player's fleet.
function ProgrammingOrder({order,busy,onSave}){
 const [disguise,setDisguise]=useState(order.disguiseHullId??''),[preferences,setPreferences]=useState(order.preferences??[]);
 const options=[...order.systems,...['forward','aft','port','starboard','primary'].map(id=>({id,label:id[0].toUpperCase()+id.slice(1)}))].filter((s,i,a)=>a.findIndex(x=>x.id===s.id)===i);
 const move=(index,offset)=>setPreferences(old=>{const next=[...old],j=index+offset;if(j>=0&&j<next.length)[next[index],next[j]]=[next[j],next[index]];return next;});
 const [system,setSystem]=useState('');
 return <fieldset disabled={busy}><legend>{order.name}</legend>
 <label>Apparent Vessel<select aria-label={'Apparent vessel for '+order.name} value={disguise} onChange={e=>setDisguise(e.target.value)}><option value="">No Disguise</option>{order.options.map(h=><option key={h.id} value={h.id}>{h.name} · {h.faction}</option>)}</select></label>
 <p>Optional Private Damage-Location Preferences (First Choice At Top)</p>
 <ol>{preferences.map((id,i)=><li key={id}>{options.find(s=>s.id===id)?.label??id} <button type="button" disabled={i===0} onClick={()=>move(i,-1)}>Up</button> <button type="button" disabled={i===preferences.length-1} onClick={()=>move(i,1)}>Down</button> <button type="button" onClick={()=>setPreferences(old=>old.filter(x=>x!==id))}>Remove</button></li>)}</ol>
 <label>Add Preference<select value={system} onChange={e=>setSystem(e.target.value)}><option value="">Select System Or Section</option>{options.filter(s=>!preferences.includes(s.id)).map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
 <button type="button" disabled={!system||preferences.includes(system)} onClick={()=>{setPreferences(old=>[...old,system]);setSystem('');}}>Add Preference</button>
 <button type="button" onClick={()=>onSave({shipId:order.shipId,disguiseHullId:disguise||null,preferences})}>{order.programmed?'Update Private Programme':'Save Private Programme'}</button>
 </fieldset>;
}
export default function ChameleonProgramming({orders,busy,onSave}){
 return <section className="panel" aria-label="Private Fleet Programming"><h2>Private Fleet Programming</h2><p>Pre-Battle Orders Are Visible Only To Their Owner. Programme Each Chameleon-Equipped Vessel Before Starting A Private Battle.</p>
 {orders.length?orders.map(o=><ProgrammingOrder key={o.shipId+':'+JSON.stringify([o.programmed,o.disguiseHullId,o.preferences])} order={o} busy={busy} onSave={onSave}/>):<p>No Private Programming Orders For Your Fleet.</p>}
 </section>;
}
