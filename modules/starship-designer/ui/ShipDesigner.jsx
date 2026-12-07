import {DESIGNER_VERSION} from '../version.mjs';
import React,{useMemo,useState,useRef} from 'react';
import UniversalResearchPanel from './UniversalResearchPanel.jsx';
import {designerBases,weaponTemplates,systemTemplates,newDraft,materialiseDraft,quoteDraft,parseDraft,reconcileDraftLayout} from '../design/ship-designer.mjs';
import {designerFighters,raceForHull,designerRaces} from '../technology/race-registry.mjs';
import './ship-designer.css';
import GraphicalScsDesigner from './GraphicalScsDesigner.jsx';
import CombatScsDesigner from './CombatScsDesigner.jsx';
import EngineeringDesigner from './EngineeringDesigner.jsx';
import ShipyardCatalogue from './ShipyardCatalogue.jsx';
import {CHURIO_STUDIES,churioStudy} from '../design/churio-design-studies.mjs';
import {validateCombatOverrides} from '../scs/scs-combat-draft.mjs';
const pretty=s=>String(s??'').replaceAll('_',' ').replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase());
const cp=v=>Number.isFinite(v)?v.toLocaleString('en-GB',{maximumFractionDigits:2})+' CP':'—';
const core=new Set(['engine','sensor','reactor','command','hangar','structure']);
const shipRules=['expert_navigator','expert_helmsman','expert_technician','expert_jump_officer','expert_security_officer','improved_reactor','advanced_engine_module','jump_accelerator'];
const targetRules={sensor:['improved_sensors'],engine:['improved_engines'],thruster:['improved_thruster'],weapon:['gunsight','advanced_defensive_targeting']};
function NumberField({label,value,min,max,onChange,disabled=false}){
 return <label className="sd-field">{label}<input type="number" aria-label={label} min={min} max={max} step="1" value={value??''} disabled={disabled} onChange={e=>{const v=e.target.valueAsNumber;if(Number.isInteger(v)&&v>=min&&v<=max)onChange(v);}}/></label>;
}
function getDesign(d){try{return materialiseDraft(d)}catch(e){return {error:e.message}}}
function getQuote(d){try{return {quote:quoteDraft(d)}}catch(e){return {error:e.message}}}
function Download({draft}){
 function download(){
  const blob=new Blob([JSON.stringify(draft,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='starship-'+draft.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,60)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <button className="secondary" onClick={download}>Export Draft JSON</button>;
}
export default function ShipDesigner({userId,onClose,api,onLaunch,features}){
 const [draft,setDraft]=useState(()=>newDraft('centauri-primus-v3-2e-sf'));
 const race=draft.raceId??'centauri',researchRace=race!=='centauri',raceLabel=race==='minbari'?'Minbari':race==='narn'?'Narn':'Centauri';
 const bases=useMemo(()=>designerBases(race),[race]),templates=useMemo(()=>weaponTemplates(race),[race]),systemChoices=useMemo(()=>systemTemplates(race),[race]);
 const [catalogueLink,setCatalogueLink]=useState(null),[assignedModel,setAssignedModel]=useState(null);
 const [tab,setTab]=useState('graphics'),[notice,setNotice]=useState(''),[filter,setFilter]=useState('all'),[selection,setSelection]=useState(''),[template,setTemplate]=useState(templates[0]?.id??''),[systemTemplate,setSystemTemplate]=useState(systemChoices[0]?.id??''),[section,setSection]=useState('forward'),[rule,setRule]=useState('improved_sensors'),[direction,setDirection]=useState(false),[sourceOpen,setSourceOpen]=useState(false);
 const fileRef=useRef(null),storageKey='b5w:ship-designer:v1:'+String(userId??'guest');
 const material=useMemo(()=>getDesign(draft),[draft]),{design,base}=material;
 const result=useMemo(()=>getQuote(draft),[draft]),q=result.quote;
 const set=(key,value)=>setDraft(d=>({...d,[key]:value}));
 const choose=id=>{setCatalogueLink(null);setAssignedModel(null);setDraft(newDraft(id));setSelection('');setFilter('all');setNotice('');setSourceOpen(false)};
 const op=value=>{try{const combat=value.type==='replace-mount'?{...draft.combat,arcs:(draft.combat?.arcs??[]).filter(a=>a.id!==value.id)}:draft.combat;
 const next=reconcileDraftLayout({...draft,combat,operations:[...draft.operations,value]});setDraft(next);setNotice('');}catch(e){setNotice(e.message);}};
 const system=design?.scs.systems.find(s=>s.id===selection);
 const actualSections=design?[...new Set([...design.scs.systems.map(s=>s.section),...(design.scs.sections??[])])]:[];
 const chosenWeapon=templates.some(t=>t.id===template)?template:templates[0]?.id??'',chosenSystem=systemChoices.some(t=>t.id===systemTemplate)?systemTemplate:systemChoices[0]?.id??'';
 const install=(type)=>op({type,templateId:type==='add-system'?chosenSystem:chosenWeapon,section:actualSections.includes(section)?section:actualSections[0],id:selection});
 const patch=(id,field,value)=>op({type:'edit-system',id,field,value});
 const hull=(field,value)=>op({type:'edit-hull',field,value});
 const selectedRule=r=>draft.enhancements.some(e=>e.rule===r&&!e.target);
 const toggleRule=r=>set('enhancements',selectedRule(r)?draft.enhancements.filter(e=>e.rule!==r):[...draft.enhancements,{rule:r,...(r==='expert_security_officer'?{authoritarian:true}:{})}]);
 const crew=draft.enhancements.find(e=>['elite_crew','ultra_elite_crew'].includes(e.rule))?.rule??'standard';
 const changeCrew=v=>set('enhancements',[...draft.enhancements.filter(e=>!['elite_crew','ultra_elite_crew'].includes(e.rule)),...(v==='standard'?[]:[{rule:v}])]);
 const targetOptions=!researchRace&&system?[...(targetRules[system.kind]??[]),'hardened_armour']:[];
 const addRule=()=>{if(!system||!targetOptions.includes(rule))return;set('enhancements',[...draft.enhancements,{rule,target:system.id,...(rule==='improved_thruster'?{directionConfirmed:direction}:{})}]);};
 const compatible=design?designerFighters(design):[];
 const fighterCount=id=>draft.fighters.find(x=>x.id===id)?.count??0;
 const totalFighters=draft.fighters.reduce((n,x)=>n+x.count,0);
 function importText(text){const parsed=parseDraft(text);setCatalogueLink(null);setAssignedModel(null);setDraft(parsed);setSelection('');setTab('graphics');setNotice('Draft Restored.');}
 function save(){try{if(material.error||result.error)throw Error(material.error||result.error);localStorage.setItem(storageKey,JSON.stringify(draft));setNotice('Draft Saved On This Browser.');}catch(e){setNotice(e.message)}}
 function restore(){try{const raw=localStorage.getItem(storageKey);if(!raw)throw Error('No saved draft on this browser');importText(raw)}catch(e){setNotice(e.message)}}
 async function importFile(e){const f=e.target.files?.[0];if(!f)return;try{if(f.size>200000)throw Error('Design file too large');importText(await f.text())}catch(err){setNotice(err.message)}finally{e.target.value=''}}
 const visible=design?.scs.systems.filter(s=>filter==='all'||s.kind===filter)??[];
 const sortedSections=actualSections.length?actualSections:['forward','primary','aft'];
 const systemLabel=s=>s.displayName??pretty(s.id);
 const editing=!!(draft.operations.length||draft.layout?.length||draft.combat?.arcs?.length||Object.values(draft.combat?.charts??{}).some(rows=>rows.some(r=>r!==null))||draft.enhancements.length||draft.fighters.length);
 return <section className="ship-designer" aria-label="Starship Designer">
  <div className="sectionhead sd-heading"><div><small>{raceLabel.toUpperCase()} SHIPYARD · DESIGNER v{DESIGNER_VERSION}</small><h2>Starship Design And Valuation</h2><p>Design Study · Approved Private Solo Tests Only · All Prices In Combat Points</p></div><button className="secondary" onClick={onClose}>Return To Battle Lobby</button></div>
  <div className="panel sd-top">
   <label className="sd-field">Designer Race<select value={race} onChange={e=>{const id=e.target.value;if(editing&&!window.confirm("Discard current design and change race?"))return;const choices=designerBases(id),preferred={centauri:"centauri-primus-v3-2e-sf",minbari:"minbari-sharlin-v3-2e-sf",narn:"narn-gquan-v3-2e-sf"};const first=choices.find(b=>b.id===preferred[id])??choices[0];if(first){choose(first.id);setTab("graphics");}}}>{designerRaces().filter(r=>r.capabilities.construction==="available").map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
   {!researchRace&&<label className="sd-field">House Churio Hardware Study<select value="" onChange={e=>{if(!e.target.value||editing&&!window.confirm('Replace working draft with a House Churio hardware study?'))return;try{const s=churioStudy(e.target.value);setDraft(s.draft);setCatalogueLink(null);setAssignedModel(s.modelId);setSelection('');setTab('graphics');setNotice('Loaded Experimental Refit With '+s.dedicatedWeaponPower+' Dedicated Weapon Power. House Rule; Review Geometry And Enter Experimental CP Before Testing.');}catch(err){setNotice(err.message)}}}><option value="">Choose A Study</option>{CHURIO_STUDIES.map(s=><option key={s.id} value={s.id}>{s.name} (Experimental)</option>)}</select></label>}
   <label className="sd-field">Reference Hull<select value={draft.baseId} onChange={e=>{if(!editing||window.confirm('Discard current hardware edits and start a new design?'))choose(e.target.value)}}>{bases.map(b=><option key={b.id} value={b.id}>{b.name} · {b.cp} CP</option>)}</select></label>
   <label className="sd-field">Design Name<input maxLength={100} value={draft.name} onChange={e=>set('name',e.target.value)}/></label>
   <label className="sd-field">Valuation Method<select value={draft.mode} onChange={e=>set('mode',e.target.value)}><option value="refit">Refit Existing Hull</option><option value="new-hull">New Hull Estimate (Reference-Based)</option></select></label>
   <NumberField label="Scenario Year" value={draft.year} min={1} max={9999} onChange={v=>set('year',v)}/>
   <div className="sd-actions"><button className="secondary" disabled={!draft.operations.length} onClick={()=>setDraft(d=>reconcileDraftLayout({...d,operations:d.operations.slice(0,-1)}))}>Undo Hardware Edit</button><button className="secondary" onClick={()=>{if(window.confirm('Reset the entire design?'))choose(draft.baseId)}}>Reset Draft</button><button onClick={save}>Save Draft</button><button className="secondary" onClick={restore}>Restore Draft</button><Download draft={draft}/><button className="secondary" onClick={()=>fileRef.current?.click()}>Import Draft JSON</button><input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={importFile}/></div>
   {notice&&<p role="status">{notice}</p>}
  </div>
  {material.error&&<p role="alert" className="error">{material.error}</p>}
  {design&&<div className="sd-layout">
   <div className="sd-work">
    <nav className="sd-tabs" aria-label="Designer Sections">{[['graphics','Graphical SCS'],['combat','Arcs And Hit Charts'],['engineering','Engineering Review'],['catalogue','Personal Catalogue'],['systems','Weapons And Systems'],['hull','Hull Characteristics'],['enhancements','Enhancements'],['fighters','Fighters']].filter(([id])=>!researchRace||id!=='enhancements').map(([id,label])=><button key={id} aria-pressed={tab===id} className={tab===id?'':'secondary'} onClick={()=>setTab(id)}>{label}</button>)}</nav>
    {tab==='graphics'&&<GraphicalScsDesigner {...{design,base,draft,selection}} onSelect={id=>{setSelection(id);const s=design.scs.systems.find(x=>x.id===id);if(s){setSection(s.section);setRule((targetRules[s.kind]??[])[0]??'hardened_armour');setDirection(false)}}} onLayout={v=>set('layout',v)} onEdit={patch} onRemove={id=>{op({type:'remove-system',id});setSelection('')}} onInventory={()=>setTab('systems')}/>}
    {tab==='combat'&&<CombatScsDesigner key={base.id} {...{design,base,draft}} onChange={combat=>{validateCombatOverrides(design,base,combat);set('combat',combat)}}/>}
    {tab==='engineering'&&<EngineeringDesigner key={base.id} {...{design,base,draft}} onTab={setTab}/>}
    {tab==='catalogue'&&<ShipyardCatalogue features={features} {...{api,draft,onLaunch}} link={catalogueLink} modelId={assignedModel} onModel={setAssignedModel} onDetach={()=>setCatalogueLink(null)} onSaved={r=>setCatalogueLink({...r.record,latestRevision:r.latestRevision})} onOpen={r=>{setDraft(r.snapshot.draft);setTab('graphics');setCatalogueLink({...r.record,latestRevision:r.latestRevision});setAssignedModel(r.snapshot.modelId);setSelection('');setNotice('');}}/>}
    {tab==='systems'&&<>
     <section className="panel"><div className="sectionhead"><h3>System Inventory</h3><button className="secondary" onClick={()=>setSourceOpen(v=>!v)}>{sourceOpen?'Hide':'View'} Original SCS</button></div>
      {sourceOpen&&<div><p>Unmodified Reference Control Sheet — Not The New Design Layout.</p>{base.scsImage&&base.scsImage.startsWith('/images/')?<img className="sd-scs" alt={base.name+' original control sheet'} src={base.scsImage}/>:<p>Original image unavailable.</p>}</div>}
      <div className="sd-metrics"><span>{design.weaponMounts.length} Weapons</span><span>{design.scs.systems.length} Systems</span><span>{design.scs.systems.reduce((n,s)=>n+s.boxes,0)} Damage Boxes</span></div>
      <label className="sd-field">Filter Systems<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All Systems</option>{[...new Set(design.scs.systems.map(s=>s.kind))].sort().map(k=><option key={k} value={k}>{pretty(k)}</option>)}</select></label>
      {sortedSections.map(part=>{const list=visible.filter(s=>s.section===part);return list.length>0&&<div key={part} className="sd-section"><h3>{pretty(part)}</h3>{list.map(s=><button key={s.id} className={'sd-system '+(selection===s.id?'selected':'secondary')} aria-pressed={selection===s.id} onClick={()=>{setSelection(s.id);setSection(s.section);setRule((targetRules[s.kind]??[])[0]??'hardened_armour');setDirection(false)}}><span>{systemLabel(s)}{s.verified!==true?' *':''}</span><span>Armour {s.armour} · {s.boxes} Boxes{s.iconValue!=null?' · Rating '+s.iconValue:''}</span></button>)}</div>})}
      <p className="hint">* Modified Or Newly Installed — Layout And Rules Review Required.</p>
     </section>
     <section className="panel"><h3>{system?'Edit '+systemLabel(system):'Select A System To Edit'}</h3>
      {system&&<><div className="sd-fields"><NumberField label="Armour" value={system.armour} min={0} max={20} onChange={v=>patch(system.id,'armour',v)}/>{!researchRace&&system.kind==='weapon'&&<NumberField label="Dedicated Weapon Power (House Rule)" value={design.dedicatedWeaponPowerByMount?.[system.id]??0} min={0} max={design.weapons.find(w=>w.id===system.weaponCardId)?.powerRequired??0} onChange={v=>patch(system.id,'dedicatedPower',v)}/>}<NumberField label="Damage Boxes" value={system.boxes} min={1} max={400} onChange={v=>patch(system.id,'boxes',v)}/>{['engine','sensor','thruster'].includes(system.kind)&&<NumberField label="System Rating" value={system.iconValue??design.sensorStrength} min={1} max={40} onChange={v=>patch(system.id,'iconValue',v)}/>}</div>
       {!core.has(system.kind)&&<button className="secondary" onClick={()=>{op({type:'remove-system',id:system.id});setSelection('')}}>Remove Selected System</button>}</>}
      <h3>Install Weapon</h3><label className="sd-field">Source Installation<select value={chosenWeapon} onChange={e=>setTemplate(e.target.value)}>{templates.map(t=><option key={t.id} value={t.id}>{t.name} · A{t.armour} / {t.boxes} Boxes / {t.arc}°</option>)}</select></label>
      <label className="sd-field">Destination Section<select value={actualSections.includes(section)?section:sortedSections[0]} onChange={e=>setSection(e.target.value)}>{sortedSections.map(s=><option key={s} value={s}>{pretty(s)}</option>)}</select></label>
      <button disabled={!chosenWeapon} onClick={()=>install('add-mount')}>Add Weapon</button><button className="secondary" disabled={!chosenWeapon||system?.kind!=='weapon'} onClick={()=>install('replace-mount')}>Replace Selected Weapon</button>
      <h3>Install Internal System</h3><label className="sd-field">Source System<select value={chosenSystem} onChange={e=>setSystemTemplate(e.target.value)}>{systemChoices.map(t=><option key={t.id} value={t.id}>{pretty(t.kind)} · A{t.armour} / {t.boxes} Boxes{t.rating!=null?' / Rating '+t.rating:''}{t.jumpDelay?' / '+t.jumpDelay+' Turn Delay':''}</option>)}</select></label>
      <button disabled={!chosenSystem} onClick={()=>install('add-system')}>Add Internal System</button>
      <p>Source Templates Carry Existing Statistics. New Position, Arc Orientation, Power And Hit Charts Are Not Automatically Approved.</p>
     </section></>}
    {tab==='hull'&&<section className="panel"><h3>Hull Characteristics</h3><div className="sd-fields">
     <NumberField label="Surplus Power" value={design.extraPower} min={-40} max={100} onChange={v=>hull('extraPower',v)}/>
     <NumberField label="Initiative Bonus" value={design.initiativeBonus} min={-20} max={40} onChange={v=>hull('initiativeBonus',v)}/>
     <NumberField label="Engine Power Ratio" value={design.engineEfficiency?.power} min={1} max={20} onChange={v=>hull('enginePower',v)}/>
     <NumberField label="Engine Thrust Ratio" value={design.engineEfficiency?.thrust} min={1} max={20} onChange={v=>hull('engineThrust',v)}/>
     <NumberField label="Fighter Capacity" value={design.hangar.fighters??0} min={0} max={120} disabled={!!design.hangar.bays?.length} onChange={v=>hull('fighters',v)}/>
     <NumberField label="Shuttle Capacity" value={design.hangar.shuttles??0} min={0} max={120} disabled={!!design.hangar.bays?.length} onChange={v=>hull('shuttles',v)}/>
     <label className="sd-field">Turn Delay Divisor (Speed / Divisor, Round Up)<input type="number" min="1" max="12" step="1" value={Number.isInteger(design.turnDelayDivisor)?design.turnDelayDivisor:''} onChange={e=>{const n=e.target.valueAsNumber;if(Number.isInteger(n)&&n>=1&&n<=12)hull('turnDelayDivisor',n)}}/></label>
     {design.jumpDelay!=null&&<NumberField label="Jump Delay" value={design.jumpDelay} min={1} max={100} onChange={v=>hull('jumpDelay',v)}/>}
     {['forward','aft','port','starboard'].map(s=><NumberField key={s} label={pretty(s)+' Defence'} value={design.defence[s]} min={1} max={30} onChange={v=>hull('defence:'+s,v)}/>)}
    </div><label className="sd-check"><input type="checkbox" checked={!!design.elint} disabled={researchRace} onChange={e=>hull('elint',e.target.checked)}/> ELINT Capability</label><label className="sd-check"><input type="checkbox" checked={!!design.agile} disabled={researchRace} onChange={e=>hull('agile',e.target.checked)}/> Agile Ship</label><p>Single-Bay Capacity Can Be Edited. Independent Bay Redesign, Physical Dimensions And Detailed Manoeuvring Tables Require A Future SCS Design Stage.</p></section>}
    {!researchRace&&tab==='enhancements'&&<section className="panel"><h3>Optional Enhancements</h3><label className="sd-field">Percentage Cost Basis<select value={draft.percentageBasis} onChange={e=>set('percentageBasis',e.target.value)}><option value="original">Original Published Hull</option><option value="rebuilt">Rebuilt Hardware Estimate</option></select></label>
     <label className="sd-field">Crew Quality<select value={crew} onChange={e=>changeCrew(e.target.value)}><option value="standard">Standard</option><option value="elite_crew">Elite</option><option value="ultra_elite_crew">Ultra-Elite</option></select></label>
     <label className="sd-check"><input type="checkbox" checked={draft.allowUnofficial} onChange={e=>setDraft(d=>({...d,allowUnofficial:e.target.checked,enhancements:e.target.checked?d.enhancements:d.enhancements.filter(x=>x.rule!=='expert_security_officer')}))}/> Allow Unofficial Kitchen Sink Rules</label>
     {shipRules.filter(r=>r!=='expert_security_officer'||draft.allowUnofficial).map(r=><label className="sd-check" key={r}><input type="checkbox" checked={selectedRule(r)} onChange={()=>toggleRule(r)}/>{pretty(r)}{r==='expert_security_officer'?' (Authoritarian Government)':''}</label>)}
     <h3>System Improvements</h3><label className="sd-field">Target System<select value={selection} onChange={e=>{setSelection(e.target.value);const s=design.scs.systems.find(x=>x.id===e.target.value);setRule((targetRules[s?.kind]??[])[0]??'hardened_armour')}}><option value="">Choose System</option>{design.scs.systems.filter(s=>s.verified===true).map(s=><option key={s.id} value={s.id}>{systemLabel(s)}</option>)}</select></label>
     <label className="sd-field">Improvement<select value={targetOptions.includes(rule)?rule:''} onChange={e=>setRule(e.target.value)}><option value="">Choose Improvement</option>{targetOptions.map(r=><option key={r} value={r}>{pretty(r)}</option>)}</select></label>
     {rule==='improved_thruster'&&<label className="sd-check"><input type="checkbox" checked={direction} onChange={e=>setDirection(e.target.checked)}/> Confirm Same-Direction Thruster Group</label>}
     <button disabled={!system||system.verified!==true||!targetOptions.includes(rule)||rule==='improved_thruster'&&!direction} onClick={addRule}>Add Improvement</button>
     <h3>Selected Enhancements</h3>{draft.enhancements.map((e,i)=><div className="sd-line" key={i}><span>{pretty(e.rule)}{e.target?' · '+pretty(e.target):''}</span><button className="secondary" onClick={()=>set('enhancements',draft.enhancements.filter((_,j)=>i!==j))}>Remove</button></div>)}
     <p>Apply An Upgrade Either As A Hardware Edit Or As An Optional Rule, Not Both. Changed Systems Need Review Before Targeted Enhancements Can Be Priced.</p>
    </section>}
    {tab==='fighters'&&<section className="panel"><h3>Fighter Complement</h3><p>{totalFighters} / {design.hangar.fighters??0} Capacity · Compatible Fighter Types Only</p>{compatible.map(f=><div className="sd-line" key={f.id}><div><strong>{f.name}</strong><p>{cp(f.combatPoints)} Per Fighter</p></div><NumberField label={f.name+' Count'} value={fighterCount(f.id)} min={0} max={Math.max(0,(design.hangar.fighters??0)-totalFighters+fighterCount(f.id))} onChange={v=>set('fighters',[...draft.fighters.filter(x=>x.id!==f.id),...(v?[{id:f.id,count:v}]:[])])}/></div>)}{draft.fighters.filter(f=>!compatible.some(c=>c.id===f.id)).map(f=><div className="sd-line" key={f.id}><span>{f.id} · No Longer Compatible</span><button className="secondary" onClick={()=>set('fighters',draft.fighters.filter(x=>x.id!==f.id))}>Remove</button></div>)}<button className="secondary" onClick={()=>set('fighters',[])}>Clear Fighters</button><p>Independent Bay Assignment Requires Further Review. Fighter Complement Is Priced Separately From Hull Hardware.</p></section>}
   </div>
   <aside className="sd-quote panel" aria-label="Live Valuation"><small>LIVE VALUATION</small><h2>{draft.name}</h2><p>Reference: {base.name} · {cp(base.combatPoints)}</p>{researchRace&&<p className="hint">{raceLabel} Reference-Based Construction · Modified Hardware Has No Approved Total. Research Comparison Is Separate. No Custom Combat Approval.</p>}
    {result.error?<p role="alert" className="error">{result.error}</p>:q&&<>
     <div className="sd-price"><span>{q.totalCP==null?'Known Subtotal':'Current Quote'}</span><strong>{cp(q.totalCP??(researchRace&&q.subtotalCP===0?null:q.subtotalCP))}</strong><span>{pretty(q.status)} · Not A Fleet Budget Approval</span></div>
     <dl><dt>Hardware</dt><dd>{cp(q.hardwareCP)}</dd><dt>Enhancements</dt><dd>{cp(q.enhancementCP)}</dd><dt>Fighters</dt><dd>{cp(q.fighterCP)}</dd>{q.deltaCP!=null&&<><dt>Hardware Change</dt><dd>{cp(q.deltaCP)}</dd></>}</dl>
     {q.issues.length>0&&<div className="sd-issues"><h3>Unresolved Items</h3>{[...new Set(q.issues.map(x=>x.detail))].map(t=><p key={t}>{t}</p>)}</div>}
     <details open><summary>Itemised Cost Breakdown</summary>{q.items.map((x,i)=><div className="sd-cost" key={i}><div>{pretty(x.feature)}{x.target?' · '+pretty(x.target):''}<small>{x.source}{typeof x.reference==='string'?' · '+x.reference:''}</small></div><strong>{cp(x.cp)}</strong></div>)}</details>
     <details><summary>Model Warnings ({q.warnings.length})</summary>{q.warnings.map((w,i)=><p key={i}>{w.detail}</p>)}</details>
     {q.validation&&<p className="hint">Research Validation: {q.validation.mape?.toFixed(2)??'—'}% Average Held-Out Price Error. Not A Confidence Interval.</p>}
    </>}
    <UniversalResearchPanel key={race} draft={draft}/>
   </aside>
  </div>}
 </section>;
}
