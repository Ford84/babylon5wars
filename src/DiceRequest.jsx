import React,{useState} from 'react';
import {fighterDamageArithmetic} from '../shared/roll-presentation.mjs';
import {InterceptionDetails} from './RollResults.jsx';
import {FLIGHT_MARGIN_TABLE} from '../shared/rule-tables.mjs';
import RuleTable from './RuleTable.jsx';
import {HYPERSPACE_CURRENT_TABLE,HYPERSPACE_DIRECTION_TABLE} from '../shared/hyperspace-currents.mjs';
import AnimatedDice from './AnimatedDice.jsx';
export default function DiceRequest({detail,userId,send,busy}){
 const r=detail.diceRequest,[settled,setSettled]=useState(false),mine=r.actorId===userId;
 const p=r.presentation,rolled=settled?r.values?.[0]:null,damageText=settled&&(/Fighter Weapon Damage|(?:Combat Flyer|Larisi Assault Shuttle|Elite Armed Shuttle \(Provisional\)) Damage/.test(r.label))?fighterDamageArithmetic(r):null;
 const direction=r.ruleTable==='hyperspace-direction',hazard=direction||r.ruleTable==='hyperspace-current';
 const units=[...detail.ships,...(detail.fighterFlights??[]),...(detail.shuttles??[])],unit=units.find(x=>x.id===r.unitId),target=units.find(x=>x.id===r.targetId);
 return <section className="panel battle-actions" aria-live="polite"><h2>{direction?'Hyperspace Shift Direction':r.label}</h2>{unit&&<p>{unit.label}{target?' → '+target.label:''}</p>}<p>{r.formula}</p>{p&&<><p className="roll-calculation">{p.lines?.join(' · ')}</p>{Number.isFinite(p.threshold)&&<p>Target Number: {p.threshold}</p>}<InterceptionDetails intercept={p.intercept} units={units}/>{p.kind==='fighter-attack'&&<RuleTable title="Flight-Level Combat Results" rows={FLIGHT_MARGIN_TABLE} columnTitle="Target Number Minus Roll" selected={Number.isFinite(rolled)?p.threshold-rolled:null} note="Round the number of active fighters hitting to the nearest whole fighter."/>}{p.kind==='dropout'&&Number.isFinite(rolled)&&<p><strong>D10 {rolled}{p.penalty?' + '+p.penalty+' = '+(rolled+p.penalty):''} · {rolled+p.penalty>p.remaining?'Drops Out':'Remains In Combat'}</strong></p>}</>}{hazard&&<RuleTable title={direction?'Possible Shift Directions':'Hyperspace Hazard Table'} rows={direction?HYPERSPACE_DIRECTION_TABLE:HYPERSPACE_CURRENT_TABLE} unmodified selected={settled?r.values?.[0]??null:null} note="Shared result for all units this turn."/>}{r.values?<><AnimatedDice values={r.values} sides={r.sides} label={r.label} onSettled={()=>setSettled(true)}/>{damageText&&<p className="server-dice">{damageText}</p>}{settled&&<button disabled={busy||!mine} onClick={()=>send({type:'dice-ok',requestId:r.id})}>Continue</button>}</>:<button disabled={busy||!mine} onClick={()=>send({type:'dice-roll',requestId:r.id})}>Roll {r.count}D{r.sides}</button>}{!mine&&<p>Waiting For {detail.members?.find(x=>x.user_id===r.actorId)?.display_name??'The Other Player'} To {r.values?'Continue':'Roll'}.</p>}</section>;
}
