import React,{useState} from 'react';
export default function GravityNetActions({detail,userId,send,busy}){
 const [targets,setTargets]=useState({}),g=detail.gravityNet,p=g?.pending,key=m=>JSON.stringify([m.sourceId,m.mountId]);
 if(!detail.needsAction)return <section className="panel"><h2>Weapon-Based Movement</h2><p>Waiting For Opponent.</p></section>;
 if(g?.stage==='orders')return <section className="panel"><h2>Gravity Net Orders</h2><p>Choose an eligible friendly or enemy target, or leave the weapon unused. Gravity Nets cause displacement, not damage.</p>{g.options.map(m=><label key={key(m)}>{m.sourceLabel} · Gravity Net {m.mountNumber??m.mountId}<select value={targets[key(m)]??''} onChange={e=>setTargets(old=>({...old,[key(m)]:e.target.value}))}><option value="">Do Not Fire</option>{m.targets.map(t=><option key={t.id} value={t.id}>{t.label} ({t.ownerId===userId?'Friendly':'Enemy'}) · {t.q}, {t.r}</option>)}</select></label>)}<button disabled={busy} onClick={()=>send({type:'gravity-net-orders',orders:g.options.filter(m=>targets[key(m)]).map(m=>({sourceId:m.sourceId,mountId:m.mountId,targetId:targets[key(m)]}))})}>Commit Gravity Net Orders</button></section>;
 if(!p)return <section className="panel"><h2>Gravity Net Resolution</h2><p>Waiting For Required Decision.</p></section>;
 if(p.kind==='destination')return <Destination key={p.targetId+':'+p.actorId} p={p} send={send} busy={busy}/>;
 return <section className="panel"><h2>Gravity Net Defence</h2><p>Select {p.kind==='aspect'?'the incoming aspect':'the covering shield'}.</p>{p.choices.map(c=><button key={c} disabled={busy} onClick={()=>send({type:'gravity-net-'+p.kind,choice:c})}>{c}</button>)}</section>;
}
function Destination({p,send,busy}){
 const [selected,setSelected]=useState('0'),choice=p.choices[Number(selected)]??p.choices[0];
 return <section className="panel"><h2>Gravity Net Displacement</h2><p>{p.targetLabel} · D6: {p.roll} · Maximum {p.distance} Hexes. Choose a legal destination; facing and speed remain unchanged.</p><label>Destination Hex<select value={selected} onChange={e=>setSelected(e.target.value)}>{p.choices.map((c,i)=><option key={c.q+':'+c.r} value={i}>{c.q}, {c.r}{i===0?' (Remain In Place)':''}</option>)}</select></label><button disabled={busy||!choice} onClick={()=>send({type:'gravity-net-destination',q:choice.q,r:choice.r})}>Commit Destination</button></section>;
}
