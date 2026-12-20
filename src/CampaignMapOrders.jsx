import React,{useState} from 'react';
import {where,titleCase,mapMarks,adjacentHexes,missionsFor,targetsFor,orderFromFleet,fleetOrders,sameOrders} from './campaign-ui.mjs';
const same=(l,s,h)=>l?.kind==='system'&&l.systemId===s&&l.hexId===h;
export function StrategicMap({view,systemId,setSystem,hex,setHex}){
 const systems=view.systems,system=systems.find(x=>x.id===systemId)??systems[0];
 const point=i=>[160+110*Math.cos(2*Math.PI*i/systems.length-Math.PI/2),130+95*Math.sin(2*Math.PI*i/systems.length-Math.PI/2)];
 const positions=Object.fromEntries(systems.map((s,i)=>[s.id,point(i)]));
 const xy=h=>[30+30*h.q,32+34.64*(h.r+h.q/2)];
 const selected=system.hexes.find(h=>h.id===hex);
 const marks=selected?mapMarks(view,system.id,selected.id):null;
 const W=Math.max(...system.hexes.map(h=>xy(h)[0]))+30,H=Math.max(...system.hexes.map(h=>xy(h)[1]))+30;
 return <section className="panel campaign-map"><h2>Strategic Map</h2>
 <svg className="campaign-overview" viewBox="0 0 320 260" role="group" aria-label="Star System Overview">
 {view.routes.map(r=>{const a=positions[r.from],b=positions[r.to];return <g key={r.id}><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}/><text x={(a[0]+b[0])/2+8} y={(a[1]+b[1])/2-5}>{r.pulses}p</text></g>})}
 {systems.map(s=>{const [x,y]=positions[s.id];const choose=()=>{setSystem(s.id);setHex('');};return <g key={s.id} role="button" tabIndex={0} aria-label={'Select System '+s.name} aria-pressed={system.id===s.id} onClick={choose} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}}}><circle cx={x} cy={y} r="14" className={system.id===s.id?'selected':''}/><text x={x} y={y+29} textAnchor="middle">{s.name}</text></g>})}
 </svg>
 <label>System <select value={system.id} onChange={e=>{setSystem(e.target.value);setHex('');}}>{systems.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
 <div className="campaign-map-scroll"><svg style={{minWidth:Math.min(W,500)}} viewBox={'0 0 '+W+' '+H} role="group" aria-label={system.name+' Hex Map'}>
 {system.hexes.map(h=>{const [x,y]=xy(h),m=mapMarks(view,system.id,h.id),choose=()=>setHex(h.id);return <g key={h.id} transform={'translate('+x+' '+y+')'} role="button" tabIndex={0} aria-label={h.id+'; '+m.own.length+' friendly fleets; '+m.contacts.length+' reports; '+m.visible.length+' visible opposing fleets'} aria-pressed={hex===h.id} onClick={choose} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}}}><polygon className={hex===h.id?'selected':''} points="20,0 10,17.32 -10,17.32 -20,0 -10,-17.32 10,-17.32"/><text y="-5" textAnchor="middle" className="hex-label">{h.q},{h.r}</text>{m.facilities.length>0&&<rect x="-13" y="1" width="7" height="7" fill="#d5bd77"/>}{m.objectives.length>0&&<path d="M0 1L5 7L0 13L-5 7Z" fill="#d5bd77"/>}{m.own.length>0&&<text x="-8" y="12" className="friendly">{m.own.length}</text>}{(m.visible.length>0||m.contacts.length>0)&&<text x="8" y="12" className={m.visible.length||m.contacts.some(c=>c.confirmed)?'contact':'stale'}>{m.visible.length||'?'}</text>}</g>})}
 </svg></div>
 <p className="hint"><span className="friendly">Blue: Friendly</span> · <span className="contact">Red: Opposing / Confirmed Contact</span> · <span className="stale">Grey: Last Known</span> · Gold: Facility / Objective</p>
 <label>Inspect Hex <select value={hex} onChange={e=>setHex(e.target.value)}><option value="">Choose Hex</option>{system.hexes.map(h=><option key={h.id}>{h.id}</option>)}</select></label>
 {marks&&<div className="campaign-inspection"><h3>{selected.id}</h3>{marks.own.map(f=><p key={f.id}>Friendly: {f.id}</p>)}{marks.visible.map(f=><p key={f.id}>Opposing: {f.id} · {f.composition?.length??'Unknown'} Units</p>)}{marks.contacts.map(c=><p key={c.id}>{c.confirmed?'Confirmed':'Last Known'}: {c.types?.join(', ')||'Unknown'} · Pulse {c.lastSeen}</p>)}{marks.facilities.map(f=><p key={f.id}>{f.id} · {titleCase(f.slot)} · {f.supply?'Supply · ':''}Repair {f.repairCapacity} / Production {f.productionCapacity}</p>)}{marks.objectives.map(o=><p key={o.slot}>{titleCase(o.slot)} Objective</p>)}</div>}
 {view.taskForces.filter(f=>f.location.kind==='transit').map(f=><p key={f.id}>{f.id} · {where(f.location)}</p>)}
 </section>;
}
function FleetOrder({view,f,order,setOrder,disabled}){
 const system=view.systems.find(s=>s.id===f.location.systemId),missions=missionsFor(view,f),mission=order.mission;
 const routes=view.routes.filter(r=>[r.from,r.to].includes(f.location.systemId));
 const route=routes.find(r=>r.id===order.jump?.routeId),destination=route&&view.systems.find(s=>s.id===(route.from===system?.id?route.to:route.from));
 const pursuit=['intercept','shadow'].includes(mission),canJump=!f.stationaryOnly&&!f.fighterOnly&&!f.retreat&&!f.towLossId&&['combat','convoy'].includes(mission)&&routes.length>0;
 const changeMission=mission=>setOrder({taskForceId:f.id,mission,path:[]});
 if(f.location.kind==='transit')return <div className="campaign-order"><h3>{f.id}</h3><p>{where(f.location)} · {titleCase(mission)}</p></div>;
 return <div className="campaign-order"><h3>{f.id}</h3><p>{where(f.location)}{f.retreat?' · Mandatory Retreat':''}{f.towLossId?' · Towing Derelict':''}</p>
 <label>Mission <select aria-label="Mission" disabled={disabled} value={mission} onChange={e=>changeMission(e.target.value)}>{missions.map(m=><option key={m} value={m}>{titleCase(m)}</option>)}</select></label>
 {pursuit?<label>Target <select aria-label="Target" disabled={disabled} value={order.targetId??''} onChange={e=>setOrder({...order,targetId:e.target.value||undefined})}><option value="">Choose Known Contact</option>{targetsFor(view,f).map(c=><option key={c.id} value={c.id}>{c.id} · {where(c.location)}{c.confirmed===false?' (Last Known)':''}</option>)}</select></label>:(mission==='ambush'||f.stationaryOnly)?<p>Hold Position</p>:<>
 {canJump&&<label>Jump Route <select aria-label="Jump Route" disabled={disabled} value={order.jump?.routeId??''} onChange={e=>setOrder({...order,path:[],jump:e.target.value?{routeId:e.target.value,destinationHexId:''}:undefined})}><option value="">Local Movement</option>{routes.map(r=><option key={r.id} value={r.id}>{r.from===system?.id?r.to:r.from} · {r.pulses} Pulses</option>)}</select></label>}
 {order.jump?<label>Arrival Hex <select aria-label="Arrival Hex" disabled={disabled} value={order.jump.destinationHexId} onChange={e=>setOrder({...order,jump:{...order.jump,destinationHexId:e.target.value}})}><option value="">Choose Arrival Hex</option>{destination?.hexes.map(h=><option key={h.id}>{h.id}</option>)}</select></label>:<>
 <label>First Step <select aria-label="First Step" disabled={disabled} value={order.path[0]??''} onChange={e=>setOrder({...order,path:e.target.value?[e.target.value]:[]})}><option value="">{f.retreat?'Choose Retreat Hex':'Hold'}</option>{adjacentHexes(system,f.location.hexId).map(h=><option key={h.id}>{h.id}</option>)}</select></label>
 {mission==='convoy'&&order.path[0]&&<label>Second Step <select aria-label="Second Step" disabled={disabled} value={order.path[1]??''} onChange={e=>setOrder({...order,path:[order.path[0],...(e.target.value?[e.target.value]:[])]})}><option value="">No Second Step</option>{adjacentHexes(system,order.path[0]).map(h=><option key={h.id}>{h.id}</option>)}</select></label>}
 </>}
 </>}
 </div>;
}
export function OrdersPanel({view,actions,send,busy}){
 const [drafts,setDrafts]=useState({});
 const orders=fleetOrders(view,drafts),saved=view.orders??[],ready=orders.length===saved.length&&sameOrders(orders,saved);
 const disabled=busy||!actions.orders;
 return <section className="panel"><h2>Fleet Orders · Pulse {view.pulse+1}</h2>
 <p>{view.movement?.locked?.length??0}/{view.participants.length} Players Locked · {actions.locked?'Your Orders Are Locked':'Submit All Orders Before Locking'}</p>
 {!view.taskForces.length&&<p>No Operational Fleets. You Can Still Lock An Empty Order Set.</p>}
 {view.taskForces.map(f=><FleetOrder key={f.id} view={view} f={f} order={orders.find(o=>o.taskForceId===f.id)??orderFromFleet(f)} disabled={disabled} setOrder={o=>setDrafts(old=>({...old,[f.id]:o}))}/>)}
 <button disabled={disabled} onClick={()=>send('movement',{type:'orders',pulse:view.pulse+1,orders})}>Save Fleet Orders</button>
 <button className="secondary" disabled={disabled} onClick={()=>setDrafts({})}>Restore Saved Orders</button>
 <button disabled={disabled||!ready} onClick={()=>{if(window.confirm('Lock your orders for this pulse? They cannot be changed once locked.'))send('movement',{type:'lock-orders',pulse:view.pulse+1});}}>Lock Orders</button>
 <p className="hint">Complete Construction, Repair And Supply Commands Before Saving Orders. Server Validates All Fleet Capabilities And Movement.</p>
 </section>;
}
export function EncountersPanel({view,send,busy,onBattle}){
 const active=(view.movement?.encounters??[]).filter(e=>!['declined','resolved'].includes(e.status));
 return <section className="panel"><h2>Encounters And Battles</h2>
 {view.status==='awaiting-battle'&&!active.length&&<p>Awaiting Other Encounters To Resolve.</p>}
 {active.map(e=><div key={e.id} className="campaign-order"><h3>{where(e.location)}</h3><p>{titleCase(e.status)} · Pulse {e.pulse}</p>{e.status==='pending'&&e.choice===null?<><button disabled={busy} onClick={()=>send('movement',{type:'encounter-decision',encounterId:e.id,choice:'fight'})}>Fight Encounter</button><button className="secondary" disabled={busy} onClick={()=>send('movement',{type:'encounter-decision',encounterId:e.id,choice:'decline'})}>Decline Combat</button></>:e.status==='pending'?<p>Waiting For Opponent's Decision.</p>:e.status==='battle-requested'?<button disabled={busy} onClick={()=>send('battle',{encounterId:e.id})}>Create / Retry Tactical Battle</button>:<><button disabled={busy} onClick={()=>onBattle(e.battleId)}>Open Tactical Battle</button><button className="secondary" disabled={busy} onClick={()=>send('aftermath',{encounterId:e.id})}>Apply Finished Battle Result</button></>}</div>)}
 {(view.battleLinks??[]).map(b=><div key={b.gameId} className="campaign-order"><p>Pulse {b.pulse} · {titleCase(b.status)}{b.status==='resolved'?' · '+(b.winner===null?'Draw':b.winner===view.participants.find(p=>p.role==='owner')?.id?'Alpha Won':'Beta Won'):''}</p><button className="secondary" disabled={busy} onClick={()=>onBattle(b.gameId)}>Open {b.status==='resolved'?'Archived':'Linked'} Battle</button></div>)}
 {!active.length&&!view.battleLinks?.length&&<p>No Encounters Recorded.</p>}
 </section>;
}
