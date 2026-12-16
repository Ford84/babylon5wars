import React,{useEffect,useRef,useState} from 'react';
import {campaignActions,campaignResultLabel,requestFor,titleCase,where} from './campaign-ui.mjs';
import {StrategicMap,OrdersPanel,EncountersPanel} from './CampaignMapOrders.jsx';
import {SetupPanel,FleetPanel,ServicesPanel} from './CampaignFleetPanels.jsx';
import './campaign.css';

function CreateCampaign({api,create,busy}){
 const [template,setTemplate]=useState(null),[name,setName]=useState('Border Patrol'),[opponent,setOpponent]=useState(''),[year,setYear]=useState('2259'),[visibility,setVisibility]=useState('secret'),[limit,setLimit]=useState('30'),[hold,setHold]=useState('1'),[elimination,setElimination]=useState(false),[endurance,setEndurance]=useState(true),[missions,setMissions]=useState(true),[independentFighters,setIndependentFighters]=useState(false),[specialistReady,setSpecialistReady]=useState(false),[payment,setPayment]=useState('upfront'),[advanced,setAdvanced]=useState(false),[json,setJson]=useState(''),[error,setError]=useState('');
 useEffect(()=>{let live=true;api('/campaigns/template?progression=1').then(t=>{if(live){setTemplate(t);setName(t.name);setYear(String(t.year));setLimit(String(t.maxPulses));setHold(String(t.progression?.holdPulses??1));setElimination(t.progression?.elimination??false);setVisibility(t.visibility);setEndurance(t.endurance);setMissions(t.missions);setIndependentFighters(t.independentFighters===true);setSpecialistReady(t.specialistReady===true);setPayment(t.payment);setJson(JSON.stringify(t,null,2));}}).catch(e=>{if(live)setError(e.message);});return()=>{live=false;};},[api]);
 const scenario=()=>({...template,name:name.trim(),year:Number(year),visibility,maxPulses:Number(limit),endurance,missions,independentFighters,specialistReady,payment,progression:{holdPulses:Number(hold),elimination}});
 return <section className="panel"><h2>Create Campaign</h2>
 {!template&&<p role="status">Loading Scenario Template…</p>}
 {error&&<p role="alert" className="error">{error}</p>}
 <form onSubmit={e=>{e.preventDefault();try{const s=advanced?JSON.parse(json):scenario();if(!s||Array.isArray(s)||typeof s!=='object')throw Error('Scenario must be an object');setError('');create(opponent.trim(),s);}catch(e){setError(e.message);}}}>
 <label>Opponent's Exact Player Name<input required maxLength={100} value={opponent} disabled={busy} onChange={e=>setOpponent(e.target.value)}/></label>
 {!advanced&&<div className="campaign-fields">
 <label>Campaign Name<input required maxLength={120} value={name} disabled={busy} onChange={e=>setName(e.target.value)}/></label>
 <label>Campaign Year<input required type="number" min="1" max="9999" value={year} disabled={busy} onChange={e=>setYear(e.target.value)}/></label>
 <label>Movement Visibility<select value={visibility} disabled={busy} onChange={e=>setVisibility(e.target.value)}><option value="secret">Secret Movement</option><option value="open">Open Movement</option></select></label>
 <label>Maximum Pulses<input required type="number" min="1" max="1000" value={limit} disabled={busy} onChange={e=>setLimit(e.target.value)}/></label>
 <label>Consecutive Objective Hold Pulses<input required type="number" min="1" max={Number(limit)||1} value={hold} disabled={busy} onChange={e=>setHold(e.target.value)}/></label>
 <label>Payment<select value={payment} disabled={busy} onChange={e=>setPayment(e.target.value)}><option value="upfront">Upfront</option><option value="instalments">Instalments</option></select></label>
 <label><input type="checkbox" checked={missions} disabled={busy} onChange={e=>setMissions(e.target.checked)}/> Optional Fleet Missions</label>
 <label><input type="checkbox" checked={specialistReady} disabled={busy} onChange={e=>setSpecialistReady(e.target.checked)}/> Specialist Hulls (Development: Organic And Capacitor Hulls Require Missions Off)</label>
 <label><input type="checkbox" checked={independentFighters} disabled={busy} onChange={e=>setIndependentFighters(e.target.checked)}/> Independent Fighter Flights (Scenario Opt-In)</label>
 <label><input type="checkbox" checked={endurance} disabled={busy} onChange={e=>setEndurance(e.target.checked)}/> Endurance</label>
 <label><input type="checkbox" checked={elimination} disabled={busy} onChange={e=>setElimination(e.target.checked)}/> Elimination Victory</label>
 </div>}
 <label><input type="checkbox" checked={advanced} disabled={busy||!template} onChange={e=>{if(e.target.checked)setJson(JSON.stringify(scenario(),null,2));setAdvanced(e.target.checked);}}/> Advanced Scenario JSON Editor</label>
 {advanced&&<><label>Scenario Definition<textarea className="campaign-json" spellCheck={false} value={json} disabled={busy} onChange={e=>setJson(e.target.value)}/></label><p className="hint">Edit Systems, Routes, Starting Fleets' Budgets, Facilities, Objectives And Economy. Independent Fighter Construction Requires A Scenario-Specific Construction Profile With Class fighter. Switching Back To Simple Setup Discards Advanced Edits.</p></>}
 <button type="submit" disabled={busy||!template||!opponent.trim()}>Create Campaign And Invite Player</button>
 </form><p className="hint">Two Human Players. The Default Border Patrol Is A Fictional Test Campaign; All Values Are Scenario-Specific.</p>
 </section>;
}
function CampaignResult({view}){
 const r=view.result;
 return <section className="panel campaign-result"><h2>{r?'Campaign '+campaignResultLabel(view):'Campaign Invitation Closed'}</h2>
 {r?<><p>{titleCase(r.reason)} · Final Pulse {r.pulse}</p><dl>{Object.entries(r.summary??{}).filter(([k])=>k!=='resources').map(([k,v])=><React.Fragment key={k}><dt>{titleCase(k.replace(/([a-z])([A-Z])/g,'$1 $2'))}</dt><dd>{v}</dd></React.Fragment>)}<dt>Remaining EP</dt><dd>{r.summary?.resources?.ep??0}</dd><dt>Remaining CP</dt><dd>{r.summary?.resources?.cp??0}</dd></dl></>:<p>No Played Campaign Result.</p>}
 <p>Campaign Complete · Historical Records Are Read Only.</p></section>;
}
function Overview({view,user,send,busy}){
 const own=view.participants.find(p=>p.id===user.id),slot=own?.role==='owner'?'alpha':'beta',obj=view.definition.objectives?.find(o=>o.slot===slot),progress=view.progression?.objectives?.find(o=>o.slot===slot);
 return <section className="panel"><div className="sectionhead"><h2>{view.name}</h2><span className="pill">{campaignResultLabel(view)}</span></div>
 <div className="campaign-metrics"><div><small>CAMPAIGN PULSE</small><strong>{view.pulse} / {view.definition.maxPulses}</strong></div><div><small>ECONOMIC POINTS</small><strong>{view.resources[0]?.ep??0}</strong></div><div><small>COMMERCE POINTS</small><strong>{view.resources[0]?.cp??0}</strong></div><div><small>OWN UNITS</small><strong>{view.units.length}</strong></div></div>
 <p>{titleCase(slot)} · {view.definition.year} · {titleCase(view.definition.visibility)} Movement · Revision {view.revision}</p>
 {obj&&<p>Objective: Hold {obj.systemId} / {obj.hexId}{progress?' · '+progress.streak+'/'+(view.definition.progression?.holdPulses??1)+' Settled Pulses':''}</p>}
 {view.status==='active'&&view.pulse===view.definition.maxPulses&&<button disabled={busy} onClick={()=>send('progression',{type:'finalise'})}>Finalise Campaign</button>}
 {view.status==='awaiting-battle'&&<p role="status">Strategic Movement Paused Until All Encounters Are Resolved.</p>}
 </section>;
}
export default function CampaignScreen({api,user,campaignId,setCampaignId,onBattle,onClose}){
 const [campaigns,setCampaigns]=useState(null),[view,setView]=useState(null),[catalog,setCatalog]=useState([]),[catalogError,setCatalogError]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[pending,setPending]=useState(null),[online,setOnline]=useState(false),[systemId,setSystem]=useState(''),[hex,setHex]=useState('');
 const alive=useRef(false),scope=useRef(campaignId),running=useRef(false),pendingRef=useRef(null),version=useRef(0);
 scope.current=campaignId;
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;version.current++;};},[]);
 function accept(v){if(alive.current&&v?.id===scope.current)setView(old=>old?.id===v.id&&old.revision>v.revision?old:v);}
 const specialistCatalogue=view?.id===campaignId&&view?.definition?.specialistReady===true;
 const missionCatalogue=view?.id===campaignId&&view?.definition?.missions===true;
 const loadCatalog=()=>{setCatalogError('');setCatalog([]);const selected=scope.current;api('/campaigns/catalog'+('?specialistReady='+(specialistCatalogue?'1':'0')+'&missions='+(missionCatalogue?'1':'0'))).then(c=>{if(alive.current&&scope.current===selected)setCatalog(c);}).catch(e=>{if(alive.current&&scope.current===selected)setCatalogError(e.message);});};
 useEffect(()=>{loadCatalog();},[api,campaignId,specialistCatalogue,missionCatalogue]);
 useEffect(()=>{if(!pending&&!busy)return;const warn=e=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[pending,busy]);
 useEffect(()=>{
  let live=true,reading=false;setView(null);setOnline(false);setError('');setNotice('');setHex('');setSystem('');
  const selected=campaignId;
  async function refresh(){if(reading)return;reading=true;try{
    if(selected){const v=await api('/campaigns/'+encodeURIComponent(selected));if(live&&scope.current===selected)accept(v);}
    else{const list=await api('/campaigns');if(live&&scope.current===selected)setCampaigns(list);}
    if(live){setOnline(true);}
   }catch(e){if(live){setOnline(false);setError(e.message);}}finally{reading=false;}}
  refresh();const timer=setInterval(refresh,3000);return()=>{live=false;clearInterval(timer);};
 },[api,campaignId]);
 function select(id){if(running.current||pendingRef.current)return;version.current++;scope.current=id;setView(null);setCampaignId(id);}
 async function execute(req){
  if(running.current)return;running.current=true;setBusy(true);setError('');setNotice('');
  const selected=scope.current,seq=version.current,valid=()=>alive.current&&scope.current===selected&&version.current===seq;
  pendingRef.current=req;setPending(req);
  try{
   const response=await api(req.path,'POST',req.body);
   if(!valid())return;
   pendingRef.current=null;setPending(null);setOnline(true);
   if(req.create){scope.current=response.id;setCampaignId(response.id);return;}
   if(response.view)accept(response.view);else{const v=await api('/campaigns/'+encodeURIComponent(selected));if(valid())accept(v);}
   if(response.battleLaunchPending)setNotice('Fight Decision Saved. Use Create / Retry Tactical Battle To Continue.');
   else setNotice(response.duplicate?'Previously Saved Command Confirmed.':'Command Saved.');
  }catch(e){
   if(!valid())return;
   // Unknown network/server outcomes keep the exact request and command ID.
   // Explicit 4xx rejection permits correction after a fresh authoritative view.
   if(e.status>=400&&e.status<500&&e.status!==408&&e.status!==429){pendingRef.current=null;setPending(null);}
   else{setOnline(false);}
   setError(e.message);
   if(selected)try{const v=await api('/campaigns/'+encodeURIComponent(selected));if(valid()){accept(v);setOnline(true);}}catch{}
  }finally{running.current=false;if(alive.current)setBusy(false);}
 }
 async function create(opponent,scenario){
  if(running.current||pendingRef.current)return;running.current=true;setBusy(true);setError('');
  try{const p=await api('/campaigns/opponent','POST',{name:opponent});if(!alive.current)return;running.current=false;await execute({create:true,path:'/campaigns',body:{commandId:crypto.randomUUID(),opponentId:p.id,scenario}});}
  catch(e){if(alive.current)setError(e.message);}finally{running.current=false;if(alive.current)setBusy(false);}
 }
 const v=view?.id===campaignId?view:null;
 const blocked=busy||!!pending||!online;
 const send=(area,command)=>{if(!v||blocked||running.current)return;execute(requestFor(v,area,command,crypto.randomUUID()));};
 const actions=v&&!v.invitation?campaignActions(v,user.id):null;
 return <div className="campaign-page"><div className="campaign-toolbar"><h2>Tactical Campaign</h2><span role="status">{online?'Connected':'Connecting / Offline'}</span><button className="secondary" disabled={busy||!!pending} onClick={()=>select('')}>Campaign List</button><button className="secondary" disabled={busy||!!pending} onClick={onClose}>Battle Lobby</button></div>
 {error&&<p role="alert" className="error">{error}</p>}
 {notice&&<p role="status" className="success">{notice}</p>}
 {pending&&!busy&&<section className="panel"><h3>Unconfirmed Command</h3><p>The Server May Have Saved This Command. Retry The Exact Same Request; Do Not Submit A New One.</p><button onClick={()=>execute(pending)}>Retry Saved Request</button><button className="secondary" onClick={()=>{if(window.confirm('Discard the unconfirmed request? The server may already have saved it. Review the latest campaign state before issuing another command.')){pendingRef.current=null;setPending(null);setNotice('Request Discarded. Check Current Saved State.');}}}>Discard Request</button></section>}
 {catalogError&&<p role="alert" className="error">{catalogError}<button className="secondary" onClick={loadCatalog}>Retry Ship Catalogue</button></p>}
 {!campaignId?<><section className="panel"><h2>Saved Campaigns And Invitations</h2>{campaigns===null?<p role="status">Loading Campaigns…</p>:campaigns.length?campaigns.map(c=><div className="campaign-order" key={c.id}><strong>{c.name}</strong><p>{titleCase(c.status)}</p><button disabled={blocked} onClick={()=>select(c.id)}>Open Campaign</button></div>):<p>No Campaigns Yet.</p>}</section><CreateCampaign api={api} create={create} busy={blocked}/></>:!v?<p role="status">Loading Campaign…</p>:v.invitation?<section className="panel"><h2>{v.name}</h2>{v.status==='completed'?<p>Invitation Closed.</p>:<><p>You Have Been Invited To A Tactical Campaign.</p><button disabled={blocked} onClick={()=>send('setup',{type:'accept'})}>Accept Invitation</button><button disabled={blocked} className="secondary" onClick={()=>send('setup',{type:'decline'})}>Decline Invitation</button></>}</section>:<>
 <Overview view={v} user={user} send={send} busy={blocked}/>
 {v.status==='completed'&&<CampaignResult view={v}/>}
 <div className="campaign-columns"><div>
 <StrategicMap view={v} systemId={systemId} setSystem={setSystem} hex={hex} setHex={setHex}/>
 {v.status==='setup'&&<SetupPanel key={v.id+':'+JSON.stringify(v.units.map(u=>[u.id,u.purchase,u.taskForceId]))} view={v} user={user} catalog={catalog} send={send} busy={blocked}/>}
 {v.status==='active'&&<OrdersPanel key={v.id+':'+v.pulse} view={v} actions={actions} send={send} busy={blocked}/>}
 <EncountersPanel view={v} send={send} busy={blocked} onBattle={onBattle}/>
 </div><div><FleetPanel view={v} catalog={catalog}/>
 {(v.definition.economy||v.definition.logistics)&&v.status!=='setup'&&<ServicesPanel key={v.id} view={v} user={user} catalog={catalog} send={send} busy={blocked} enabled={actions.service}/>}
 </div></div>
 <section className="panel"><h2>Campaign Journal</h2><ol className="campaign-journal">{v.journal.map((e,i)=><li key={i}>{e.message??titleCase(e.type)}</li>)}</ol></section>
 </>}
 </div>;
}
