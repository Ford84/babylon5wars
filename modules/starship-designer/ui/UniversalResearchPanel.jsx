import React,{useMemo,useState} from 'react';
import {researchReferences,quoteResearchReference,quoteResearchDraft,researchStudyOptions,quoteResearchStudy,specialistStudyOptions,quoteSpecialistStudy,researchTechnologyProfile} from '../valuation/universal-research.mjs';
const cp=v=>Number.isFinite(v)?v.toLocaleString('en-GB',{maximumFractionDigits:1})+' CP':'Unavailable';
function Result({quote}){
 return <div><strong>{cp(quote.combatPoints)}</strong><p>{quote.status==='recorded-reference'?'Recorded Research Anchor':quote.status==='provisional'?'Provisional Hardware Estimate':'No Supported Estimate'}</p>{quote.empiricalErrorRange&&<p>Empirical Error Range: {cp(quote.empiricalErrorRange[0])} – {cp(quote.empiricalErrorRange[1])}</p>}{quote.reasons?.map((r,i)=><p key={i} className="hint">{r}</p>)}{quote.warnings?.map((r,i)=><p key={i} className="hint">{r}</p>)}</div>;
}
function ResearchStudy({id,form,open}){
 const options=useMemo(()=>open?researchStudyOptions(id):null,[id,open]),[ops,setOps]=useState([]),[kind,setKind]=useState('edit-system'),[choice,setChoice]=useState(''),[value,setValue]=useState(''),[donor,setDonor]=useState(''),[mode,setMode]=useState('refit');
 const fields=options?.systems??[],mounts=options?.mounts??[],field=fields.find(s=>s.id+'|'+s.field===choice),mount=mounts.find(m=>m.id===choice),donors=options?.replacements?.[choice]??[],d=donors.find(r=>r.id===donor);
 const q=useMemo(()=>open?quoteResearchStudy(id,ops,{mode,form}):null,[id,ops,mode,form,open]);
 const v=Number(value),valid=kind==='edit-system'?!!field&&value!==''&&Number.isInteger(v)&&v>=field.min&&v<=field.max:kind==='replace-mount'?!!mount&&!!d:!!mount;
 const add=()=>{if(!valid||ops.length>=30)return;const op=kind==='edit-system'?{type:kind,id:field.id,field:field.field,value:v}:kind==='replace-mount'?{type:kind,id:mount.id,donorId:d.donorId,donorMountId:d.mountId}:{type:kind,id:mount.id};
 setOps(xs=>[...xs.filter(x=>!(x.id===op.id&&(op.type==='edit-system'?x.field===op.field:x.type!=='edit-system'))),op]);};
 return <section aria-label="Three-Race Hardware Study"><h3>Three-Race Hardware Study</h3><p className="hint">Isolated Research Design, Not A Saved Or Playable Hull. Select A Reference Above. Same-Race And Same-Class Weapon Donors Only; Existing Section And Exact Arc Must Match.</p>
 {options?.error?<p>{options.error}</p>:<>
 <label className="sd-field">Study Quote Method<select value={mode} onChange={e=>setMode(e.target.value)}><option value="refit">Anchored Refit</option><option value="new-hull">Whole-Hull Estimate</option></select></label>
 <label className="sd-field">Study Modification<select value={kind} onChange={e=>{setKind(e.target.value);setChoice('');setValue('');setDonor('')}}><option value="edit-system">Sensor, Engine Or Structure</option><option value="remove-mount">Remove Conventional Weapon</option><option value="replace-mount">Replace Conventional Weapon</option></select></label>
 <label className="sd-field">Study Target<select value={choice} onChange={e=>{setChoice(e.target.value);setDonor('');setValue(String(fields.find(s=>s.id+'|'+s.field===e.target.value)?.value??''))}}><option value="">Choose Target</option>{kind==='edit-system'?fields.map(s=><option key={s.id+'|'+s.field} value={s.id+'|'+s.field}>{s.label} ({s.value})</option>):mounts.map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
 {kind==='edit-system'&&field&&<label className="sd-field">Study Value<input type="number" step="1" min={field.min} max={field.max} value={value} onChange={e=>setValue(e.target.value)}/></label>}
 {kind==='replace-mount'&&mount&&<label className="sd-field">Study Donor<select value={donor} onChange={e=>setDonor(e.target.value)}><option value="">Choose Compatible Donor</option>{donors.map(d=><option key={d.id} value={d.id}>{d.label}</option>)}</select></label>}
 <div className="sd-actions"><button className="secondary" disabled={!valid||ops.length>=30} onClick={add}>Apply Study Edit</button><button className="secondary" disabled={!ops.length} onClick={()=>setOps(xs=>xs.slice(0,-1))}>Undo Study Edit</button><button className="secondary" disabled={!ops.length} onClick={()=>setOps([])}>Reset Study</button></div>
 {ops.map((o,i)=><p key={i}>{o.type.replaceAll('-',' ')} · {o.id}{o.field?' · '+o.field+' = '+o.value:o.donorId?' · '+o.donorId:''}</p>)}
 {q&&<><Result quote={q}/>{Number.isFinite(q.deltaCP)&&<p>Estimated Hardware Change: {cp(q.deltaCP)}</p>}{Number.isFinite(q.nominalSparePower)&&<p>Nominal Spare Power: {q.nominalSparePower} (Change {q.powerDelta})</p>}</>}
 </>}
 </section>;
}

function SpecialistStudy({id,race,open}){
 const o=useMemo(()=>open?specialistStudyOptions(id):null,[id,open]),profile=useMemo(()=>open?researchTechnologyProfile(race):null,[race,open]),[domain,setDomain]=useState('elint'),[key,setKey]=useState('');
 const options=(o?.options??[]).filter(x=>x.domain===domain),q=useMemo(()=>open&&key?quoteSpecialistStudy(id,key):null,[id,key,open]);
 const n=x=>Number.isFinite(x)?x.toLocaleString('en-GB',{maximumFractionDigits:3}):'—';
 const facts=o?.facts;
 return <details><summary>Specialist Technology Research</summary><section aria-label="Specialist Technology Study">
 <p className="hint">Source-Backed Sensitivities Only. A Complete Specialist Refit Price Is Not Established. These Studies Cannot Be Saved As Playable Designs.</p>
 {profile&&<p>{profile.referenceCount} Reconciled Race References · {profile.weaponIds.length} Weapon Types · {profile.classes.length} Hull Classes</p>}
 {facts&&<dl><dt>ELINT</dt><dd>{facts.elint?'Installed':'None'}</dd><dt>Gravitic Drive</dt><dd>{facts.gravitic?'Installed':'None'}</dd><dt>Jammers / Shields</dt><dd>{facts.jammers.length} / {facts.shields.length}</dd><dt>Adaptive Armour Pool</dt><dd>{facts.adaptiveArmour}</dd><dt>Fighter / Flyer / Assault Shuttle Capacity</dt><dd>{facts.hangar.fighters} / {facts.hangar.flyers} / {facts.hangar.assaultShuttles}</dd><dt>Specialist Weapon Mounts</dt><dd>{facts.weapons.length}</dd></dl>}
 <label className="sd-field">Specialist Domain<select value={domain} onChange={e=>{setDomain(e.target.value);setKey('')}}>{(o?.domains??[]).map(d=><option key={d.id} value={d.id}>{d.label}</option>)}</select></label>
 <p className="hint">{o?.domains?.find(x=>x.id===domain)?.limits}</p>
 <label className="sd-field">Specialist Comparison<select value={key} onChange={e=>setKey(e.target.value)}><option value="">Choose Comparison</option>{options.map(x=><option key={x.key} value={x.key}>{x.label}</option>)}</select></label>
 {o?.error&&<p>{o.error}</p>}{!options.length&&<p>No Compatible Source-Backed Comparison For This Hull.</p>}
 {q&&<><Result quote={q}/>{q.status==='specialist-sensitivity'&&<>
 <p><strong>No Total Refit Price</strong></p>{Number.isFinite(q.modelledSubsetDeltaCP)&&<p>Modelled Subset Change Only: {cp(q.modelledSubsetDeltaCP)}</p>}
 {q.donor&&<p>Source Donor: {q.donor.name}</p>}{Number.isFinite(q.nominalPowerChange)&&<p>Nominal Spare Power Change: {n(q.nominalPowerChange)}</p>}
 {q.observedChanges?.length>0&&<details><summary>Source Characteristic Changes ({q.observedChanges.length})</summary>{q.observedChanges.map(c=><div key={c.field}><strong>{c.field}</strong><p>Before: {JSON.stringify(c.before)}</p><p>After: {JSON.stringify(c.after)}</p></div>)}</details>}
 <details><summary>Feature Changes ({q.changes.length})</summary>{q.changes.map(c=><p key={c.feature}>{c.feature}: {n(c.before)} → {n(c.after)} · {c.withinFamilyCount} Varying Families{q.unsupportedFeatures.includes(c.feature)?' · Unpriced':''}</p>)}</details></>}</>}
 </section></details>;
}

export default function UniversalResearchPanel({draft}){
 const refs=useMemo(researchReferences,[]),[race,setRace]=useState(draft.raceId==='minbari'?'M':draft.raceId==='narn'?'N':'C'),[id,setId]=useState(refs.some(r=>r.id===draft.baseId)?draft.baseId:'centauri-primus-v3-2e-sf'),[form,setForm]=useState('baseline'),[open,setOpen]=useState(false);
 const reference=useMemo(()=>open?quoteResearchReference(id,form):null,[id,form,open]),comparison=useMemo(()=>open?quoteResearchDraft(draft,form):null,[draft,form,open]);
 return <details onToggle={e=>setOpen(e.currentTarget.open)}><summary>Universal Research Valuation (Optional)</summary><p className="hint">Separate Experimental Hardware Comparison. Does Not Change The Live Valuation, Saved Quote, Combat Approval Or Fleet Budget. Enhancements And Purchased Craft Excluded.</p>
 <label className="sd-field">Research Model<select value={form} onChange={e=>setForm(e.target.value)}><option value="baseline">Corrected Universal Baseline (Recommended)</option><option value="candidate">Corrected Stage 5 Candidate</option></select></label>
 <h3>Current Draft Comparison</h3>{comparison&&<Result quote={comparison}/>}<p className="hint">Supported Draft Edits: Single Sensor Or Engine Rating, Structure Boxes And Armour, Conventional Weapon Removal. Refits Always Use The Dedicated Anchored Refit Formula.</p>
 <h3>Three-Race Reference Browser</h3><label className="sd-field">Research Race<select value={race} onChange={e=>{setRace(e.target.value);setId(refs.find(r=>r.race===e.target.value).id)}}><option value="C">Centauri</option><option value="M">Minbari</option><option value="N">Narn</option></select></label>
 <label className="sd-field">Research Reference<select value={id} onChange={e=>setId(e.target.value)}>{refs.filter(r=>r.race===race).map(r=><option value={r.id} key={r.id}>{r.name} · {r.recordedCP} CP</option>)}</select></label>
 <p>Recorded Research CP: {cp(refs.find(r=>r.id===id)?.recordedCP)}</p><p className="hint">{refs.find(r=>r.id===id)?.sourceStatus}</p>{reference&&<Result quote={reference}/>}
 <ResearchStudy key={id} id={id} form={form} open={open}/><SpecialistStudy key={"specialist:"+id} id={id} race={race} open={open}/><p className="hint">A Reference Browser And Hardware Study Are Not Full Racial Construction Or Activation Approval. Empirical Ranges Are Not Guaranteed Prediction Intervals.</p></details>;
}
