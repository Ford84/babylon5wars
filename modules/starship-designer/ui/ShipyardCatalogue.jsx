import React,{useEffect,useRef,useState} from 'react';
import BalanceLaboratory from './BalanceLaboratory.jsx';
const cp=v=>Number.isFinite(v)?v.toLocaleString('en-GB',{maximumFractionDigits:2})+' CP':'Not established';
const title=s=>String(s??'').replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase());
function download(snapshot,name){const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export default function ShipyardCatalogue({api,draft,link,modelId,onModel,onOpen,onSaved,onDetach,onLaunch,features}){
 const [entries,setEntries]=useState([]),[models,setModels]=useState([]),[history,setHistory]=useState(null),[snapshot,setSnapshot]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
 const [approval,setApproval]=useState(null),[approvedCP,setApprovedCP]=useState(''),[reviewNote,setReviewNote]=useState(''),[confirmed,setConfirmed]=useState(false);
 const alive=useRef(false);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 useEffect(()=>{let active=true;setApproval(null);setConfirmed(false);setReviewNote('');setApprovedCP(snapshot?.snapshot?.draft?.fighters?.length||snapshot?.snapshot?.engineering?.power?.dedicatedWeaponPower?'':String(Math.round(snapshot?.snapshot?.valuation?.subtotalCP??0)||''));if(snapshot){api('/shipyard/'+snapshot.record.id+'/revisions/'+snapshot.record.revision+'/approval').then(v=>{if(active)setApproval(v)}).catch(e=>{if(active)setError(e.message)});}return()=>{active=false};},[api,snapshot]);
 const testPath=snapshot?'/shipyard/'+snapshot.record.id+'/revisions/'+snapshot.record.revision:null;
 const refresh=async()=>{const [list,options]=await Promise.all([api('/shipyard'),api('/shipyard/models'+(draft.raceId==='minbari'?'?race=minbari':''))]);if(alive.current){setEntries(list);setModels(options)}};
 useEffect(()=>{refresh().catch(e=>{if(alive.current)setError(e.message)});},[api,draft.raceId]);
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
  <div className="sectionhead"><div><h3>Personal Shipyard Catalogue</h3><p>Private Account Storage · Immutable Design Revisions · Experimental Solo-Test Approval</p></div><button className="secondary" disabled={busy} onClick={()=>action(refresh)}>Refresh Catalogue</button></div>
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
  {snapshot&&<section className="sd-section" aria-label="Stored Revision Report"><h3>Stored Revision Report</h3><p>{snapshot.record.name} · Revision {snapshot.record.revision}</p><p>Valuation: {cp(snapshot.snapshot.valuation.totalCP??snapshot.snapshot.valuation.subtotalCP)} · {title(snapshot.snapshot.valuation.status)}</p><p>Engineering: {snapshot.snapshot.engineering.counts.blocked} Blockers · {snapshot.snapshot.engineering.counts.review} Require Review</p><p>Stored Damage Tracks: {snapshot.snapshot.geometry.systems.length} · Model: {snapshot.record.modelId??'None'}</p><button className="secondary" onClick={()=>download(snapshot.snapshot,'shipyard-revision-'+snapshot.record.revision+'.json')}>Export Stored Revision</button>
   <h3>Experimental Solo Test</h3><p>Review This Exact Saved Revision. Expanded Tier Supports Conventional Weapon Installations, Reviewed Hit Charts, Existing Core/Thruster Ratings, Explicit Surplus, Selected Crew/Officer Enhancements, Advanced Defensive Targeting, Advanced Engine Module, Reviewed Aft Jump Drives And Single-Type Partial Fighter Complements. Dedicated Normal Weapon Supply Uses Explicit Experimental Mount Assignments; Other Unsupported Upgrades Remain Blocked. Enter Hull CP Including Approved Enhancements But Excluding Purchased Fighters.</p>
   {snapshot.snapshot.draft.raceId==='minbari'?<p>Minbari Custom Combat Approval Is Not Available.</p>:approval?.approvedForSoloTest?<><p>Approved For Private Solo Test · {cp(approval.combatPoints)}</p><p>{approval.reviewNote}</p>{approval.details?.specialist&&<p>Advanced Targeting: {approval.details.specialist.advancedDefensiveTargetingMounts.length} Mount(s) · Engine Module: {approval.details.specialist.engineModule?'Installed':'None'} · New Jump Drive: {approval.details.specialist.jumpInstalled?'Yes':'No'}{approval.details.specialist.fixedFighterComplement?' · Fixed Complement: '+approval.details.specialist.fixedFighterComplement.count+' Fighters':''}</p>}{approval.details?.power&&<p>Operational Surplus: {approval.details.power.operationalSurplus} (Before Crew) · Normal Load Change: {approval.details.power.loadDelta} · Dedicated Normal Weapon Supply: {approval.details.power.dedicatedWeaponPower??0} · General Load Change: {approval.details.power.generalLoadDelta??approval.details.power.loadDelta} · Fighter Purchase: {cp(approval.details.fighterCost)} · Total Duel Cost: {cp(approval.details.duelTotalCP)}</p>}{features?.experimentalBattles&&<button disabled={busy} onClick={()=>{if(window.confirm('Create a private solo battle against the reference hull using this exact revision?'))action(async()=>{const g=await api(testPath+'/solo-test','POST',{confirmed:true});if(alive.current)onLaunch(g.gameId)})}}>Create Experimental Solo Test</button>}{features?.balanceLaboratory&&<BalanceLaboratory key={testPath} {...{api,testPath}}/>}</>:features?.experimentalBattles?<><label className="sd-field">Experimental CP<input type="number" min="1" max="10000" value={approvedCP} onChange={e=>setApprovedCP(e.target.value)}/></label><label className="sd-field">Review Rationale<textarea value={reviewNote} maxLength={1000} onChange={e=>setReviewNote(e.target.value)}/></label><label className="sd-check"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I Have Reviewed This Saved Configuration, Its Cost And Engineering Report For Private Experimental Testing Only</label><button disabled={busy||!approval||!confirmed||reviewNote.trim().length<12||!Number.isSafeInteger(Number(approvedCP))||Number(approvedCP)<1||Number(approvedCP)>10000} onClick={()=>action(async()=>{const v=await api(testPath+'/approval','POST',{confirmed:true,combatPoints:Number(approvedCP),reviewNote});if(alive.current){setApproval(v);setNotice('Exact Revision Approved For Experimental Testing.')}})}>Approve Revision For Solo Test</button></>:<p>New Experimental Battle Approvals Are Disabled.</p>}
  </section>}
  <p className="hint">Catalogue Records Are Experimental. A Saved Revision Is Not A Registered Hull Or An Engineering Approval.</p>
 </section>;
}
