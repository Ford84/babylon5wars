import React,{useState} from 'react';
import RuleTable from './RuleTable.jsx';
import {HYPERSPACE_CURRENT_TABLE,HYPERSPACE_DIRECTION_TABLE} from '../shared/hyperspace-currents.mjs';
import AnimatedDice from './AnimatedDice.jsx';
export default function DiceRequest({detail,userId,send,busy}){
 const r=detail.diceRequest,[settled,setSettled]=useState(false),mine=r.actorId===userId;
 const direction=r.ruleTable==='hyperspace-direction',hazard=direction||r.ruleTable==='hyperspace-current';
 const units=[...detail.ships,...(detail.fighterFlights??[]),...(detail.shuttles??[])],unit=units.find(x=>x.id===r.unitId),target=units.find(x=>x.id===r.targetId);
 return <section className="panel battle-actions" aria-live="polite"><h2>{direction?'Hyperspace Shift Direction':r.label}</h2>{unit&&<p>{unit.label}{target?' → '+target.label:''}</p>}<p>{r.formula}</p>{hazard&&<RuleTable title={direction?'Possible Shift Directions':'Hyperspace Hazard Table'} rows={direction?HYPERSPACE_DIRECTION_TABLE:HYPERSPACE_CURRENT_TABLE} unmodified selected={settled?r.values?.[0]??null:null} note="Shared result for all units this turn."/>}{r.values?<><AnimatedDice values={r.values} sides={r.sides} label={r.label} onSettled={()=>setSettled(true)}/>{settled&&<button disabled={busy||!mine} onClick={()=>send({type:'dice-ok',requestId:r.id})}>Continue</button>}</>:<button disabled={busy||!mine} onClick={()=>send({type:'dice-roll',requestId:r.id})}>Roll {r.count}D{r.sides}</button>}{!mine&&<p>Waiting For {detail.members?.find(x=>x.user_id===r.actorId)?.display_name??'The Other Player'} To {r.values?'Continue':'Roll'}.</p>}</section>;
}
