import {movementHeading,turnIntoPivotDirection} from '../shared/movement-rules.mjs';
import {facingLabel} from '../shared/ship-facing.mjs';
import React,{useState} from 'react';
import {SYSTEMS,systemPowerForHull,effectiveCondition,labelSystem} from '../shared/ship-condition.mjs';
import {commitMovement} from '../shared/movement-commit.mjs';
import {movementOptions,movementOptionGroup} from '../shared/movement-options.mjs';
import {Amount,numbers} from './BattleActionInputs.jsx';
export function Movement({t,ship,turn,detail,send,busy}){
 const [category,setCategory]=useState('movement');
 const held=(detail.tractorLinks??[]).find(x=>x.targetId===ship.id),towing=(detail.tractorLinks??[]).find(x=>x.sourceId===ship.id);
 const allOptions=movementOptions(ship,turn,detail.game.map_preset).map(o=>({...o,choices:held?o.choices.filter(c=>c.cost>0):o.choices})).filter(o=>o.choices.length),options=allOptions.filter(o=>movementOptionGroup(o)===category),[selected,setSelected]=useState(''),[choice,setChoice]=useState(0),[travel,setTravel]=useState(1);
 const current=options.find(x=>x.name===selected)||options[0],pick=current?.choices[Math.min(choice,current.choices.length-1)],e=effectiveCondition(t,turn),spent=t.movement.engineThrustSpent||0;
 const canTravel=pick&&!['advance','slide','extended-cancel'].includes(pick.action.type),advanceAfter=canTravel?Math.min(travel,pick.remaining):0;
 const state=t.movement.state,turns=allOptions.filter(o=>o.choices[0].action.type==='turn');
 const turningReason=e.commandDisabled||e.powerOff?'Powered Manoeuvres Unavailable':state.rollInProgress?'Halt The Roll Before Turning':state.pivotInProgress?'Halt The Pivot Before Turning':state.extendedTurn?'Resolve The Extended Turn First':state.pivotActive&&turnIntoPivotDirection(state)===null?'A Turn Into Pivot Requires A Halted 60° Pivot':state.turnDelayRemaining>0?`Move ${state.turnDelayRemaining} More ${state.turnDelayRemaining===1?'Hex':'Hexes'} To Satisfy Turn Delay`:'Insufficient Thrust Or Working Thruster Capacity';
 let destination=pick?.position,destinationTravel=null;try{if(pick){const result=commitMovement({ship,turn,action:pick.action,advanceAfter,mapPreset:detail.game.map_preset});destination=result.nextShip;destinationTravel=destination.speed===0?null:movementHeading(result.nextPrivateState.trial.movement.state);}}catch{}
 return <>{held&&<p>Held By Tractor: Hold Position In The Movement Order, Or Commit A Powered Manoeuvre To Break The Tow.</p>}{towing&&<p>Tractor Attached · Combined Manoeuvre Costs Apply When Towing.</p>}<p>Speed <strong>{ship.speed}</strong> · {t.movement.state.remaining} Hexes Remaining · Thrust <strong>{spent}/{e.freeThrust+t.powerAllocation.purchasedThrust}</strong> · Turn Delay {t.movement.state.turnDelayRemaining}</p>
  <p>Speed Sets This Turn’s Total Travel. Normal Movement Uses Remaining Hexes; Extra Thrust Is For Manoeuvres.</p>
  <p>Facing: {facingLabel(t.movement.state.facing)} · Travel Direction: {ship.public_state.travelFacing===null?'Stationary':facingLabel(ship.public_state.travelFacing)}</p>
  {!t.movement.state.started?<p>Change Speed First If Desired. Starting Travel Or A Manoeuvre Keeps Your Current Speed And Closes Acceleration For This Turn. A Pivot May Begin Before Travel; Choose 0 Travel To Stay In This Hex.</p>:<p>Speed Is Fixed For This Turn. The Options Below Are Validated Against Your Remaining Movement, Thrust And Manoeuvres.</p>}
  {e.commandDisabled&&<p>Command Systems Disabled: Inertial Movement Only</p>}
  <p>Turning: {turns.length?(state.pivotActive?'Turn Into Pivot Is Available':'Available Under Manoeuvre'):turningReason}</p>
  {turns.length>0&&<button className="secondary" onClick={()=>{setCategory('manoeuvre');setSelected(turns[0].name);setChoice(0);}}>Choose Turn</button>}
  <label>Movement Type<select value={category} onChange={e=>{setCategory(e.target.value);setSelected('');setChoice(0);}}><option value="movement">Movement</option><option value="manoeuvre">Manoeuvre</option></select></label>
  {current?<><label>{category==='movement'?'Movement Action':'Legal Manoeuvre'}<select value={current.name} onChange={e=>{setSelected(e.target.value);setChoice(0);}}>{options.map(o=><option key={o.name} value={o.name}>{o.name}</option>)}</select></label>
   {current.choices.length>1&&<label>Thruster Distribution<select value={Math.min(choice,current.choices.length-1)} onChange={e=>setChoice(Number(e.target.value))}>{current.choices.map((c,i)=><option key={i} value={i}>{Object.entries(c.action.thrusters||{}).map(([id,n])=>labelSystem(id)+' '+n).join(', ')}{c.overthrust.length?' · Overthrust Risk':''}</option>)}</select></label>}
   {canTravel&&pick.remaining>0&&<Amount label="Travel After This Action · Hexes" value={advanceAfter} max={pick.remaining} onChange={setTravel}/>}
   <p>{pick.cost} Engine Thrust · Destination ({destination.q}, {destination.r}) · Speed {destination.speed}<br/>Facing: {facingLabel(destination.facing)} · Travel Direction: {destinationTravel===null?'Stationary':facingLabel(destinationTravel)}</p>
   {!!pick.overthrust.length&&<p className="error">End-Of-Turn Critical Checks: {pick.overthrust.map(x=>labelSystem(x.id)+' +'+x.excess+' Overthrust').join(', ')}</p>}
   <button disabled={busy} onClick={()=>send({type:'move',action:pick.action,advanceAfter})}>{pick.action.type==='advance'?'Move Selected Segment':'Commit Thrust And Move'}</button>
  </>:<p>{category==='movement'?(t.movement.state.remaining>0?'Resolve The Carried Extended Turn Under Manoeuvre Before Normal Travel.':`No normal movement remains at speed ${ship.speed}. Choose Manoeuvre to use remaining thrust, or finish movement.`):'No legal manoeuvre is currently available.'}</p>}
  {!held&&!towing&&detail.entryPoints?.map(p=><button key={p.id} disabled={busy} onClick={()=>send({type:'enter-jump',pointId:p.id})}>Enter {p.label}</button>)}
  <button disabled={busy||!held&&t.movement.state.remaining!==0} className="secondary" onClick={()=>send({type:'movement-done'})}>{held?'Hold Tractor Link':'Finish Movement'}</button>
 </>;
}
