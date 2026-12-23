import React,{useEffect,useRef,useState} from 'react';
import {sections,label,commandId,commandPath,hexPositions,mapBounds,gateSegments,turnSignal,ownedSystems,optionRows,parseUnitMap} from './grand-campaign-ui.mjs';
import './grand-campaign.css';

const choices=values=>values.map(v=>typeof v==='string'?{value:v,label:label(v)}:v);
const field=(name,title,options)=>({name,title,options});
function Form({title,fields=[],submit,children,disabled=false}){
 const onSubmit=async e=>{
  e.preventDefault();const form=e.currentTarget,values=Object.fromEntries(new FormData(form));
  if(await submit(values))form.reset();
 };
 return <form className="gc-form" onSubmit={onSubmit}><h3>{title}</h3>
  {fields.map(f=><label key={f.name}>{f.title}
   {f.options?<select name={f.name} required defaultValue=""><option value="" disabled>Select…</option>
    {choices(f.options).map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
    :<input name={f.name} type={f.type??'text'} min={f.min} max={f.max} required={!f.optional} placeholder={f.placeholder} maxLength={128}/>}
  </label>)}
  {children}<button disabled={disabled||fields.some(f=>f.options&&!f.options.length)}>Submit</button>
 </form>;
}
function Table({title,rows=[],columns=[]}){
 return <section className="gc-card"><h3>{title}</h3>{!rows.length?<p className="gc-muted">No records.</p>:
  <div className="gc-scroll"><table><thead><tr>{columns.map(([k,t])=><th key={k}>{t}</th>)}</tr></thead>
  <tbody>{rows.map((r,i)=><tr key={r.id??i}>{columns.map(([k])=><td key={k}>{r[k]===null||r[k]===undefined?'—':typeof r[k]==='boolean'?(r[k]?'Yes':'No'):String(r[k])}</td>)}</tr>)}</tbody></table></div>}</section>;
}
const cols=(...keys)=>keys.map(k=>[k,label(k)]);
function MapPanel({view,form}){
 const [selected,setSelected]=useState(''),[quote,setQuote]=useState(null);
 const g=view.geography,points=hexPositions(g),segments=gateSegments(g,points);
 const name=id=>view.systems?.find(s=>s.id===id)?.name??id;
 const current=points.find(p=>p.id===selected);
 return <><section className="gc-card"><h3>Strategic map</h3>
  {points.length?<svg className="gc-map" viewBox={mapBounds(points)} role="img" aria-label="Known systems and beacon links">
   {segments.map(l=><line key={l.id} x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} stroke="#6c9ed0" strokeWidth=".07"/>)}
   {points.map(p=><g key={p.id}><circle cx={p.x} cy={p.y} r=".22" fill={view.systems.find(s=>s.id===p.id)?.ownerEmpireId===view.empireId?'#7ce1b0':'#e4b96d'} stroke={selected===p.id?'white':'#223'} strokeWidth=".06"/>
    <text x={p.x} y={p.y+.55} textAnchor="middle" fontSize=".27" fill="white">{name(p.id)}</text></g>)}
  </svg>:<p>No map data available.</p>}
  <div className="gc-actions">{points.map(p=><button className="secondary" key={p.id} onClick={()=>setSelected(p.id)} aria-pressed={p.id===selected}>{name(p.id)}</button>)}</div>
  {current&&<p>{name(current.id)} · ({current.q}, {current.r}) · {label(view.systems.find(s=>s.id===current.id)?.ownerEmpireId??'Unclaimed')}</p>}
 </section>{g&&<Form title="Route quote" fields={[field('from','From',points.map(p=>({value:p.id,label:name(p.id)}))),field('to','To',points.map(p=>({value:p.id,label:name(p.id)})))]}
  submit={async v=>{try{setQuote(await view.quote(v));return true;}catch(e){view.report(e);return false;}}}/>}
 {quote&&<section className="gc-card"><h3>Quote</h3><pre>{JSON.stringify(quote,null,2)}</pre></section>}
 <Table title="Known gates" rows={g?.gates} columns={cols('id','systemId','capacity','status')}/>
 {form('Set Gate Access',[field('gateId','Owned Gate',optionRows((g?.gates??[]).filter(x=>x.access&&view.systems.find(s=>s.id===x.systemId)?.ownerEmpireId===view.empireId))),
  field('mode','Access',['open','locked']),field('beacon','Beacon',['online','offline'])],'geography',
  (id,v)=>({id,gateId:v.gateId,access:{mode:v.mode,beaconOnline:v.beacon==='online',permits:[]}}),
  (id,change)=>({expectedRevision:view.revision,type:'access',change}))}
 {form('Build Gate',[field('systemId','Owned System',optionRows(ownedSystems(view))),
  field('bodyId','Owned Body',optionRows(ownedSystems(view).flatMap(s=>s.bodies)))],'geography',
  (id,v)=>({id,action:'build',gateId:'gate-'+id,...v}),(id,change)=>({expectedRevision:view.revision,type:'works',change}))}
 {form('Upgrade Gate',[field('gateId','Owned Gate',optionRows((g?.gates??[]).filter(x=>view.systems.find(s=>s.id===x.systemId)?.ownerEmpireId===view.empireId)))],
  'geography',(id,v)=>({id,action:'upgrade',...v}),(id,change)=>({expectedRevision:view.revision,type:'works',change}))}
 </>;
}
export default function GrandCampaignScreen({api,user,campaignId,setCampaignId,onClose}){
 const [list,setList]=useState([]),[view,setView]=useState(null),[tab,setTab]=useState('Overview');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const pending=useRef(new Map()),activeId=useRef(campaignId),locked=useRef(false);
 activeId.current=campaignId;
 const report=e=>setError(e?.message??String(e));
 const acceptView=v=>setView(old=>!old||old.id!==v.id||v.revision>=old.revision?v:old);
 const refreshList=async()=>{const rows=await api('/grand-campaigns');setList(rows);};
 const refresh=async id=>{
  if(!id)return;
  const v=await api('/grand-campaigns/'+encodeURIComponent(id));
  if(activeId.current===id)acceptView(v);
 };
 useEffect(()=>{
  let live=true;
  api('/grand-campaigns').then(x=>{if(live)setList(x);}).catch(e=>{if(live)report(e);});
  return()=>{live=false;};
 },[api]);
 useEffect(()=>{
  setView(null);setTab('Overview');setMessage('');setError('');
  if(!campaignId)return;
  let live=true,loading=false;
  const poll=async()=>{
   if(loading)return;loading=true;
   try{const v=await api('/grand-campaigns/'+encodeURIComponent(campaignId));
    if(live&&activeId.current===campaignId)acceptView(v);
   }catch(e){if(live)report(e);}finally{loading=false;}
  };
  poll();const timer=setInterval(()=>{if(!document.hidden)poll();},15000);
  return()=>{live=false;clearInterval(timer);};
 },[api,campaignId]);
 // Keep the same command ID after a failed response so a retry cannot double-post.
 async function perform(scope,draft,make,apply){
  if(locked.current)return false;
  const key=scope+':'+JSON.stringify(draft);
  let id=pending.current.get(key);if(!id){id=commandId();pending.current.set(key,id);}
  locked.current=true;setBusy(true);setError('');setMessage('');
  try{const result=await make(id);pending.current.delete(key);apply?.(result);setMessage('Saved.');return true;}
  catch(e){report(e);if(campaignId)try{await refresh(campaignId);}catch{}return false;}
  finally{locked.current=false;setBusy(false);}
 }
 const create=v=>perform('create',v,id=>api('/grand-campaigns','POST',{commandId:id,playerId:v.playerId}),result=>{
  acceptView(result);setCampaignId(result.id);refreshList().catch(report);
 });
 const join=()=>perform('accept:'+view.id,{},()=>api('/grand-campaigns/'+view.id+'/accept','POST',{expectedRevision:view.revision}),
  result=>{acceptView(result);refreshList().catch(report);});
 const send=(area,draft,build,wrap=(id,c)=>({expectedRevision:view.revision,command:c}))=>
  perform(view.id+'/'+area,draft,id=>api(commandPath(view.id,area),'POST',wrap(id,build(id,draft))),
   result=>{if(activeId.current===result.id)acceptView(result);});
 const quote=v=>api(commandPath(view.id,'route-quote'),'POST',v);
 const signal=type=>send('turn',{type},id=>turnSignal(view,type,id));
 const form=(title,fields,area,build,wrap)=> <Form title={title} fields={fields} disabled={busy}
  submit={v=>send(area,v,build,wrap)}/>;
 const systems=optionRows(view?.systems),mine=optionRows(ownedSystems(view));
 const empires=optionRows((view?.empires??[]).filter(e=>e.id!==view?.empireId));
 const facilities=optionRows(view?.industry?.facilities),meetings=optionRows(view?.diplomacy?.meetings);
 const account=view?.economy?.account?.balance;
 return <div className="grand-campaign">
  <div className="gc-heading"><div><small>STRATEGIC COMMAND</small><h2>Grand Campaign</h2></div>
   <button className="secondary" onClick={onClose}>Return To Battle Lobby</button></div>
  {error&&<div className="gc-error" role="alert">{error} <button className="secondary" onClick={()=>setError('')}>Dismiss</button></div>}
  {message&&<p role="status">{message}</p>}
  <div className="gc-layout"><aside className="gc-card"><h3>Campaigns</h3>
   <button className="secondary" onClick={()=>{setCampaignId('');setView(null);refreshList().catch(report);}}>Campaign List</button>
   <ul className="gc-list">{list.map(c=><li key={c.id}><button className="secondary" aria-pressed={campaignId===c.id}
    onClick={()=>setCampaignId(c.id)}>{c.name}{c.invitation?' · Invitation':''}</button></li>)}</ul>
   {!list.length&&<p className="gc-muted">No campaigns yet.</p>}
   <Form title="Create Campaign" disabled={busy} fields={[field('playerId','Opponent Account ID')]} submit={create}/>
  </aside><div className="gc-content">
   {!campaignId?<section className="gc-card"><h3>Campaign Command</h3><p>Select a campaign or create one to invite another player.</p></section>:
    !view?<p role="status">Loading campaign…</p>:view.invitation?<section className="gc-card"><h3>{view.name}</h3>
     <p>You have been invited to this campaign.</p><button disabled={busy} onClick={join}>Accept Invitation</button></section>:
    <><div className="gc-card gc-summary"><h2>{view.name}</h2><p>{label(view.empireId)} · Strategic Turn {view.economy?.turn??'—'} · Revision {view.revision}</p></div>
    <nav className="gc-tabs" aria-label="Campaign sections">{sections.map(t=><button key={t} className="secondary" aria-current={tab===t?'page':undefined} onClick={()=>setTab(t)}>{t}</button>)}</nav>
    {tab==='Overview'&&<>
     <section className="gc-card"><h3>Turn Management</h3>
      <p>{view.clock?'Certified tactical turns: '+view.clock.completedSlots+' / '+view.clock.slotsPerTurn:'No certified clock configured.'}</p>
      <p className="gc-muted">Readiness is advisory. Strategic time advances through the certified clock.</p>
      <div className="gc-actions"><button disabled={busy||!view.turnBoard} onClick={()=>signal('ready')}>Mark Ready</button>
       <button className="secondary" disabled={busy||!view.turnBoard} onClick={()=>signal('reopen')}>Withdraw Ready</button>
       <button className="secondary" onClick={()=>refresh(view.id).catch(report)}>Refresh</button></div>
     </section>
     <Table title="Readiness" rows={view.turnBoard?.signals} columns={cols('empireId','ready')}/>
     <Table title="Empire Treasury" rows={account?Object.entries(account).map(([resource,amount])=>({resource,amount})):[]} columns={cols('resource','amount')}/>
     <Table title="Notices" rows={view.notices} columns={cols('title','body')}/>
    </>}
    {tab==='Map'&&<MapPanel view={{...view,quote,report}} form={form}/>}
    {tab==='Economy'&&<>
     <Table title="Balances" rows={account?Object.entries(account).map(([resource,amount])=>({resource,amount})):[]} columns={cols('resource','amount')}/>
     <Table title="Owned Bodies" rows={view.economy?.bodies} columns={cols('id','population','oreReserve','haReserve')}/>
     <Table title="Ledger" rows={view.economy?.ledger} columns={cols('turn','resource','amount','source')}/>
     <Table title="Food Shortages" rows={view.economy?.foodShortages} columns={cols('turn','empireId','amount')}/>
    </>}
    {tab==='Industry'&&<>
     <Table title="Facilities" rows={view.industry?.facilities} columns={cols('id','systemId','size','status','remaining')}/>
     <Table title="Production Queue" rows={view.industry?.jobs} columns={cols('id','facilityId','size','status','remaining')}/>
     {form('Order Factory',['facilityId','size','systemId'].map((n,i)=>field(n,label(n),[facilities,['small','medium'],mine][i])),'production',
      (id,v)=>({id,facilityId:v.facilityId,size:v.size,systemId:v.systemId,outputId:'factory-'+id}),
      (id,order)=>({expectedRevision:view.revision,type:'build',order}))}
     {form('Facility Status',[field('facilityId','Facility',facilities),field('action','Action',['close','open'])],'production',
      (id,v)=>({id,...v}),(id,change)=>({expectedRevision:view.revision,type:'status',change}))}
    </>}
    {tab==='Research'&&<>
     <p>Technology Year {view.research?.profile?.year??'—'} · Points {view.research?.profile?.points??'—'}</p>
     <Table title="Research Catalogue" rows={view.research?.catalogue} columns={cols('id','firstYear','available')}/>
     <Table title="Research Centres" rows={view.research?.centers} columns={cols('id','systemId','status','readyTurn')}/>
     {form('Purchase Research',[{name:'points',title:'Points',type:'number',min:1}],'research',(id,v)=>({id,type:'buy',points:Number(v.points)}))}
     {form('Build Research Centre',[field('systemId','System',mine)],'research',(id,v)=>({id,type:'build-center',centerId:'center-'+id,...v}))}
     <Table title="Joint Programmes" rows={view.research?.joints} columns={cols('id','ratifiedTurn','endedTurn')}/>
     {view.research?.joints?.some(j=>j.endedTurn===null)&&form('Withdraw From Joint Programme',[field('jointId','Programme',optionRows(view.research.joints.filter(j=>j.endedTurn===null)))],
      'research',(id,v)=>({id,type:'withdraw-joint',...v}))}
    </>}
    {tab==='Diplomacy'&&<Diplomacy view={view} form={form} systems={systems} empires={empires} meetings={meetings}/>}
    {tab==='Colonies'&&<>
     <p>Administration {view.colonies?.administration?.level??'—'} · Production {view.colonies?.productionPercent??'—'}%</p>
     <Table title="Population Records" rows={view.colonies?.bodies} columns={cols('id','controllerEmpireId','occupierEmpireId','growthProgress')}/>
     {(view.colonies?.bodies??[]).filter(b=>b.controllerEmpireId===view.empireId&&b.occupierEmpireId&&b.groups?.length).map(b=>
      <Form key={b.id} title={'Growth Priority · '+b.id} disabled={busy}
       fields={[field('groupEmpireId','Population Group',b.groups.map(g=>({value:g.empireId,label:label(g.empireId)})))]}
       submit={v=>send('colonies',{bodyId:b.id,...v},(id,d)=>({id,...d}))}/>)}
     <Table title="Civic Events" rows={view.colonies?.events} columns={cols('id','kind','turn')}/>
    </>}
    {tab==='Records'&&<>
     <Table title="Units" rows={view.tactical?.units} columns={cols('id','systemId','crewId','status')}/>
     <Table title="Crews" rows={view.administration?.crews} columns={cols('id','unitId','experience','grade')}/>
     <Table title="Structural Condition" rows={view.structures??[]} columns={cols('unitId','catalogId','structuralBlocks')}/>
     {form('Prepare Structural Condition',[{name:'campaignId',title:'Tactical Campaign ID'},
      {name:'mappings',title:'Unit Mappings',placeholder:'strategic-id=tactical-id'}],'tactical-records',
      (id,v)=>({id,type:'prepare-structure',campaignId:v.campaignId,unitMap:parseUnitMap(v.mappings)}))}
     <Table title="Linked Campaigns" rows={view.tactical?.links} columns={cols('id','campaignId','status')}/>
     {form('Propose Linked Campaign',[{name:'campaignId',title:'Tactical Campaign ID'},field('systemId','Strategic System',mine),
      {name:'mappings',title:'Unit Mappings',placeholder:'strategic-id=tactical-id'}],'tactical-records',
      (id,v)=>({id,type:'propose',campaignId:v.campaignId,systemId:v.systemId,unitMap:parseUnitMap(v.mappings)}))}
     {(view.tactical?.links??[]).filter(l=>l.status==='proposed').map(l=><section key={l.id} className="gc-card">
      <h3>Proposal {l.id}</h3>
      {l.proposer!==view.empireId&&form('Accept Link',[{name:'mappings',title:'Unit Mappings',placeholder:'strategic-id=tactical-id'}],
       'tactical-records',(id,v)=>({id,type:'answer',linkId:l.id,accept:true,unitMap:parseUnitMap(v.mappings)}))}
      <button disabled={busy} onClick={()=>send('tactical-records',{linkId:l.id},(id,v)=>({id,type:'answer',...v,accept:false,unitMap:[]}))}>Decline / Cancel</button>
     </section>)}
     {(view.tactical?.links??[]).filter(l=>l.status==='active').map(l=><button key={l.id} disabled={busy} onClick={()=>send('tactical-records',{linkId:l.id},(id,v)=>({type:'settle',...v}))}>Settle {l.id}</button>)}
     {view.operations&&<>
      <p>Repair points in stock: {view.operations.points}</p>
      <Table title="Operational Facilities" rows={view.operations.facilities} columns={cols('id','kind','systemId')}/>
      <Table title="Facility Work" rows={view.operations.jobs} columns={cols('id','facilityId','remaining','status')}/>
     </>}
     <Table title="Return-to-Service Reviews" rows={view.service?.reviews} columns={cols('id','unitId','assetRef','status','catalogueIdentity')}/>
     <Table title="Custody Decisions" rows={view.custody?.transfers} columns={cols('id','unitId','disposition','role')}/>
     <Table title="Asset Lifecycle" rows={view.lifecycle?.jobs} columns={cols('id','kind','unitId','status','dueTurn','awaitingCertificate')}/>
     {['restoration','conversion','salvage'].map(k=><Table key={k} title={label(k)+' Reviews'} rows={view[k]?.cases} columns={cols('id','unitId','status')}/>)}
    </>}
    </>}
  </div></div>
 </div>;
}

function Diplomacy({view,form,systems,empires,meetings}){
 const d=view.diplomacy;
 const cargoFields=['give','receive'].flatMap(side=>['credits','ore','haOre'].map(resource=>({
  name:side+'_'+resource,title:label(side)+' '+label(resource),type:'number',min:1,optional:true
 })));
 const cargo=(v,side)=>Object.fromEntries(['credits','ore','haOre'].filter(r=>Number(v[side+'_'+r])>0)
  .map(r=>[r,Number(v[side+'_'+r])]));
 return <>
  <section className="gc-card"><h3>Ambassador</h3><p>Location {d?.ambassador?.systemId??'—'}</p>
   {d?.ambassador?.travel&&<p>Travelling to {d.ambassador.travel.to}</p>}</section>
  <Table title="Contacts" rows={d?.contacts} columns={cols('id','status','turn')}/>
  <Table title="Meetings" rows={d?.meetings} columns={cols('id','systemId','status')}/>
  <Table title="Offers" rows={d?.offers} columns={cols('id','from','to','kind','status')}/>
  <Table title="Agreements" rows={d?.agreements} columns={cols('id','kind','ratifiedTurn','endedTurn')}/>
  <Table title="News" rows={d?.news} columns={cols('id','kind','turn')}/>
  {form('Ambassador Travel',[field('to','Destination',systems)],'diplomacy',(id,v)=>({id,type:'travel',...v}))}
  {form('Propose Meeting',[field('other','Empire',empires),field('systemId','System',systems)],'diplomacy',(id,v)=>({id,type:'meeting',...v}))}
  {form('Respond To Meeting',[field('meetingId','Meeting',meetings),field('action','Action',['accept-meeting','close-meeting'])],
   'diplomacy',(id,v)=>({id,type:v.action,meetingId:v.meetingId}))}
  {form('Propose Agreement',[field('meetingId','Meeting',meetings),field('kind','Agreement',['trade','peace','research'])],
   'diplomacy',(id,v)=>({id,type:'offer',...v,treatyKey:'treaty-'+id}))}
  {form('Propose Cargo Exchange',[field('meetingId','Meeting',meetings),...cargoFields],
   'diplomacy',(id,v)=>({id,type:'offer',meetingId:v.meetingId,kind:'cargo',treatyKey:'treaty-'+id,give:cargo(v,'give'),receive:cargo(v,'receive')}))}
  {form('Respond To Offer',[field('offerId','Offer',optionRows((d?.offers??[]).filter(o=>o.to===view.empireId&&o.status==='open'))),
   field('answer','Decision',['accept','decline'])],'diplomacy',(id,v)=>({id,type:'answer',offerId:v.offerId,accept:v.answer==='accept'}))}
 </>;
}
