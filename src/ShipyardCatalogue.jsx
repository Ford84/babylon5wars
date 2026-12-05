import React,{useEffect,useRef,useState} from 'react';
const cp=v=>Number.isFinite(v)?v.toLocaleString('en-GB',{maximumFractionDigits:2})+' CP':'Not established';
const title=s=>String(s??'').replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase());
function download(snapshot,name){const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export default function ShipyardCatalogue({api,draft,link,modelId,onModel,onOpen,onSaved,onDetach}){
 const [entries,setEntries]=useState([]),[models,setModels]=useState([]),[history,setHistory]=useState(null),[snapshot,setSnapshot]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
 const alive=useRef(false);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 const refresh=async()=>{const [list,options]=await Promise.all([api('/shipyard'),api('/shipyard/models')]);if(alive.current){setEntries(list);setModels(options)}};
 useEffect(()=>{refresh().catch(e=>{if(alive.current)setError(e.message)});},[api]);
 const action=async(fn)=>{if(busy)return;setBusy(true);setError('');setNotice('');try{await fn()}catch(e){if(alive.current)setError(e.message)}finally{if(alive.current)setBusy(false)}};
 const view=async(id,revision,open=false)=>{
  const record=await api('/shipyard/'+id+(revision?'/revisions/'+revision:''));
  if(!alive.current)return;
  setSnapshot(record);if(open){onOpen(record);setNotice('Design Opened. Save As New Revision To Retain The Earlier Record.');}
 };
 const save=revision=>action(async()=>{
  const captured=structuredClone(draft),payload={draft:captured,modelId};
  if(revision&&!link)throw Error('Open a saved design first');
  const response=await api(revision?'/shipyard/'+link.id+'/revisions':'/shipyard','POST',revision?{...payload,expectedRevision:link.latestRevision}:payload);
  if(!alive.current)return;
  onSaved(response);setSnapshot(response);setNotice('Saved Revision '+response.record.revision+' To Your Account.');
  await refresh();
  if(alive.current)setHistory(await api('/shipyard/'+response.record.id+'/revisions'));
 });
 return <section className="panel sd-catalogue" aria-label="Personal Shipyard Catalogue">
  <div className="sectionhead"><div><h3>Personal Shipyard Catalogue</h3><p>Private Account Storage · Immutable Design Revisions · Not Available For Battle</p></div><button className="secondary" disabled={busy} onClick={()=>action(refresh)}>Refresh Catalogue</button></div>
  <div className="sd-eng-budget">
   <h3>Current Design</h3><p>{draft.name}</p>
   <p>{link?'Opened Revision '+link.revision+' · Latest Known Revision '+link.latestRevision:'Unsaved Server Design'}</p>
   <label className="sd-field">Assigned 3D Model<select aria-label="Assigned 3D Model" value={modelId??''} onChange={e=>onModel(e.target.value||null)}><option value="">No Model Assigned</option>{models.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
   <div className="sd-actions"><button disabled={busy} onClick={()=>save(false)}>Save As New Design</button><button disabled={busy||!link} onClick={()=>save(true)}>Save New Revision</button>{link&&<button className="secondary" disabled={busy} onClick={onDetach}>Detach From Saved Design</button>}</div>
   <p className="hint">Saving Creates A New Immutable Snapshot. Opening A Historical Revision Does Not Replace Later Revisions. Model Selection References Existing Assets Only.</p>
  </div>
  {error&&<p role="alert" className="error">{error}</p>}{notice&&<p role="status">{notice}</p>}
  <h3>Saved Designs ({entries.length} / 50)</h3>
  {!entries.length&&<p>No Saved Designs.</p>}
  {entries.map(e=><div className="sd-section" key={e.id}><strong>{e.name}</strong><p>Revision {e.revision} · {title(e.reviewState)} · {e.createdAt}</p><div className="sd-actions"><button disabled={busy} onClick={()=>{if(window.confirm('Open this saved design and replace the current working draft?'))action(()=>view(e.id,null,true))}}>Open Latest Design</button><button className="secondary" disabled={busy} onClick={()=>action(async()=>{const h=await api('/shipyard/'+e.id+'/revisions');if(alive.current)setHistory(h)})}>Revision History</button></div></div>)}
  {history&&<section className="sd-section" aria-label="Design Revision History"><h3>Revision History</h3>{history.revisions.map(e=><div className="sd-line" key={e.revision}><span>{e.name} · Revision {e.revision} · {title(e.reviewState)}</span><div><button className="secondary" disabled={busy} onClick={()=>action(()=>view(e.id,e.revision))}>Inspect Revision {e.revision}</button><button disabled={busy} onClick={()=>{if(window.confirm('Open this historical revision as the working draft?'))action(()=>view(e.id,e.revision,true))}}>Open Revision {e.revision}</button></div></div>)}</section>}
  {snapshot&&<section className="sd-section" aria-label="Stored Revision Report"><h3>Stored Revision Report</h3><p>{snapshot.record.name} · Revision {snapshot.record.revision}</p><p>Valuation: {cp(snapshot.snapshot.valuation.totalCP??snapshot.snapshot.valuation.subtotalCP)} · {title(snapshot.snapshot.valuation.status)}</p><p>Engineering: {snapshot.snapshot.engineering.counts.blocked} Blockers · {snapshot.snapshot.engineering.counts.review} Require Review</p><p>Stored Damage Tracks: {snapshot.snapshot.geometry.systems.length} · Model: {snapshot.record.modelId??'None'}</p><button className="secondary" onClick={()=>download(snapshot.snapshot,'shipyard-revision-'+snapshot.record.revision+'.json')}>Export Stored Revision</button></section>}
  <p className="hint">Catalogue Records Are Experimental. A Saved Revision Is Not A Registered Hull Or An Engineering Approval.</p>
 </section>;
}
