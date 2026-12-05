import React,{useMemo,useState} from 'react';
import {buildCombatDraft,compileCombatDraft,assignHit,setDraftArc,resetDraftArc,previewArc} from '../shared/scs-combat-draft.mjs';
const pretty=s=>String(s??'').replaceAll('_',' ').replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase());
const angles=Array.from({length:12},(_,i)=>i*30),widths=[60,120,180,240,300,360];
const point=(a,r=78)=>[120+Math.sin(a*Math.PI/180)*r,120-Math.cos(a*Math.PI/180)*r];
function wedge(a,w){if(w===360)return '';const p=point(a),q=point(a+w);return 'M120 120 L'+p.join(' ')+' A78 78 0 '+(w>180?1:0)+' 1 '+q.join(' ')+' Z';}
function ArcDiagram({record,all=[]}){
 const arc=record?.arc,hexes=[];
 for(let q=-3;q<=3;q++)for(let r=-3;r<=3;r++){
  if(Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))>3)continue;
  const x=Math.sqrt(3)*(q+r/2),y=1.5*r,theta=Math.atan2(y,x)+Math.PI/3;
  const distance=Math.hypot(x,y)*14,cx=120+Math.sin(theta)*distance,cy=120-Math.cos(theta)*distance;
  const vertices=Array.from({length:6},(_,i)=>[cx+Math.cos(i*Math.PI/3)*13.8,cy+Math.sin(i*Math.PI/3)*13.8].join(',')).join(' ');
  const count=all.filter(a=>previewArc(a.arc,q,r)).length;
  hexes.push(<g key={q+':'+r}><polygon points={vertices} fill={q===0&&r===0?'#d8dce5':previewArc(arc,q,r)?'#496f91':count?'#263b56':'#14243b'} stroke="#6783a2" strokeWidth=".5"/>{count>0&&<text x={cx} y={cy+2.5} textAnchor="middle" fontSize="7" fill="#e7eef6">{count}</text>}</g>);
 }
 return <svg className="sd-arc-diagram" viewBox="0 0 240 240" aria-label="Firing arc and covered hex lanes">
  <rect width="240" height="240" rx="6" fill="#0a1525"/>{hexes}
  {arc&&(arc.coverageDegrees===360?<circle cx="120" cy="120" r="78" fill="#b19be2" fillOpacity=".17" stroke="#d5befd"/>:<path d={wedge(arc.start,arc.coverageDegrees)} fill="#b19be2" fillOpacity=".17" stroke="#d5befd" strokeWidth="1.4"/>)}
  <path d="M120 110 L114 126 L120 123 L126 126 Z" fill="#fff"/>
  <g fill="#d7e3ee" fontSize="10" textAnchor="middle"><text x="120" y="14">Bow · 0°</text><text x="120" y="232">Aft · 180°</text><text x="30" y="123">Port</text><text x="210" y="123">Stbd</text></g>
 </svg>;
}
export default function CombatScsDesigner({design,base,draft,onChange}){
 const combat=draft.combat??{},state=useMemo(()=>buildCombatDraft(design,base,combat),[design,base,combat]);
 const initial=state.arcs[0]?.arc;
 const [overlap,setOverlap]=useState(false),[mountId,setMount]=useState(''),[start,setStart]=useState(angles.includes(initial?.start)?initial.start:0),[width,setWidth]=useState(widths.includes(initial?.coverageDegrees)?initial.coverageDegrees:120),[section,setSection]=useState('forward'),[lo,setLo]=useState(1),[hi,setHi]=useState(1),[ids,setIds]=useState([]),[redirect,setRedirect]=useState(false),[notice,setNotice]=useState('');
 const record=state.arcs.find(a=>a.id===mountId)??state.arcs[0],chartSection=state.charts[section]?section:Object.keys(state.charts)[0],rolls=state.charts[chartSection]??[],systems=design.scs.systems.filter(s=>s.section===chartSection);
 const labels=new Map(design.scs.systems.map(s=>[s.id,s.displayName??pretty(s.id)]));
 const label=r=>r.primary?'Roll On Primary':r.ids?.length?r.ids.map(id=>labels.get(id)??id).join(' / '):'Unresolved: '+pretty(r.token??'No Assignment');
 const update=(fn)=>{try{onChange(fn());setNotice('Draft Updated.')}catch(e){setNotice(e.message);}};
 const selectMount=id=>{setMount(id);const a=state.arcs.find(a=>a.id===id)?.arc;if(a&&angles.includes(a.start)&&widths.includes(a.coverageDegrees)){setStart(a.start);setWidth(a.coverageDegrees);}};
 const chooseSection=s=>{setSection(s);setIds([]);setRedirect(false);};
 const applyRange=assignment=>update(()=>assignHit(combat,chartSection,lo,hi,assignment));
 function download(){
  const json=JSON.stringify(compileCombatDraft(state,base.id),null,2),url=URL.createObjectURL(new Blob([json],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download='scs-combat-draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <section className="panel sd-combat" aria-label="Firing Arcs And Hit Locations">
  <h3>Firing Arcs And Hit Locations</h3><p>Source Charts And Arcs Are Preserved Until Explicitly Changed. All Proposed Geometry And Damage Assignments Require Review.</p>
  <div className="sd-metrics"><span>{state.arcs.filter(a=>a.arc).length} / {state.arcs.length} Arcs Defined</span><span>{Object.keys(state.charts).length} D20 Charts</span><span>{state.issues.length} Coverage Issues</span></div>
  <h3>Weapon Firing Arcs</h3>
  {record?<><label className="sd-field">Weapon Mount<select aria-label="Weapon Mount" value={record.id} onChange={e=>selectMount(e.target.value)}>{state.arcs.map(a=><option key={a.id} value={a.id}>{a.mountNumber} · {pretty(a.weaponId)} · {pretty(a.section)}</option>)}</select></label>
   <label className="sd-check"><input type="checkbox" checked={overlap} onChange={e=>setOverlap(e.target.checked)}/> Show Overlapping Mount Coverage</label><ArcDiagram record={record} all={overlap?state.arcs:[]}/>{overlap&&<p className="hint">Numbers Indicate How Many Defined Mount Arcs Cover Each Hex, Before Power, Range Or Other Restrictions.</p>}
   <p>{record.arc?record.arc.start+'° → '+record.arc.end+'° · '+record.arc.coverageDegrees+'° Coverage':'No Defined Arc'} · {pretty(record.origin)}</p>
   <div className="sd-fields"><label className="sd-field">Arc Start<select aria-label="Arc Start" value={start} onChange={e=>setStart(Number(e.target.value))}>{angles.map(n=><option key={n} value={n}>{n}°</option>)}</select></label><label className="sd-field">Arc Width<select aria-label="Arc Width" value={width} onChange={e=>setWidth(Number(e.target.value))}>{widths.map(n=><option key={n} value={n}>{n}°</option>)}</select></label></div>
   <button onClick={()=>update(()=>setDraftArc(combat,record.id,start,width))}>Apply Draft Arc</button><button className="secondary" disabled={record.origin!=='draft'} onClick={()=>update(()=>resetDraftArc(combat,record.id))}>Restore Source Arc</button>
   <p className="hint">Clockwise From Bow. 60° Boundaries Use Hex Lanes. Intermediate 30° Starts Use The Existing Angular Test; Review The Proposed Arc. Highlighted Hexes Preview The Game's Arc Test, Not A Fire Order.</p></>:<p>No Weapon Mounts.</p>}
  <h3>Directional D20 Hit Charts</h3>
  <label className="sd-field">Hit Chart<select aria-label="Hit Chart" value={chartSection??''} onChange={e=>chooseSection(e.target.value)}>{Object.keys(state.charts).map(s=><option key={s} value={s}>{pretty(s)}</option>)}</select></label>
  {state.sideChoice.length>0&&<p>Reference Hull Uses Forward/Aft Choice For {state.sideChoice.map(pretty).join(' And ')} Attacks; No Separate Side Chart Invented.</p>}
  <div className="sd-hit-table">{rolls.map((r,i)=><button key={i} className="secondary sd-hit-row" aria-label={'Inspect Roll '+(i+1)} onClick={()=>{setLo(i+1);setHi(i+1);setIds((r.ids??[]).filter(id=>systems.some(s=>s.id===id)));setRedirect(!!r.primary);}}><strong>{i+1}</strong><span>{label(r)}</span><small>{pretty(r.origin)}</small></button>)}</div>
  <h3>Assign Dice Range</h3><div className="sd-fields">{[['First Roll',lo,setLo],['Last Roll',hi,setHi]].map(([l,v,set])=><label key={l} className="sd-field">{l}<select aria-label={l} value={v} onChange={e=>set(Number(e.target.value))}>{Array.from({length:20},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}</select></label>)}</div>
  {chartSection!=='primary'&&<label className="sd-check"><input type="checkbox" checked={redirect} onChange={e=>setRedirect(e.target.checked)}/> Roll On Primary Chart</label>}
  {!redirect&&<div className="sd-hit-targets">{systems.map(s=><label className="sd-check" key={s.id}><input type="checkbox" checked={ids.includes(s.id)} onChange={e=>setIds(old=>e.target.checked?[...old,s.id]:old.filter(id=>id!==s.id))}/>{labels.get(s.id)}</label>)}</div>}
  <div className="sd-actions"><button disabled={lo>hi||(!redirect&&!ids.length)} onClick={()=>applyRange(redirect?{primary:true}:{ids})}>Assign Hit Range</button><button className="secondary" disabled={lo>hi} onClick={()=>applyRange(null)}>Restore Source Range</button><button className="secondary" onClick={()=>update(()=>{const charts={...combat.charts};delete charts[chartSection];return {...combat,charts};})}>Restore Entire Chart</button></div>
  <p className="hint">Select Multiple Systems For A Defender Choice Group. Primary Redirects Require A Separate D20 Roll. Cross-Section Exceptions From Source Charts Are Retained, Not Generated.</p>
  {state.issues.length>0&&<details open><summary>Coverage Review ({state.issues.length})</summary>{state.issues.map((i,n)=><p key={n}>{pretty(i.code)} · {i.section?pretty(i.section)+' ':''}{i.roll??''} {i.id??i.token??''}</p>)}</details>}
  <button className="secondary" onClick={download}>Export Combat Draft JSON</button>
  {notice&&<p role="status">{notice}</p>}
  <p className="hint">Coverage Review Is Structural Only. Exports Remain Unapproved, Even With No Missing Rolls Or Arcs.</p>
 </section>;
}
