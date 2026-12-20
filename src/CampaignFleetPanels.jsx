import React,{useState} from 'react';
import {ownSlot,where,titleCase,shipDraft} from './campaign-ui.mjs';
import ShipSystems from './ShipSystems.jsx';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {FIGHTER_CATALOG,fighterOptionsForCarrier,fighterPurchaseLimit,fighterPurchaseIsIndividual} from '../shared/fighter-catalog.mjs';
import {availableInBattleYear,fleetHullAvailableInYear} from '../shared/battle-year.mjs';
import {campaignFighterMaintenanceSupported} from '../shared/campaign-fighter-maintenance.mjs';
import {independentFighterCatalog} from '../shared/campaign-fighters.mjs';
import {fleetEntryPoints} from '../shared/fleet-setup.mjs';
const same=(a,b)=>a?.kind==='system'&&a.systemId===b?.systemId&&a.hexId===b?.hexId;
const newId=()=>crypto.randomUUID();
const byId=(xs,id)=>xs.find(x=>x.id===id);
const nameFor=(catalog,id)=>byId(catalog,id)?.name??byId(FIGHTER_CATALOG,id)?.name??id;
function Select({label,value,onChange,items,disabled=false,empty='Choose…'}){
 return <label>{label}<select aria-label={label} value={value} disabled={disabled} onChange={e=>onChange(e.target.value)}><option value="">{empty}</option>{items.map(x=><option key={x.id} value={x.id}>{x.label??x.name??x.id}</option>)}</select></label>;
}
export function PurchaseEditor({catalog,side,year,onAdd,disabled=false,deployments=[]}){
 const [faction,setFaction]=useState(side.faction??''),[hull,setHull]=useState(''),[deployment,setDeployment]=useState('0'),[options,setOptions]=useState('{}'),[error,setError]=useState('');
 const available=catalog.filter(h=>h.selectable&&h.automaticCombatReady&&(!side.faction||h.faction===side.faction)&&fleetHullAvailableInYear(getBuiltinShip(h.id),year,id=>FIGHTER_CATALOG.find(f=>f.id===id)));
 const factions=[...new Set(available.map(h=>h.faction))].sort();
 const ships=available.filter(h=>!faction||h.faction===faction),chosen=byId(ships,hull),profile=chosen&&getBuiltinShip(chosen.id);
 let parsed=null,estimate=null;
 try{const p=JSON.parse(options);if(p&&!Array.isArray(p)&&typeof p==='object'){parsed=p;if(chosen)estimate=fleetEntryPoints({...p,catalogId:hull});}}catch{}
 const fighterChoices=profile?fighterOptionsForCarrier(profile).filter(f=>availableInBattleYear(f,year)):[];
 const safeFlightSelection=parsed?.fighterFlights&&typeof parsed.fighterFlights==='object'&&!Array.isArray(parsed.fighterFlights)&&Object.values(parsed.fighterFlights).every(n=>Number.isSafeInteger(n)&&n>=0)?parsed.fighterFlights:{};
 const flightLimit=f=>{try{return Math.max(safeFlightSelection[f.id]??0,fighterPurchaseLimit(profile,f,safeFlightSelection));}catch{return 0;}};
 function changeFlight(id,n){if(!parsed)return;const fighterFlights={...safeFlightSelection};if(n===0)delete fighterFlights[id];else fighterFlights[id]=n;setOptions(JSON.stringify({...parsed,fighterFlights},null,2));}
 return <div className="campaign-order">
 <Select label="Faction" value={faction} onChange={v=>{setFaction(v);setHull('');}} items={factions.map(id=>({id}))} disabled={disabled||!!side.faction} empty="All Eligible Factions"/>
 <Select label="Ship" value={hull} onChange={v=>{setHull(v);setOptions('{}');}} items={ships.map(h=>({id:h.id,label:h.name+' · '+h.combatPoints+' CPV'}))} disabled={disabled}/>
 {deployments.length>0&&<label>Starting Hex<select disabled={disabled} value={deployment} onChange={e=>setDeployment(e.target.value)}>{deployments.map((x,i)=><option key={i} value={i}>{x.systemId} / {x.hexId}</option>)}</select></label>}
 {chosen&&<p>{chosen.name} · {titleCase(chosen.class)} · {estimate??chosen.combatPoints} Estimated Points</p>}
 {parsed&&fighterChoices.length>0&&<details open><summary>Carrier Fighter Complement</summary>{fighterChoices.map(f=><label key={f.id}>{f.name} · {fighterPurchaseIsIndividual(f)?'Individual Craft':'Flights'}<input type="number" min="0" max={flightLimit(f)} step="1" value={safeFlightSelection[f.id]??0} disabled={disabled} onChange={e=>{const n=Number(e.target.value);if(Number.isSafeInteger(n)&&n>=0)changeFlight(f.id,n);}}/></label>)}</details>}
 <details><summary>Optional Purchase Configuration</summary><p className="hint">For specialist carrier flights, missile loads, boarding and other reviewed purchase options, enter the existing fleet purchase fields as JSON. The server validates all options and costs. Leave as an empty object for a standard hull.</p><label>Purchase Options<textarea disabled={disabled} value={options} onChange={e=>setOptions(e.target.value)}/></label></details>
 {error&&<p role="alert" className="error">{error}</p>}
 <button disabled={disabled||!chosen} onClick={()=>{try{const p=JSON.parse(options);if(!p||Array.isArray(p)||typeof p!=='object')throw Error('Purchase options must be an object');const allowed=['fighterFlights','fighterAmmo','combatFlyers','boarding','missileLoadout','hangarConversions','fleetService','firstOneEra','baseRotation','satelliteControl'];if(Object.keys(p).some(k=>!allowed.includes(k)))throw Error('Unknown purchase option');setError('');onAdd({...p,catalogId:hull,...(deployments.length?deployments[Number(deployment)]:{})});}catch(e){setError(e.message);}}}>{deployments.length?'Add Ship To Fleet':'Select Construction Hull'}</button>
 </div>;
}
function IndependentFlightEditor({side,year,onAdd,disabled,deployments=[]}){
 const [selected,setSelected]=useState(''),[location,setLocation]=useState('0');
 const choices=independentFighterCatalog().filter(f=>(!side.faction||side.faction===f.faction)&&availableInBattleYear(f,year));
 const chosen=byId(choices,selected);
 return <div className="campaign-order"><h3>Independent Fighter Flight</h3>
 <Select label="Flight" value={selected} onChange={setSelected} items={choices.map(f=>({id:f.id,label:f.name+' · '+f.fullFlightCombatPoints+' CPV'}))} disabled={disabled}/>
 {deployments.length>0&&<label>Starting Hex<select value={location} onChange={e=>setLocation(e.target.value)} disabled={disabled}>{deployments.map((x,i)=><option key={i} value={i}>{x.systemId} / {x.hexId}</option>)}</select></label>}
 <button disabled={disabled||!chosen} onClick={()=>onAdd({catalogId:selected,kind:'fighter',...(deployments.length?deployments[Number(location)]:{})})}>{deployments.length?'Add Fighter Flight':'Select Fighter Construction'}</button>
 <p className="hint">Six Fighters · Local Combat Movement Only · Two-Pulse Endurance When Enabled</p></div>;
}
export function SetupPanel({view,user,catalog,send,busy}){
 const side=view.definition.sides.find(x=>x.slot===ownSlot(view,user.id));
 const [drafts,setDrafts]=useState(()=>view.units.map(u=>shipDraft(u,byId(view.taskForces,u.taskForceId))));
 const [configIndex,setConfigIndex]=useState(null);
 const shipDrafts=drafts.filter(p=>p.kind!=='fighter'),flightDrafts=drafts.filter(p=>p.kind==='fighter');
 const basePoints=drafts.reduce((n,p)=>n+(p.kind==='fighter'?byId(independentFighterCatalog(),p.catalogId)?.fullFlightCombatPoints??0:byId(catalog,p.catalogId)?.combatPoints??0),0);
 return <section className="panel"><h2>Campaign Fleet Preparation</h2><p>{titleCase(side.slot)} · {view.definition.year} · {side.budget} Point Budget</p>
 {view.setup.consent.map(p=><p key={p.id}>{p.id===user.id?'You':'Opponent'} · {p.accepted?p.ready?'Fleet Ready':'Preparing Fleet':'Invitation Pending'}</p>)}
 <PurchaseEditor catalog={catalog} side={side} year={view.definition.year} disabled={busy||shipDrafts.length>=17} deployments={side.deployment} onAdd={p=>setDrafts(old=>[...old,p])}/>
 {view.definition.independentFighters&&<IndependentFlightEditor side={side} year={view.definition.year} disabled={busy||flightDrafts.length>=17} deployments={side.deployment} onAdd={p=>setDrafts(old=>[...old,p])}/>}
 <h3>Deployment</h3><p>{shipDrafts.length}/17 Ships · {flightDrafts.length}/17 Independent Flights · At Least {basePoints} Base Points (Final Cost Validated On Save)</p>
 {drafts.map((p,i)=><div className="campaign-order" key={i}><strong>{nameFor(catalog,p.catalogId)}</strong><p>{p.systemId} / {p.hexId}</p><button className="secondary" disabled={busy} onClick={()=>setDrafts(old=>old.filter((_,j)=>j!==i))}>Remove Unit</button></div>)}
 <button disabled={busy||!drafts.length} onClick={()=>send('setup',{type:'deploy',ships:shipDrafts,...(flightDrafts.length?{fighters:flightDrafts.map(({kind,...p})=>p)}:{})})}>Save Private Fleet</button>
 <button className="secondary" disabled={busy} onClick={()=>setDrafts(view.units.map(u=>shipDraft(u,byId(view.taskForces,u.taskForceId))))}>Restore Saved Fleet</button>
 {view.participants.find(p=>p.id===user.id)?.role==='owner'&&<button disabled={busy||!view.setup.consent.every(p=>p.accepted&&p.ready)||JSON.stringify(drafts)!==JSON.stringify(view.units.map(u=>shipDraft(u,byId(view.taskForces,u.taskForceId))))} onClick={()=>send('setup',{type:'start'})}>Start Campaign</button>}
 </section>;
}
export function FleetPanel({view,catalog}){
 const [sheet,setSheet]=useState('');
 const u=byId(view.units,sheet),h=u&&byId(catalog,u.catalogId),p=u?.condition;
 // Use the existing SCS read-only preview and authoritative strategic damage.
 // Never initialise a new tactical trial or re-roll prior damage in the UI.
 const ship=u&&h?{id:u.id,label:h.name,owner_id:u.ownerId,public_state:{libraryId:u.catalogId,damage:p?.condition?.damage,hangarConversions:u.purchase?.hangarConversions}}:null;
 return <section className="panel"><h2>Fleet And Ship Condition</h2>
 {view.taskForces.map(f=><div key={f.id} className="campaign-order"><h3>{f.id}</h3><p>{where(f.location)} · {titleCase(f.mission??'combat')}{f.retreat?' · Retreat Required':''}</p>
 {view.units.filter(u=>u.taskForceId===f.id).map(u=>{const p=u.condition,damage=p?.condition?.damage,marks=Object.entries(damage?.tracks??{}).filter(([,x])=>x.marked>0);return <div className="campaign-unit" key={u.id}><strong>{nameFor(catalog,u.catalogId)}</strong><p>{u.combatPoints??'—'} CPV · {u.kind==='fighter'?(p?.flight?.fighters.length??6)+' Surviving Fighters':p?.initial?'Initial Condition':marks.length+' Damaged Tracks'} · Endurance {u.enduranceAge??0} · Fatigue −{u.endurancePenalty??0}{u.enduranceImmobile?' · Immobile':''}</p>
 {marks.length>0&&<details><summary>Damaged Systems</summary>{marks.map(([id,t])=><p key={id}>{titleCase(id)} · {t.marked} Boxes</p>)}</details>}
 {p?.condition?.repairCriticals?.some(c=>c.completedTurn===undefined)&&<details><summary>Recorded Critical Effects</summary>{p.condition.repairCriticals.filter(c=>c.completedTurn===undefined).map(c=><p key={c.id}>{c.label??titleCase(c.systemId)}</p>)}</details>}
 {p?.version===1&&u.kind==='ship'&&<p>Surviving Carrier Complement: {p.fighterFlights.reduce((n,f)=>n+f.fighters.length,0)} Fighters · {p.shuttles.length} Craft</p>}
 {p?.version===1&&u.kind==='ship'&&<details><summary>Saved Inventory</summary><pre>{JSON.stringify(p.inventory,null,2)}</pre></details>}
 {byId(catalog,u.catalogId)&&<button className="secondary" onClick={()=>setSheet(u.id)}>View Ship Control Sheet</button>}</div>;})}
 </div>)}
 {!view.units.length&&<p>No Operational Units.</p>}
 {ship&&<ShipSystems ship={ship} preview={true} turn={p?.sourceTurn??1} shuttles={(p?.shuttles??[]).map(x=>({...x,carrierId:u.id}))} fighterFlights={(p?.fighterFlights??[]).map(x=>({...x,carrierId:u.id}))} onClose={()=>setSheet('')}/>}
 </section>;
}
export function ServicesPanel({view,user,catalog,send,busy,enabled}){
 const slot=ownSlot(view,user.id),side=view.definition.sides.find(x=>x.slot===slot),facilities=view.definition.facilities.filter(f=>f.slot===slot);
 const [maintenanceUnit,setMaintenanceUnit]=useState(''),[maintenanceFlight,setMaintenanceFlight]=useState(''),[maintenanceBase,setMaintenanceBase]=useState(''),[maintenanceDonor,setMaintenanceDonor]=useState('');
 const [transferCarrier,setTransferCarrier]=useState(''),[transferFlight,setTransferFlight]=useState(''),[transportUnit,setTransportUnit]=useState('');
 const [purchase,setPurchase]=useState(null),[yard,setYard]=useState(''),[cp,setCp]=useState('0'),[unitId,setUnitId]=useState(''),[mode,setMode]=useState('self'),[systemId,setSystemId]=useState(''),[section,setSection]=useState(''),[provider,setProvider]=useState(''),[repairCp,setRepairCp]=useState('0'),[convoyFleet,setConvoyFleet]=useState(''),[convoyRoute,setConvoyRoute]=useState(''),[towFleet,setTowFleet]=useState(''),[dockBase,setDockBase]=useState('');
 const u=byId(view.units,unitId),f=u&&byId(view.taskForces,u.taskForceId),h=u&&byId(catalog,u.catalogId);
 const serviceHulls=view.definition.logistics?.serviceHulls??[];
 const providers=[...facilities.filter(y=>y.repairCapacity>0&&same(f?.location,y)).map(y=>({id:'facility:'+y.id,label:y.id})),...view.units.filter(v=>v.id!==unitId&&serviceHulls.some(x=>x.catalogId===v.catalogId&&x.repairCapacity>0)&&same(f?.location,byId(view.taskForces,v.taskForceId)?.location)).map(v=>({id:'unit:'+v.id,label:nameFor(catalog,v.catalogId)+' · '+v.id}))];
 const disabled=busy||!enabled,number=x=>x!==''&&Number.isSafeInteger(Number(x))&&Number(x)>=0;
 const eligibleSystems=(h?.systems??[]).filter(s=>s.kind!=='structure'&&(u.condition.condition?.damage?.tracks?.[s.id]?.marked??0)<s.boxes&&((u.condition.condition?.damage?.tracks?.[s.id]?.marked??0)>0||u.condition.condition?.repairCriticals?.some(c=>c.systemId===s.id&&c.completedTurn===undefined)));
 const carrier=view.units.find(u=>u.id===transferCarrier&&u.kind==='ship'),carrierFleet=carrier&&byId(view.taskForces,carrier.taskForceId);
 const liberatedFighters=view.units.flatMap(u=>(u.condition.captives??[]).filter(x=>x.kind==='fighter'&&x.craft.owner_id===u.ownerId).map(x=>({...x.craft,donorId:u.id,location:byId(view.taskForces,u.taskForceId)?.location})));
 const fieldFighters=view.battleLinks.flatMap(b=>(b.craft??[]).filter(x=>x.disposition==='recovered-awaiting-transport'&&x.flight&&x.location&&!x.transportReceipt).map(x=>({...x,encounterId:b.encounterId})));
 const localFlights=view.units.filter(u=>u.kind==='fighter'&&same(byId(view.taskForces,u.taskForceId)?.location,carrierFleet?.location));
 const carriedFlights=carrier?.condition.fighterFlights?.filter(f=>independentFighterCatalog().some(d=>d.id===f.flightType)&&f.fighters.length&&f.fighters.every(x=>!x.destroyed&&!x.lost&&!x.droppedOut&&!x.repairing))??[];
 const mu=byId(view.units,maintenanceUnit),ml=mu&&byId(view.taskForces,mu.taskForceId)?.location,mp=view.definition.logistics?.fighterMaintenance;
 const maintenanceFlights=(mu?.condition.fighterFlights??[]).filter(f=>FIGHTER_CATALOG.some(d=>d.id===f.flightType&&campaignFighterMaintenanceSupported(d)));
 const maintenanceBases=facilities.filter(y=>y.repairCapacity>0&&same(ml,y));
 const donors=view.units.filter(v=>mu?.kind==='fighter'&&v.kind==='fighter'&&v.id!==mu.id&&v.catalogId===mu.catalogId&&same(byId(view.taskForces,v.taskForceId)?.location,ml));
 const losses=[...(view.logistics?.losses??[]),...(view.logistics?.discoveredDerelicts??[]).map(x=>({...x,recoveryStatus:'unclaimed'}))];
 return <section className="panel"><h2>Logistics And Production</h2>
 <p>{view.resources[0]?.ep??0} EP · {view.resources[0]?.cp??0} CP</p>
 {!enabled&&view.status==='active'&&<p className="hint">Service Orders Are Available Before Saving Fleet Orders.</p>}
 {view.definition.economy&&<details open><summary>Construction</summary><PurchaseEditor catalog={catalog.filter(h=>view.definition.economy.construction.some(p=>p.class===h.class))} side={side} year={view.definition.year} disabled={disabled} onAdd={setPurchase}/>
 {view.definition.independentFighters&&view.definition.economy.construction.some(p=>p.class==='fighter')&&<IndependentFlightEditor side={side} year={view.definition.year} disabled={disabled} onAdd={setPurchase}/>}
 {purchase&&<p>Selected: {nameFor(catalog,purchase.catalogId)}</p>}
 <Select label="Shipyard" value={yard} onChange={setYard} disabled={disabled} items={facilities.filter(y=>y.productionCapacity>0)}/>
 <label>Commerce Points Contribution<input type="number" min="0" step="1" value={cp} disabled={disabled} onChange={e=>setCp(e.target.value)}/></label>
 <button disabled={disabled||!purchase||!yard||!number(cp)} onClick={()=>send('economy',{type:'build',queueId:newId(),facilityId:yard,purchase,cp:Number(cp)})}>Order Construction</button>
 <p className="hint">{titleCase(view.definition.payment)} Payment · Final Price And Duration Confirmed By Server.</p></details>}
 {view.definition.economy&&view.definition.missions&&<details><summary>Commerce Convoys</summary>
 <Select label="Task Force" value={convoyFleet} onChange={setConvoyFleet} disabled={disabled} items={view.taskForces.filter(f=>!f.fighterOnly).map(f=>({id:f.id,label:f.id+' · '+where(f.location)}))}/>
 <Select label="Trade Route" value={convoyRoute} onChange={setConvoyRoute} disabled={disabled} items={view.definition.economy.convoys.filter(r=>r.slot===slot).map(r=>({id:r.id,label:r.id+' · '+r.cp+' CP'}))}/>
 {view.definition.economy.convoys.filter(r=>r.slot===slot).map(r=><p key={r.id}>{r.id}: {r.stops.map(x=>x.systemId+'/'+x.hexId).join(' → ')}</p>)}
 <button disabled={disabled||!convoyFleet||!convoyRoute} onClick={()=>send('economy',{type:'assign-convoy',taskForceId:convoyFleet,routeId:convoyRoute})}>Assign Convoy Route</button><button className="secondary" disabled={disabled||!convoyFleet} onClick={()=>send('economy',{type:'clear-convoy',taskForceId:convoyFleet})}>Clear Route</button>
 {view.taskForces.filter(f=>f.convoy).map(f=><p key={f.id}>{f.id}: {f.convoy.routeId} · Stop {f.convoy.index+1}</p>)}</details>}
 {view.definition.logistics&&<details open><summary>Repairs And Supply</summary>
 <Select label="Ship" value={unitId} onChange={v=>{setUnitId(v);setSystemId('');setSection('');setProvider('');}} disabled={disabled} items={view.units.filter(u=>u.kind==='ship').map(u=>({id:u.id,label:nameFor(catalog,u.catalogId)+' · '+u.id}))}/>
 {u&&<><p>{where(f?.location)} · Endurance {u.enduranceAge??0} · Fatigue −{u.endurancePenalty??0}</p><label>Repair Type<select disabled={disabled} value={mode} onChange={e=>setMode(e.target.value)}><option value="self">Self Repair</option><option value="facility">Facility / Repair Ship</option></select></label>
 {mode==='self'?<Select label="Surviving Damaged System" value={systemId} onChange={setSystemId} disabled={disabled} items={eligibleSystems.map(s=>({id:s.id,label:titleCase(s.id)}))}/>:<>
 <Select label="Structure Section" value={section} onChange={setSection} disabled={disabled} items={[...new Set((h?.systems??[]).filter(s=>s.kind==='structure').map(s=>s.section))].map(id=>({id,label:titleCase(id)}))}/>
 <Select label="Repair Provider" value={provider} onChange={setProvider} disabled={disabled} items={providers}/>
 <label>Commerce Points Contribution<input type="number" min="0" step="1" disabled={disabled} value={repairCp} onChange={e=>setRepairCp(e.target.value)}/></label></>}
 <button disabled={disabled||u.condition.version!==1||(mode==='self'?!systemId:!section||!provider||!number(repairCp))} onClick={()=>send('logistics',{type:'repair',queueId:newId(),unitId,mode,...(mode==='self'?{systemId}:{section,...(provider.startsWith('facility:')?{facilityId:provider.slice(9)}:{serviceUnitId:provider.slice(5)}),cp:Number(repairCp)})})}>Schedule Repair</button>
 {view.definition.endurance&&<><p>Endurance Loss Policy: {titleCase(u.enduranceLossPolicy??'abandon')}</p><button className="secondary" disabled={disabled} onClick={()=>send('logistics',{type:'derelict-policy',unitId,choice:'abandon'})}>Abandon If Exhausted</button><button className="secondary" disabled={disabled} onClick={()=>send('logistics',{type:'derelict-policy',unitId,choice:'self-destruct'})}>Self-Destruct If Exhausted</button></>}
 </>}
 <p className="hint">Remain Stationary At A Friendly Supply Point For One Full Pulse. Resupply Is Automatic; Finite Ammunition Is Not Restored.</p></details>}
 {mp&&<details><summary>Fighter Overhaul And Replenishment</summary>
 <p className="hint">Scenario Rate: {mp.boxesPerPulse} Work Points Per Pulse · {mp.epPerBox} EP Or CP Per Work Point. Recombine Existing Airframes Without Creating Replacements.</p>
 <Select label="Fighter Unit Or Prepared Carrier" value={maintenanceUnit} onChange={v=>{setMaintenanceUnit(v);setMaintenanceFlight('');setMaintenanceBase('');setMaintenanceDonor('');}} disabled={disabled} items={view.units.filter(v=>v.kind==='fighter'||v.condition.version===1&&v.condition.fighterFlights?.length).map(v=>({id:v.id,label:nameFor(catalog,v.catalogId)+' · '+v.id}))}/>
 <Select label="Fighter Maintenance Base" value={maintenanceBase} onChange={setMaintenanceBase} disabled={disabled} items={maintenanceBases}/>
 {mu?.kind==='ship'&&<Select label="Flight To Overhaul" value={maintenanceFlight} onChange={setMaintenanceFlight} disabled={disabled} items={maintenanceFlights.map(f=>({id:f.id,label:nameFor(catalog,f.flightType)+' · '+f.fighters.length+' Fighters'}))}/>}
 <button disabled={disabled||!mu||mu.condition.version!==1||!maintenanceBase||mu.kind==='ship'&&!maintenanceFlight} onClick={()=>send('logistics',{type:'repair-fighters',queueId:newId(),unitId:maintenanceUnit,facilityId:maintenanceBase,...(mu.kind==='ship'?{flightId:maintenanceFlight}:{})})}>Schedule Fighter Overhaul</button>
 {mu?.kind==='fighter'&&<><Select label="Donor Flight" value={maintenanceDonor} onChange={setMaintenanceDonor} disabled={disabled} items={donors.map(v=>({id:v.id,label:nameFor(catalog,v.catalogId)+' · '+v.id}))}/><button disabled={disabled||!maintenanceBase||!maintenanceDonor} onClick={()=>send('logistics',{type:'combine-fighters',unitId:maintenanceUnit,donorId:maintenanceDonor,facilityId:maintenanceBase})}>Replenish From Donor Flight</button></>}
 </details>}
 {view.definition.logistics&&(fieldFighters.length>0||liberatedFighters.length>0)&&<details open><summary>Field Fighter Recovery</summary>
 <p>Recover Saved Aircraft At Their Battle Hex. Aircraft Retain Damage And Spent Ammunition.</p>
 <Select label="Recovery Carrier" value={transferCarrier} onChange={setTransferCarrier} disabled={disabled} items={view.units.filter(v=>v.kind==='ship'&&v.condition.version===1).map(v=>({id:v.id,label:nameFor(catalog,v.catalogId)+' · '+v.id}))}/>
 {liberatedFighters.map(x=><div className="campaign-order" key={x.donorId+':'+x.id}><p>{nameFor(catalog,x.flightType)} · Liberated · {where(x.location)}</p><button disabled={disabled||!carrier||!same(carrierFleet?.location,x.location)} onClick={()=>send('logistics',{type:'recover-captive-fighter',carrierId:transferCarrier,donorId:x.donorId,craftId:x.id})}>Recover Liberated Fighter</button></div>)}
 {fieldFighters.map(x=><div className="campaign-order" key={x.encounterId+':'+x.craftId+':'+x.slot}><p>{nameFor(catalog,x.flightType)} · Slot {x.slot} · {where(x.location)} · Damage {x.fighter.damage}</p><button disabled={disabled||!carrier||!same(carrierFleet?.location,x.location)} onClick={()=>send('logistics',{type:'recover-field-fighter',carrierId:transferCarrier,encounterId:x.encounterId,craftId:x.craftId,slot:x.slot})}>Recover Fighter</button></div>)}</details>}
 {view.definition.logistics&&view.definition.independentFighters&&<details><summary>Fighter Transport</summary>
 <p className="hint">Embark Or Disembark At A Friendly Facility. Prepare An Initial Carrier Before Its First Transfer. Saved Complement And Hangar Capacity Are Validated By The Server. Transfers Do Not Repair Or Replace Fighters.</p>
 <Select label="Carrier" value={transferCarrier} onChange={v=>{setTransferCarrier(v);setTransferFlight('');setTransportUnit('');}} disabled={disabled} items={view.units.filter(u=>u.kind==='ship').map(u=>({id:u.id,label:nameFor(catalog,u.catalogId)+' · '+u.id}))}/>
 {carrier?.condition.initial===true&&<button disabled={disabled} onClick={()=>send('logistics',{type:'prepare-carrier',carrierId:transferCarrier})}>Prepare Carrier Complement</button>}
 <Select label="Local Independent Flight" value={transportUnit} onChange={setTransportUnit} disabled={disabled} items={localFlights.map(u=>({id:u.id,label:nameFor(catalog,u.catalogId)+' · '+u.id}))}/>
 <button disabled={disabled||!carrier||carrier.condition.version!==1||!transportUnit} onClick={()=>send('logistics',{type:'embark-fighters',carrierId:transferCarrier,unitId:transportUnit})}>Embark Flight</button>
 <Select label="Carried Flight" value={transferFlight} onChange={setTransferFlight} disabled={disabled} items={carriedFlights.map(f=>({id:f.id,label:nameFor(catalog,f.flightType)+' · '+f.fighters.length+' Fighters'}))}/>
 <button disabled={disabled||!carrier||!transferFlight} onClick={()=>send('logistics',{type:'disembark-fighters',carrierId:transferCarrier,flightId:transferFlight,transferId:newId()})}>Disembark Flight</button>
 </details>}
 <h3>Repair And Construction Queues</h3>
 {view.queues.map(q=><div className="campaign-order" key={q.id}><p>{titleCase(q.kind)} · {q.catalogId?nameFor(catalog,q.catalogId):q.unitId} · {titleCase(q.status)} · {q.progress}/{q.duration} Pulses</p><p>{q.paidEP??0} EP / {q.paidCP??0} CP Paid · {q.cost??0} Total</p>{['repairing','building'].includes(q.status)&&<button disabled={disabled} className="secondary" onClick={()=>{if(window.confirm('Cancel this job? Spent points are not refunded.'))send(q.kind==='repair'?'logistics':'economy',{type:q.kind==='repair'?'cancel-repair':'cancel-build',queueId:q.id});}}>Cancel Job</button>}{q.kind==='construction'&&q.status==='ready'&&<button disabled={disabled} onClick={()=>send('economy',{type:'deploy-reinforcement',queueId:q.id})}>Deploy Reinforcement</button>}</div>)}
 {view.definition.logistics&&<details><summary>Derelict Recovery</summary>
 <Select label="Recovery Fleet" value={towFleet} onChange={setTowFleet} disabled={disabled} items={view.taskForces.filter(f=>!f.fighterOnly).map(f=>({id:f.id,label:f.id+' · '+where(f.location)}))}/>
 <Select label="Recommissioning Base" value={dockBase} onChange={setDockBase} disabled={disabled} items={facilities.filter(y=>y.repairCapacity>0||y.productionCapacity>0)}/>
 {losses.map(x=><div key={x.id} className="campaign-order"><p>{x.unitId??x.id} · {where(x.location)} · {titleCase(x.recoveryStatus??x.disposition)}</p>{x.recoveryStatus==='unclaimed'&&<button disabled={disabled||!towFleet} onClick={()=>send('logistics',{type:'claim-derelict',lossId:x.id,taskForceId:towFleet})}>Claim Derelict</button>}{x.recoveryStatus==='towing'&&<button disabled={disabled||!dockBase} onClick={()=>send('logistics',{type:'dock-derelict',lossId:x.id,facilityId:dockBase})}>Dock At Base</button>}{x.recoveryStatus==='recommissioning'&&<p>{x.progress}/{x.duration} Pulses</p>}{x.recoveryStatus==='ready'&&<button disabled={disabled} onClick={()=>send('logistics',{type:'release-derelict',lossId:x.id})}>Release Ship</button>}</div>)}
 {!losses.length&&<p>No Known Derelicts Or Endurance Losses.</p>}</details>}
 </section>;
}
