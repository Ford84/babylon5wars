import React,{useState} from 'react';
// The server returns only the current player's legal launcher/target options.
export default function BallisticActions({detail,userId,send,busy}){
 const options=detail.ballisticOptions??[],ships=[...new Map(options.map(o=>[o.shipId,o.shipLabel])).entries()];
 const [selected,setSelected]=useState(''),[quantities,setQuantities]=useState({}),[modes,setModes]=useState({}),[hexes,setHexes]=useState({}),[navigatorTargets,setNavigatorTargets]=useState({});
 const shipId=ships.some(([id])=>id===selected)?selected:ships[0]?.[0];
 const mounts=options.filter(o=>o.shipId===shipId);
 const key=(m,t)=>JSON.stringify([shipId,m.mountId,t.id]);
 const count=(m,t)=>quantities[key(m,t)]??0;
 const spent=m=>m.targets.reduce((n,t)=>n+count(m,t),0);
 const invalid=mounts.some(m=>spent(m)>m.stored);
 const mineKey=m=>JSON.stringify([shipId,m.mountId]);
 const navTarget=m=>m.targets.some(t=>t.id===navigatorTargets[mineKey(m)]&&count(m,t)>0)?navigatorTargets[mineKey(m)]:null;
 const orders=()=>mounts.map(m=>({mountId:m.mountId,...(m.navigatorAvailable&&navTarget(m)?{navigatorTargetId:navTarget(m)}:{}),...(m.proximity&&hexes[mineKey(m)]?{targetHex:hexes[mineKey(m)]}:{}),salvos:m.targets.filter(t=>count(m,t)>0).map(t=>({targetId:t.id,count:count(m,t),mode:m.independent?'normal':count(m,t)>1?(t.kind==='fighter-flight'?modes[key(m,t)]??'normal':'saturation'):'normal'}))}));
 if(!detail.needsAction||!ships.length)return <section className="panel"><h2>Ballistic Weapon Launch</h2><p>Waiting For Remaining Launch Orders.</p></section>;
 return <section className="panel battle-actions" id="battle-actions"><h2>Ballistic Weapon Launch</h2>
 <p>Launch before movement. Unused ammunition remains stored. Fighter missiles and torpedoes resolve individually; eligible ship launchers can use saturation attacks. Orders are revealed together.</p>
 {ships.length>1&&<label>Acting Ship<select value={shipId} onChange={e=>setSelected(e.target.value)}>{ships.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>}
 {mounts.map(m=><article className="weapon-datacard" key={m.mountId}><h3>{m.name}</h3><p>{m.stored} Of {m.capacity} {m.independent?'Available This Turn':'Charged'} · {spent(m)} Selected</p>{m.proximity&&<label>Secret Target Hex<select disabled={busy} value={hexes[mineKey(m)]?JSON.stringify(hexes[mineKey(m)]):''} onChange={e=>setHexes(old=>({...old,[mineKey(m)]:e.target.value?JSON.parse(e.target.value):null}))}><option value="">Hold Fire</option>{(m.hexTargets??[]).map(h=><option key={h.q+','+h.r} value={JSON.stringify(h)}>Q {h.q} · R {h.r}</option>)}</select></label>}{m.navigatorAvailable&&<label>{m.tailGunnerAvailable?'Tail Gunner Guidance (Disables Tail Gun)':'Navigator Guidance Target'}<select value={navTarget(m)??''} disabled={busy} onChange={e=>setNavigatorTargets(old=>({...old,[mineKey(m)]:e.target.value}))}><option value="">Normal Pilot Guidance</option>{m.targets.filter(t=>count(m,t)>0).map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>}{m.targets.map(t=><div key={t.id}><label>{t.label} · {t.distance}/{t.limit} Hexes<select value={count(m,t)} disabled={busy} onChange={e=>setQuantities(old=>({...old,[key(m,t)]:Number(e.target.value)}))}>{Array.from({length:Math.max(count(m,t),m.stored-spent(m)+count(m,t))+1},(_,n)=><option key={n} value={n}>{n===0?'Hold Fire':n+(m.independent?' Shot'+(n===1?'':'s'):' Torpedo'+(n===1?'':'es'))}</option>)}</select></label>{!m.independent&&t.kind==='fighter-flight'&&count(m,t)>1&&<label>Attack Mode<select value={modes[key(m,t)]??'normal'} onChange={e=>setModes(old=>({...old,[key(m,t)]:e.target.value}))}><option value="normal">Spread — Different Fighters</option><option value="saturation">Saturation — One Attack Roll</option></select></label>}</div>)}</article>)}
 <button disabled={busy||invalid} onClick={()=>send({type:'ballistic-launch',shipId,orders:orders()})}>Lock Launch Orders</button></section>;
}
