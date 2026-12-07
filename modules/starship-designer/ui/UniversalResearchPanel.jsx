import React,{useMemo,useState} from 'react';
import {researchReferences,quoteResearchReference,quoteResearchDraft} from '../valuation/universal-research.mjs';
const cp=v=>Number.isFinite(v)?v.toLocaleString('en-GB',{maximumFractionDigits:1})+' CP':'Unavailable';
function Result({quote}){
 return <div><strong>{cp(quote.combatPoints)}</strong><p>{quote.status==='recorded-reference'?'Recorded Research Anchor':quote.status==='provisional'?'Provisional Hardware Estimate':'No Supported Estimate'}</p>{quote.empiricalErrorRange&&<p>Empirical Error Range: {cp(quote.empiricalErrorRange[0])} – {cp(quote.empiricalErrorRange[1])}</p>}{quote.reasons?.map((r,i)=><p key={i} className="hint">{r}</p>)}{quote.warnings?.map((r,i)=><p key={i} className="hint">{r}</p>)}</div>;
}
export default function UniversalResearchPanel({draft,material}){
 const refs=useMemo(researchReferences,[]),[race,setRace]=useState('C'),[id,setId]=useState('centauri-primus-v3-2e-sf'),[form,setForm]=useState('baseline'),[open,setOpen]=useState(false);
 const reference=useMemo(()=>open?quoteResearchReference(id,form):null,[id,form,open]),comparison=useMemo(()=>open?quoteResearchDraft(draft,material,form):null,[draft,material,form,open]);
 return <details onToggle={e=>setOpen(e.currentTarget.open)}><summary>Universal Research Valuation (Optional)</summary><p className="hint">Separate Experimental Hardware Comparison. Does Not Change The Live Valuation, Saved Quote, Combat Approval Or Fleet Budget. Enhancements And Purchased Craft Excluded.</p>
 <label className="sd-field">Research Model<select value={form} onChange={e=>setForm(e.target.value)}><option value="baseline">Phase 3 Universal Baseline (Recommended)</option><option value="candidate">Stage 5 Candidate</option></select></label>
 <h3>Current Draft Comparison</h3>{comparison&&<Result quote={comparison}/>}<p className="hint">Initial Integration: Unchanged Reference And Single-Array Sensor Rating Edits Only. Refits Always Use The Dedicated Anchored Refit Formula.</p>
 <h3>Three-Race Reference Browser</h3><label className="sd-field">Research Race<select value={race} onChange={e=>{setRace(e.target.value);setId(refs.find(r=>r.race===e.target.value).id)}}><option value="C">Centauri</option><option value="M">Minbari</option><option value="N">Narn</option></select></label>
 <label className="sd-field">Research Reference<select value={id} onChange={e=>setId(e.target.value)}>{refs.filter(r=>r.race===race).map(r=><option value={r.id} key={r.id}>{r.name} · {r.recordedCP} CP</option>)}</select></label>
 <p>Recorded Research CP: {cp(refs.find(r=>r.id===id)?.recordedCP)}</p><p className="hint">{refs.find(r=>r.id===id)?.sourceStatus}</p>{reference&&<Result quote={reference}/>}
 <p className="hint">A Reference Browser Is Not A New Racial Construction Or Activation Approval. Empirical Ranges Are Not Guaranteed Prediction Intervals.</p></details>;
}
