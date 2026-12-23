import {filterJournalEvents} from '../shared/journal-filters.mjs';
import {missileType} from '../shared/ship-missile-technology.mjs';
import React,{useState,useEffect} from 'react';
import {damageCalculation,traceCalculation,initiativeCalculation,criticalCalculation,operationalResult} from '../shared/roll-presentation.mjs';
import {InterceptionDetails,AttackRollResult,DamageRollResult} from './RollResults.jsx';
import {PLAY_PHASES} from '../shared/automated-battle.mjs';
import {labelSystem} from '../shared/ship-condition.mjs';
import {describeHyperspaceCurrent} from '../shared/hyperspace-currents.mjs';

export default function BattleJournal({events,ships,members,loadOlder}){
 const [filters,setFilters]=useState({turn:'',ship:'',player:'',type:''});
 const [older,setOlder]=useState([]),[loading,setLoading]=useState(false),[exhausted,setExhausted]=useState(false),[error,setError]=useState('');
 useEffect(()=>{if(events.length)setOlder(previous=>[...new Map([...events,...previous].map(e=>[e.id,e])).values()]);},[events]);
 const all=[...new Map([...events,...older].map(e=>[e.id,e])).values()];
 async function more(){if(loading||!all.length||!loadOlder)return;setLoading(true);setError('');try{const rows=await loadOlder(all.at(-1).id);setOlder(previous=>[...previous,...rows]);setExhausted(rows.length<100);}catch(err){setError(err.message);}finally{setLoading(false);}}
 const names=new Map(ships.map(s=>[s.id,s.label])),players=new Map(members.map(m=>[m.user_id,m.display_name]));
 const systemLabel=(id,shipId)=>id?labelSystem(id,ships.find(x=>x.id===shipId)?.public_state?.libraryId):'Damage Track';
 const label=id=>names.get(id)||players.get(id)||'Ship';
 const traceRows=(trace,targetId)=>(trace??[]).map((t,i)=><p key={i}>{t.discarded?'Excess Damage Discarded':(t.targetId?label(t.targetId)+' · ':'')+(t.slot?'Fighter '+t.slot:systemLabel(t.systemId,t.targetId??targetId))+' · '+traceCalculation(t).join(' · ')}</p>);
 const attackRows=a=><><p>{label(a.shipId)} · {systemLabel(a.mountId,a.shipId)} → {label(a.targetId)}</p><AttackRollResult attack={a} units={ships}/></>;
 const filtered=filterJournalEvents(all,filters,ships);
 const change=(key,value)=>setFilters(old=>({...old,[key]:value}));
 return <details className="panel battle-log" open><summary>Battle Log</summary>
  <div className="journal-filters">
   <label>Turn<select value={filters.turn} onChange={e=>change('turn',e.target.value)}><option value="">All turns</option>{[...new Set(all.map(e=>e.turn))].sort((a,b)=>b-a).map(n=><option key={n} value={n}>{n}</option>)}</select></label>
   <label>Ship<select value={filters.ship} onChange={e=>change('ship',e.target.value)}><option value="">All ships</option>{ships.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
   <label>Player<select value={filters.player} onChange={e=>change('player',e.target.value)}><option value="">All players</option>{members.map(m=><option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}</select></label>
   <label>Event type<select value={filters.type} onChange={e=>change('type',e.target.value)}><option value="">All events</option>{[...new Set(all.map(e=>e.event_type))].sort().map(t=><option key={t} value={t}>{t.replaceAll('_',' ')}</option>)}</select></label>
   <button type="button" className="secondary" onClick={()=>setFilters({turn:'',ship:'',player:'',type:''})}>Clear Filters</button>
  </div>
  {!filtered.length&&<p>No loaded events match these filters.</p>}
  <ol>{filtered.filter(e=>!['ew_committed','fire_committed','defence_committed','weapons_fired'].includes(e.event_type)).map(e=>{const p=e.public||{};return <li key={e.id}><strong>Turn {e.turn} · {e.event_type.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase())}</strong>
  {p.shipId&&<span> · {label(p.shipId)}</span>}
  {e.event_type==='ship_surrendered'&&<p className="journal-outcome">{label(p.shipId)} surrendered to {label(p.prisonerOf)} and is now their prisoner.</p>}
  {e.event_type==='planet_cracker_fired'&&<><p>Beam Fired · {(p.hexes??[]).map(h=>'('+h.q+','+h.r+')').join(' → ')}</p><p>{(p.removedUnits??[]).length} Units And {(p.removedObjects??[]).length} Scenario Objects Removed · Beam Expended</p></>}
  {e.event_type==='planet_cracker_cancelled'&&<p>Beam Not Expended · {p.reason}</p>}
  {e.event_type==='ablated_armour_initialised'&&<details><summary>Initial Ablated Armour · {(p.rolls??[]).filter(r=>r.reduction>0).length} Systems Reduced</summary>{(p.rolls??[]).map(r=><p key={r.systemId}>{systemLabel(r.systemId,p.shipId)} · D6 {r.roll} · Armour {r.armour}{r.reduction?' · Reduced By '+r.reduction:''}</p>)}</details>}
  {e.event_type==='hyperspace_current'&&<><p>D20 {p.roll} · {p.label}{p.shiftRoll!==null?' · Shift D20 '+p.shiftRoll+' · '+(p.turnSteps<0?'Port':'Starboard'):''}</p><p>{describeHyperspaceCurrent(p)}</p></>}
  {e.event_type==='hyperspace_whirlpool_singularity'&&<details><summary>D20 {p.roll} → {p.adjustedRoll} · {p.outcome}</summary><p>Side Damage {p.sideDamage} · Primary Damage {p.primaryDamage} · Hex ({p.to?.q}, {p.to?.r})</p>{p.throwDistance&&<p>Thrown {p.throwDistance} Hexes · Facing {p.throwFacing+1} · Motion {p.throwHeading+1}</p>}{traceRows(p.trace,p.shipId)}</details>}
  {e.event_type==='hyperspace_whirlpool_craft'&&<details><summary>Individual Craft Results</summary>{(p.members??[]).map((m,i)=><div key={i}><p>{m.slot?'Fighter '+m.slot:'Shuttle'} · D20 {m.roll} → {m.adjustedRoll} · {m.outcome} · {m.status}</p>{traceRows(m.damageTrace,p.shipId)}</div>)}</details>}
  {['hyperspace_whirlpool_drift','hyperspace_rapids_drift'].includes(e.event_type)&&<p>{p.stage??'End Turn'} · ({p.from?.q}, {p.from?.r}) → ({p.to?.q}, {p.to?.r})</p>}
  {e.event_type==='hyperspace_waveform_hit'&&<details><summary>Waveform · {p.relativeSpeed} × {p.factor} = {p.damage} Damage</summary>{traceRows(p.trace,p.shipId)}</details>}
  {e.event_type==='fire_player_order'&&<p>{p.playerIds.map(label).join(' Then ')}</p>}
  {e.event_type==='destroyed_target_attacks_resolved'&&<details><summary>{p.attacks.length} Remaining Attacks Automatically Resolved</summary>{p.attacks.map(a=><p key={a.attackId}>{label(a.targetId)} · Already Destroyed · {a.hit?'Hit':'Miss'} · No Further Damage</p>)}</details>}
  {e.event_type==='ballistic_salvo_disposition'&&<details open><summary>{label(p.sourceId)} → {p.targetId?label(p.targetId):'Area Target'} · {({hit:'Hit',missed:'Missed',intercepted:'Fully Intercepted',cancelled:'Cancelled',target_unavailable:'Target Unavailable',out_of_range:'Beyond Travel Range',no_eligible_impact:'No Eligible Impact',area_effect_resolved:'Area Effect Resolved'})[p.disposition]??'Outcome Unavailable'}</summary><p>{p.mountId?systemLabel(p.mountId,p.sourceId):p.weaponId?labelSystem(p.weaponId):'Ballistic Weapon'} · Salvo {p.count??'—'}{p.hits!=null?' · Hits '+p.hits:''}{p.intercepted!=null?' · Automatically Intercepted '+p.intercepted:''}</p>{p.origin&&<p>Launch Hex ({p.origin.q}, {p.origin.r}){p.targetAtLaunch?' · Initial Target ('+p.targetAtLaunch.q+', '+p.targetAtLaunch.r+')':''}{p.targetAtResolution?' · Final Target ('+p.targetAtResolution.q+', '+p.targetAtResolution.r+')':''}</p>}{p.distance!=null&&<p>Travel Distance {p.distance} Hexes{p.maximumTravelRange!=null?' · Maximum '+p.maximumTravelRange:' · Maximum Range Not Publicly Recorded'}</p>}<p>Salvo Reference: {p.salvoId}</p></details>}
  {e.event_type==='ballistic_attacks_rolled'&&p.attacks?.map(a=><details key={a.id}><summary>{label(a.shipId)} → {label(a.targetId)} · Ballistic Attack</summary><p>Salvo Reference: {a.id}</p><AttackRollResult kind="ballistic" attack={a} units={ships}/></details>)}
  {e.event_type==='ballistic_damage_resolved'&&p.outcomes?.map((o,i)=><details key={o.attackId??i}><summary>{label(o.targetId)} · Ballistic Damage</summary><p>Salvo Reference: {o.attackId}</p>{o.volleys?.length?o.volleys.map((v,j)=><div key={j}><p>Hit {v.hitIndex??j+1}</p><DamageRollResult volley={v} formula={o.damageFormula}/>{!v.values?.length&&<p>{v.damage} Damage Before Armour · No Damage Dice Recorded</p>}</div>):<p>No Damage Dice Recorded</p>}{o.trace?.length?traceRows(o.trace,o.targetId):null}</details>)}
  {e.event_type==='attack_rolled'&&p.attack&&<details><summary>Attack Calculation</summary>{attackRows(p.attack)}</details>}
  {e.event_type==='damage_rolled'&&<details><summary>Damage Calculation · {p.damage??'—'} Before Armour</summary>{damageCalculation(p)&&<><p>{damageCalculation(p).formula} · {damageCalculation(p).arithmetic}</p>{damageCalculation(p).penalty&&<p>{damageCalculation(p).penalty}</p>}</>}{traceRows(p.trace,p.targetId)}</details>}
  {e.event_type==='pulse_damage_resolved'&&<details><summary>Pulse Damage Allocation</summary>{traceRows(p.trace,p.targetId)}</details>}
  {e.event_type==='self_repair_committed'&&<>{p.declined?<p>Repairs Declined</p>:<>{(p.repairs??[]).map((r,i)=><p key={i}>{r.criticalId?systemLabel(r.systemId,p.shipId)+' · '+(r.label?labelSystem(r.label):'Critical '+r.criticalId)+' · '+r.points+' Points'+(r.completed?' · Repaired':' · '+(r.paid??'?')+'/'+(r.cost??'?')+' Paid'):systemLabel(r.systemId,p.shipId)+' · '+r.boxes+' Damage Boxes Repaired'}</p>)}</>}</>}
  {e.event_type==='critical_rolled'&&p.result&&<details><summary>Critical Result · {p.result.total}</summary><p>{systemLabel(p.result.systemId,p.shipId)} · D20 {p.result.roll} · {criticalCalculation(p.result.modifierBreakdown).join(' · ')||'Modifier '+p.result.modifier} · Total {p.result.total}</p><p>{p.result.effects?.map(x=>labelSystem(x)).join(', ')||'No Additional Effect'}</p></details>}
  {e.event_type==='dice_rolled'&&p.values&&<details><summary>{p.label} · {p.values.join(', ')}</summary><p>{p.formula} · {p.values.join(' + ')}</p>{p.presentation?.lines?.length>0&&<p>{p.presentation.lines.join(' · ')}</p>}{p.presentation&&p.count===1&&['operational','carrier-escape'].includes(p.presentation.kind)&&<p>{operationalResult(p.presentation,p.values[0])}</p>}<InterceptionDetails intercept={p.presentation?.intercept} units={ships}/></details>}
  {e.event_type==='ship_moved'&&<p>{p.action} · Hex ({p.q}, {p.r}) · Speed {p.speed} · {p.actionThrust!==undefined?p.actionThrust+' Action Thrust · ':''}{p.thrustSpent} Total Thrust Spent{p.turnDelayRemaining!==undefined?' · Turn Delay '+p.turnDelayRemaining:''}{Object.keys(p.thrusters??{}).length?' · '+Object.entries(p.thrusters).map(([id,n])=>systemLabel(id,p.shipId)+': '+n).join(', '):''}</p>}
  {e.event_type==='power_committed'&&p.allocation&&<details><summary>Committed Power State</summary><p>{p.allocation.reactorShutdown?'Reactor Shutdown':'Reactor Online'}</p>{Number.isFinite(p.allocation.availablePower)&&<p>Available {p.allocation.availablePower} · Thrust Cost {p.allocation.thrustPower} · EW Cost {p.allocation.ewPower} · Unspent {p.allocation.unusedPower}</p>}<p>Deactivated: {(p.allocation.deactivated??[]).map(id=>systemLabel(id,p.shipId)).join(', ')||'None'}</p></details>}
  {['fighter_attacks_revealed','fighter_ship_attacks'].includes(e.event_type)&&p.attacks?.length>0&&<details><summary>Fighter Attack Calculations</summary>{p.attacks.map((a,i)=><div key={a.attackId??i}><p>{label(a.attackerId)} → {label(a.targetId)}</p><AttackRollResult kind="fighter" attack={a} units={ships}/></div>)}</details>}
  {e.event_type==='phase_advanced'&&<p>{PLAY_PHASES.find(x=>x.id===p.to)?.label||p.to}</p>}
  {e.event_type==='initiative_rolled'&&<><p>D20 {p.roll} · <strong>Initiative {p.total}</strong></p><details><summary>Initiative Calculation</summary><p>{initiativeCalculation(p).join(' · ')||'Modifier Details Unavailable'}</p>{p.fleetCommandSources?.length>0&&<p>Fleet Command Source: {p.fleetCommandSources.map(label).join(', ')}</p>}</details></>}
  {e.event_type==='initiative_rolloff'&&<p>Opposing Tie Resolved: {p.rolls.map(r=>r.join(' / ')).join('; ')}</p>}
  {e.event_type==='ew_allocations_revealed'&&p.allocations?.map(x=><p key={x.shipId}>{label(x.shipId)} · DEW {x.defensive} · OEW {Object.entries(x.offensive||{}).filter(([,n])=>n).map(([id,n])=>label(id)+': '+n).join(', ')||'None'}{x.elint&&<> · ELINT: {Object.entries(x.elint.defensive||{}).filter(([,n])=>n).map(([id,n])=>'Loan '+label(id)+': '+n).concat(Object.entries(x.elint.disruption||{}).filter(([,n])=>n).map(([id,n])=>'Disrupt '+label(id)+': '+n)).concat(x.elint.blanket?['Blanket: '+x.elint.blanket]:[]).join(', ')||'None'}</>}</p>)}
  {e.event_type==='elint_disruption_selected'&&<p>{label(p.scoutId)} Disrupts {label(p.targetId)}: {Object.entries(p.removed).map(([id,n])=>n+' OEW Against '+label(id)).join(', ')}</p>}
  {e.event_type==='elint_disruption_tiebreak'&&<p>Equal Scout Allocations · Random Selection {p.roll} Of {p.scoutIds.length} · {label(p.chosenScoutId)} Controls Disruption Against {label(p.targetId)}</p>}
  {e.event_type==='initiative_order'&&<p>{p.shipIds.map(label).join(' Then ')}</p>}
  {e.event_type==='css_public_fire'&&p.attacks?.map(a=><p key={a.id}>{label(a.shipId)} → {label(a.targetId)} · {a.weaponId.replaceAll('-',' ')} · D20 {a.roll} · Target {a.targetNumber} · {a.hit?'Hit':'Miss'}</p>)}
  {e.event_type==='css_public_damage'&&p.outcomes?.map((o,i)=><details key={o.attackId+':'+i}><summary>{label(o.targetId)} · {o.shipDestroyed?'Destroyed':'Damage Applied'}</summary>{o.trace?.length?traceRows(o.trace,o.targetId):<p>No Further Damage</p>}</details>)}
  {e.event_type==='css_grouped_fire'&&p.attacks?.map(a=><details key={a.id}><summary>{label(a.shipId)} → {label(a.targetId)} · D20 {a.roll} · Target {a.targetNumber} · {a.hits} Hits{a.collateralHit?' · Collateral Hit':''}{a.missileType?' · '+missileType(a.missileType).name:''}</summary>{a.trace?.length?traceRows(a.trace,a.targetId):<p>No Further Damage</p>}</details>)}
  {['fighter_flight_launched','fighters_recovered'].includes(e.event_type)&&<p>{p.count} Fighters {e.event_type==='fighter_flight_launched'?'Launched':'Recovered'}</p>}
  {e.event_type==='shuttle_launched'&&<p>Hex ({p.q}, {p.r}) · Speed {p.speed}</p>}
  {e.event_type==='damage_resolved'&&<>{(p.attacks??[]).map(a=><details key={a.id}><summary>{label(a.shipId)} · {systemLabel(a.mountId,a.shipId)} · {a.hit?'Hit':'Miss'}</summary>{attackRows(a)}</details>)}{(p.outcomes??[]).map(o=><details key={o.attackId}><summary>{label(o.targetId)} · {o.alreadyDestroyed?'Already Destroyed':o.shipDestroyed?'Destroyed':'Damage Applied'}</summary>{o.trace?.length?traceRows(o.trace,o.targetId):<p>No Further Damage</p>}</details>)}</>}
  {e.event_type==='raking_damage_assigned'&&<p>Sub-Volley {p.index} Of {p.total} · {p.damage} Points · {(p.trace??[]).map(x=>systemLabel(x.systemId,p.shipId)+': '+traceCalculation(x).join(' · ')).join(', ')}</p>}
  {e.event_type==='critical_checks'&&<>{p.results.length?p.results.map((r,i)=><p key={i}>{systemLabel(r.systemId,p.shipId)} · {r.kind==='overthrust'?'Overthrust':'Damage'} · d20 {r.roll} + {r.modifier} = {r.total}: {r.effects.length?r.effects.map(labelSystem).join(', '):'No Additional Effect'}{r.secondaryRoll?' · Secondary d20 '+r.secondaryRoll:''}{r.clarification?' · '+r.clarification:''}</p>):<p>No Critical Checks Due</p>}</>}
  {e.event_type==='containment_check'&&<p>d100 {p.roll} · {p.chance}% Detonation Chance</p>}
  {e.event_type==='jump_engine_check'&&<p>d100 {p.roll} · {p.risk}% Explosion Risk · <strong>{p.exploded?'Ship Destroyed':'Safe'}</strong></p>}
  {e.event_type==='unit_entered_jump_point'&&<p>Disengaged Through A Jump Point{p.destinationEnvironment?' Into '+(p.destinationEnvironment==='hyperspace'?'Hyperspace':'Normal Space'):''}.</p>}
  {e.event_type==='extended_turn_forced_cancel'&&<p>{p.reason} · {p.forfeitedThrust} Previously Spent Thrust Lost.</p>}
  {e.event_type==='jump_point_opened'&&<p>Hex ({p.point.q}, {p.point.r}) · Usable From Turn {p.point.activeTurn}</p>}
  {e.event_type==='jump_point_closed'&&<p>Jump Engine Ready Again On Turn {p.readyTurn}</p>}
  {p.shuttleId&&<p>{label(p.shuttleId)}</p>}
  {e.event_type==='forced_acceleration'&&<p>{p.thrust} Thrust Applied Automatically · Speed {p.speed}</p>}
  {e.event_type==='battle_finished'&&<p>{p.winner?label(p.winner)+' Wins':'Draw — Both Ships Lost'}</p>}
  {e.event_type==='defender_choice'&&<p>{typeof p.value==='string'?labelSystem(p.value):String(p.value)}</p>}
  {e.event_type==='combat_dice'&&<details><summary>Server Dice Journal</summary>{p.rolls.map(r=><p key={r.attackId}>{label(r.attackId.split(':')[0])}: Attack {r.roll} · Location {r.locationRoll} · Primary {r.primaryRoll} · {r.hit===false?'Miss · No Damage Roll':'Damage '+r.damageDice.join(', ')}</p>)}</details>}
 </li>;})}</ol>{error&&<p className="error" role="alert">{error}</p>}{loadOlder&&all.length>=100&&!exhausted&&<button className="secondary" disabled={loading} onClick={more}>{loading?'Loading…':'Load Earlier Log Entries'}</button>}</details>;
}
