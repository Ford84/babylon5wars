import {compulsoryEWForHull,validateCompulsoryDefensiveEW} from '../shared/compulsory-defensive-ew.mjs';
import {npcHostile} from '../shared/battle-ai-scenario.mjs';
import {graviticShieldConfig,graviticEmitterOnline} from '../shared/gravitic-shields.mjs';
import {isLightCombatVessel,validateLcvEW} from '../shared/lcv-rules.mjs';
import {purchasedUsableEW} from '../shared/sensor-arrays.mjs';
import {hasBackupCommand,availableCommandSystems,currentCommandSystem,chooseCommandSystem} from '../shared/command-systems.mjs';
import {crewFor} from '../shared/crew-rules.mjs';
import {weaponType} from '../shared/weapon-types.mjs';
import {adaptiveOptions} from '../shared/adaptive-armour.mjs';
import React,{useState} from 'react';
import {hullProfile} from '../shared/vorchar.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';
import {elintBudget,validateElint,ewKey,fixedEWForUnits,individualFighterEW} from '../shared/elint.mjs';
import {hexDistance} from '../shared/phases.mjs';
const sum=m=>Object.values(m||{}).reduce((a,b)=>a+b,0);
function Amount({label,value=0,max,min=1,onChange}){const choices=[0,...Array.from({length:Math.max(0,max-min+1)},(_,i)=>i+min)];if(!choices.includes(value))choices.push(value);return <label>{label}<select aria-label={label} value={value} onChange={e=>onChange(Number(e.target.value))}>{choices.sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n}</option>)}</select></label>;}
export function EWActions(props){
 const {t,busy}=props,hull=hullProfile(t.libraryId),systems=availableCommandSystems(hull,t),backup=hasBackupCommand(hull);
 const [chosen,setChosen]=useState(()=>currentCommandSystem(hull,t));
 if(!backup)return <EWAllocation {...props}/>;
 const id=systems.some(s=>s.id===chosen)?chosen:currentCommandSystem(hull,t),preview=chooseCommandSystem(hull,t,id);
 return <>{systems.length>0?<label>Active Command &amp; Control<select value={id} disabled={busy} onChange={event=>setChosen(event.target.value)}>{systems.map(s=><option key={s.id} value={s.id}>{s.displayName||s.id.replaceAll('_',' ')} · {t.condition.damage.tracks[s.id]?.marked??0}/{s.boxes} Damage</option>)}</select></label>:<p>All Command &amp; Control Systems Destroyed.</p>}<EWAllocation key={id??'none'} {...props} t={preview} send={c=>props.send({...c,commandSystemId:id})}/></>;
}
function EWAllocation({t,ship,turn,detail,send,busy}){
 const hull=hullProfile(t.libraryId),crew=crewFor(hull),e=effectiveCondition(t,turn),scout=!!hullProfile(t.libraryId)?.elint,available=e.sensorStrength+(purchasedUsableEW(e,t.powerAllocation)),limit=e.offensiveLimited?Math.floor(available/2):available;
 const compulsory=compulsoryEWForHull(hull,t,{available,terrainType:detail.scenario?.terrainType,ewLock:e.ewLock});
 const units=[...detail.ships.filter(x=>!x.withdrawn&&!x.public_state.condition.shipDestroyed),...(detail.shuttles||[]).filter(x=>x.status==='deployed'),...(detail.fighterFlights||[]).filter(x=>x.status==='deployed'&&(x.owner_id!==ship.owner_id||scout&&individualFighterEW(x)))];
 const groups=[...new Map(units.map(x=>[ewKey(x),{...x,id:ewKey(x),label:x.kind==='shuttle'?'Shuttle Group · '+detail.ships.find(y=>y.id===x.carrierId)?.label:x.label}])).values()];
 const enemies=groups.filter(x=>x.owner_id!==ship.owner_id&&(!detail.scenario?.npcScenario||npcHostile(detail.scenario.npcScenario,ship.owner_id,x.owner_id))),friends=groups.filter(x=>x.owner_id===ship.owner_id&&x.id!==ship.id);
 const g=graviticShieldConfig(hull),projectors=Object.values(g?.emitters??{}).filter(x=>x.projector&&graviticEmitterOnline(g,t.advancedSystems,t.powerAllocation,x.id,turn,e.destroyedSystems,t.powerAllocation?.deactivated??[]));
 const friendlyTargets=[...units,...(detail.fighterFlights??[]).filter(x=>x.status==='deployed'&&x.owner_id===ship.owner_id)].filter(x=>x.owner_id===ship.owner_id&&x.id!==ship.id&&hullProfile(x.public_state?.libraryId)?.class!=='enormous');
 const shuttleGroups=Object.values(friendlyTargets.filter(x=>x.kind==='shuttle').reduce((o,x)=>{(o[x.q+':'+x.r]??=[]).push(x);return o;},{})).filter(a=>a.length>1&&a.length<=6);
 const projectorTargets=[...friendlyTargets.map(x=>({key:x.id,label:x.label,target:x.id})),...shuttleGroups.map(a=>({key:JSON.stringify(a.map(x=>x.id)),label:a.length+' Shuttles At '+a[0].q+', '+a[0].r,target:a.map(x=>x.id)}))];
 const [projectorOrders,setProjectorOrders]=useState({});
 const fixed=fixedEWForUnits(e.ewLock,units);
 const [defensive,setDefensive]=useState(fixed?.defensive??compulsory),[offensive,setOffensive]=useState(fixed?.offensive||{}),[elint,setElint]=useState(fixed?.elint||{defensive:{},disruption:{},blanket:0});
 const [closeCombatReserve,setCloseCombatReserve]=useState(0);
 const mineOptions=detail.minefield?.options?.find(x=>x.shipId===ship.id);
 const [mineDetection,setMineDetection]=useState(0),[mineLocks,setMineLocks]=useState({}),[mineCraftDetection,setMineCraftDetection]=useState({});
 const mineLockSpend=sum(mineLocks),mineSpend=mineDetection+mineLockSpend;
 const armour=t.advancedSystems?.adaptiveArmour,[adaptiveArmour,setAdaptiveArmour]=useState({}),adaptive=armour?adaptiveOptions(armour,turn):null;
 const adaptiveSpent=sum(adaptiveArmour),priorSpent=Object.entries(adaptiveArmour).reduce((a,[c,n])=>a+Math.max(0,n-(adaptive?.learned[c]??0)),0);
 const adaptiveRequired=!!adaptive&&armour.lastEWTurn<turn&&Object.values(adaptive.available).some(n=>n>0);
 const [fighterAdaptiveArmour,setFighterAdaptiveArmour]=useState({}),fighterOptions=detail.fighterAdaptiveOptions??[];
 const fighterChoices=o=>fighterAdaptiveArmour[o.flightId]?.[o.slot]??{};
 const fighterOver=fighterOptions.some(o=>sum(fighterChoices(o))>o.remaining);
 const attack=sum(offensive),spent=defensive+attack+elintBudget(elint)+closeCombatReserve+mineSpend;
 let error='';try{validateCompulsoryDefensiveEW(defensive,compulsory);validateElint({ship,units,offensive,elint,fixed:!!e.ewLock});if(isLightCombatVessel(hull)&&!e.ewLock)validateLcvEW({available,offensive:{...offensive,...Object.fromEntries(Object.entries(mineLocks).map(([id,n])=>['mine:'+id,n]))},defensive,closeCombat:closeCombatReserve,other:elintBudget(elint)+mineDetection,offensiveCap:limit});}catch(err){error=err.message;}
 const update=(field,id,n)=>setElint(old=>({...old,[field]:{...old[field],[id]:n}}));
 return <><p><strong>{available}</strong> EW Available · <strong>{available-spent}</strong> Unallocated EW</p>{hull.compulsoryDefensiveEW&&<p>Compulsory Defensive EW: <strong>{compulsory}</strong>{e.ewLock?' · Fixed command allocation takes precedence.':''}</p>}<details open><summary>EW Accounting</summary><p>Printed Sensors {hull.sensorStrength} · Crew +{crew.sensorStrength} · Effective Sensors {e.sensorStrength}{hull.sensorStrength+crew.sensorStrength!==e.sensorStrength?' · Damage / Condition Reduction '+(hull.sensorStrength+crew.sensorStrength-e.sensorStrength):''} · Purchased EW +{purchasedUsableEW(e,t.powerAllocation)}</p><p>Defensive {defensive} · Offensive / Friendly Links {attack} · ELINT Loans {sum(elint.defensive)} · Disruption {sum(elint.disruption)} · Blanket {elint.blanket||0} · Close Combat EW Committed {closeCombatReserve}</p><p>ELINT Expenditure {elintBudget(elint)} · Total Allocated {spent}/{available} · Unallocated EW {available-spent} (Not Available After Locking)</p></details>{e.ewLock&&<p>Command Damage Fixes Last Turn’s Normal And ELINT Allocations; Reduce Points Only Where Output Has Fallen.</p>}{e.offensiveLimited&&<p>Command Damage Limits Normal Offensive EW To {limit}.</p>}
 {!e.ewLock&&<><Amount label="Commit Close Combat EW" value={closeCombatReserve} max={available} onChange={setCloseCombatReserve}/><p>Commit Points Now; Assign Them To Specific Enemy Fighter Or Shuttle Flights Within 10 Hexes After Movement. These Points Cannot Be Reallocated To Other EW Functions. Unallocated EW Is Not Carried Forward.</p></>}
 <Amount label="Defensive EW" value={defensive} min={Math.max(1,compulsory)} max={available} onChange={n=>setDefensive(Math.max(compulsory,n))}/>{enemies.map(x=><Amount key={x.id} label={'Offensive EW Against '+x.label} value={offensive[x.id]||0} max={limit} onChange={n=>setOffensive(old=>({...old,[x.id]:n}))}/>)}
 {mineOptions&&<fieldset><legend>Minefield Detection (Research)</legend><p>Specialist detection bonus +{mineOptions.bonus}. Revealed contacts: {detail.minefield.contacts.length}. Dedicated EW cannot be used for other missions.</p>{!e.ewLock&&<><Amount label="Mine Detection EW" value={mineDetection} max={available} onChange={setMineDetection}/>{mineOptions.knownMines.map(m=><Amount key={m.id} label={'Specific Mine Lock · '+m.q+', '+m.r} value={mineLocks[m.id]||0} max={limit} onChange={n=>setMineLocks(old=>({...old,[m.id]:n}))}/>)}</>}{mineOptions.craft.map(c=><Amount key={c.id} label={'Mine Detection · '+c.label} value={mineCraftDetection[c.id]||0} max={c.available} onChange={n=>setMineCraftDetection(old=>({...old,[c.id]:n}))}/>)}</fieldset>}
 {enemies.some(x=>x.kind==='fighter-flight')&&<p>Direct Offensive EW Targets A Specific Deployed Fighter Flight Before Movement; Unlike CCEW It Is Not Limited To 10 Hexes.</p>}
 {enemies.some(x=>x.kind==='shuttle')&&<p>Each Shuttle Group Shares Its Offensive EW Lock-On (Up To Six Individual Shuttles).</p>}
 {scout&&<fieldset><legend>ELINT Fleet Support</legend><p>Support uses this same EW pool. Ranges for offensive, defensive and disruption support must be legal now and when weapons fire.</p>
 <Amount label="Blanket Protection · 4 EW Per +1 DEW Within 20 Hexes At Fire" min={e.ewLock?1:4} max={available} value={elint.blanket||0} onChange={n=>{setElint(n?{blanket:n,defensive:{},disruption:{}}:{...elint,blanket:0});if(n)setOffensive(old=>Object.fromEntries(Object.entries(old).filter(([id])=>enemies.some(x=>x.id===id))));}}/>
 {!elint.blanket&&<><h3>Offensive Support</h3><p>Spend 1 OEW to link each friendly ship, and at least 2 OEW against its enemy. That ship must commit at least 2 own OEW against the same enemy. Each pair of scout OEW adds +1; only the best scout applies. Both units must be within 30 hexes of the scout. A super-heavy Assault Fighter uses its printed offensive bonus to qualify and receives full ship-rate loans.</p>
 {friends.filter(x=>x.kind!=='shuttle'&&(hexDistance(ship,x)<=30||offensive[x.id])).map(x=><Amount key={x.id} label={'Friendly OEW Link · '+x.label} value={offensive[x.id]||0} max={limit} onChange={n=>setOffensive(old=>({...old,[x.id]:n}))}/>)}
 <h3>Defensive Support</h3><p>Each pair of EW loaned to a friendly unit adds +1 DEW. Maximum range 50 hexes. Loans cannot reduce its defence below zero.</p>
 {friends.filter(x=>hexDistance(ship,x)<=50||elint.defensive?.[x.id]).map(x=><Amount key={x.id} label={'Loan DEW · '+x.label} min={e.ewLock?1:2} value={elint.defensive?.[x.id]||0} max={available} onChange={n=>update('defensive',x.id,n)}/>)}
 <h3>Disruption</h3><p>Each 3 EW cancels one enemy OEW. After all EW is revealed, you choose which allocations to break before movement. Maximum range 30 hexes. The strongest scout applies to each enemy.</p>
 {enemies.filter(x=>!['shuttle','fighter-flight'].includes(x.kind)&&(hexDistance(ship,x)<=30||elint.disruption?.[x.id])).map(x=><Amount key={x.id} label={'Disrupt OEW · '+x.label} min={e.ewLock?1:3} value={elint.disruption?.[x.id]||0} max={available} onChange={n=>update('disruption',x.id,n)}/>)}</>}
 </fieldset>}
 {projectors.length>0&&<fieldset><legend>Shield Projectors · Public EW Announcement</legend><p>Choose A Friendly Target Now. At Fire It Must Be Within Five Hexes And The Projector's Arc. A Projecting Emitter Cannot Protect Its Own Platform.</p>{projectors.map(x=><label key={x.id}>{x.id.replaceAll('_',' ')}<select value={projectorOrders[x.id]??''} onChange={ev=>setProjectorOrders(old=>({...old,[x.id]:ev.target.value}))}><option value="">Protect Own Platform</option>{projectorTargets.map(y=><option key={y.key} value={y.key}>{y.label}</option>)}</select></label>)}</fieldset>}
 {adaptiveRequired&&<fieldset><legend>Adaptive Armour · Permanent Public Allocation</legend><p>{adaptive.remaining-adaptiveSpent} Of {armour.pool} Points Remaining · Separate From Sensor EW</p>{Object.entries(armour.allocated).map(([c,n])=><p key={c}>{weaponType(c).label} +{n} Armour</p>)}{Object.entries(adaptive.available).filter(([,n])=>n>0).map(([c,n])=><Amount key={c} label={'Add '+weaponType(c).label+' Armour'} value={adaptiveArmour[c]??0} max={Math.min(n,adaptive.remaining-adaptiveSpent+(adaptiveArmour[c]??0))} onChange={v=>setAdaptiveArmour(old=>({...old,[c]:v}))}/>)}{!Object.values(adaptive.available).some(Boolean)&&<p>No New Eligible Exposure This Turn.</p>}</fieldset>}
 {fighterOptions.map(o=><fieldset key={o.flightId+':'+o.slot}><legend>{o.label} · Fighter {o.slot} Adaptive Armour</legend><p>{o.remaining-sum(fighterChoices(o))} Points Remaining</p>{Object.entries(o.available).filter(([,n])=>n>0).map(([c,n])=><Amount key={c} label={'Add '+weaponType(c).label+' Armour'} value={fighterChoices(o)[c]??0} max={Math.min(n,o.remaining-sum(fighterChoices(o))+(fighterChoices(o)[c]??0))} onChange={v=>setFighterAdaptiveArmour(old=>({...old,[o.flightId]:{...old[o.flightId],[o.slot]:{...old[o.flightId]?.[o.slot],[c]:v}}}))}/>)}</fieldset>)}
 {error&&<p className="error">{error}</p>}
 <button disabled={busy||fighterOver||!!error||spent>available||attack+mineLockSpend>limit||!!adaptive&&(adaptiveSpent>adaptive.remaining||priorSpent>adaptive.preRemaining)} onClick={()=>send({type:'ew',defensive,closeCombatReserve,...(mineOptions?{mineDetection,mineLocks:Object.fromEntries(Object.entries(mineLocks).filter(([,n])=>n)),mineCraftDetection:Object.fromEntries(Object.entries(mineCraftDetection).filter(([,n])=>n))}:{}),offensive:Object.fromEntries(Object.entries(offensive).filter(([,n])=>n)),elint,...(projectors.length?{shieldProjectors:Object.fromEntries(Object.entries(projectorOrders).filter(([,key])=>projectorTargets.some(y=>y.key===key)).map(([id,key])=>[id,projectorTargets.find(y=>y.key===key).target]))}:{}),...(adaptiveRequired?{adaptiveArmour}:{}),...(fighterOptions.length?{fighterAdaptiveArmour:Object.fromEntries([...new Set(fighterOptions.map(o=>o.flightId))].map(id=>[id,Object.fromEntries(fighterOptions.filter(o=>o.flightId===id).map(o=>[o.slot,fighterChoices(o)]))]))}:{})})}>Lock EW Allocation</button></>;
}
export function ElintDisruption({detail,userId,send,busy}){
 const r=detail.elintDisruption,[removed,setRemoved]=useState({});if(!r)return null;
 const name=id=>id==='@ccew'?'Committed Close Combat EW':detail.ships.find(x=>x.id===id)?.label||detail.fighterFlights?.find(x=>x.id===id)?.label||((detail.ships.find(x=>id===x.id+'-shuttle-flight')?.label||id)+' Shuttle Group');
 const own=r.actorId===userId;
 return <section className="panel battle-actions"><h2>ELINT Disruption</h2><p><strong>{name(r.scoutId)}</strong> can remove <strong>{r.capacity}</strong> OEW from {name(r.targetId)}. The scout’s player chooses now, before movement.</p>{own?<>
 {Object.entries(r.choices).filter(([,n])=>n>0).map(([id,n])=><Amount key={id} label={'Remove EW From '+name(id)+' · '+n+' Committed · '+(n-(removed[id]||0))+' Remaining'} value={removed[id]||0} max={Math.min(n,r.capacity)} onChange={n=>setRemoved(old=>({...old,[id]:n}))}/>)}
 <p>{sum(removed)} / {r.capacity} Points Selected</p><button disabled={busy||sum(removed)!==r.capacity} onClick={()=>send({type:'elint-disrupt',scoutId:r.scoutId,targetId:r.targetId,removed})}>Commit Disruption</button></>:<p>Waiting For The Scout’s Player To Select Enemy OEW Points.</p>}</section>;
}
