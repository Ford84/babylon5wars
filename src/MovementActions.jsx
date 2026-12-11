import {movementHeading,turnIntoPivotDirection} from '../shared/movement-rules.mjs';
import {facingLabel} from '../shared/ship-facing.mjs';
import React,{useState} from 'react';
import {SYSTEMS,systemPowerForHull,effectiveCondition,labelSystem} from '../shared/ship-condition.mjs';
import {commitMovement} from '../shared/movement-commit.mjs';
import {movementOptions,movementOptionGroup,manualTurnControls,turnOpportunityTravelLimit} from '../shared/movement-options.mjs';
import {Amount,numbers} from './BattleActionInputs.jsx';
export function Movement({t,ship,turn,detail,send,busy}){
 const [category,setCategory]=useState('movement');
 const held=(detail.tractorLinks??[]).find(x=>x.targetId===ship.id),towing=(detail.tractorLinks??[]).find(x=>x.sourceId===ship.id);
 const blocked=[],allOptions=movementOptions(ship,turn,detail.game.map_preset,blocked,{compactAllocations:true}).map(o=>({...o,choices:held?o.choices.filter(c=>c.cost>0):o.choices})).filter(o=>o.choices.length),options=allOptions.filter(o=>movementOptionGroup(o)===category),[selected,setSelected]=useState(''),[choice,setChoice]=useState(0),[travel,setTravel]=useState(1);
 const [manual,setManual]=useState(null);
 const current=options.find(x=>x.name===selected)||options[0],basePick=current?.choices[Math.min(choice,current.choices.length-1)],e=effectiveCondition(t,turn),spent=t.movement.engineThrustSpent||0;
 const manualKey=ship.id+':'+turn+':'+t.movement.state.version+':'+current?.name,custom=current?.compact&&manual?.key===manualKey;
 const pick=basePick&&custom?{...basePick,action:{...basePick.action,thrusters:manual.allocation}}:basePick;
 const maxTravel=turnOpportunityTravelLimit(pick),advanceAfter=Math.min(travel,maxTravel);
 const state=t.movement.state,{turns,port,starboard,advance}=manualTurnControls(allOptions,state);
 const chooseTurn=option=>{setCategory('manoeuvre');setSelected(option.name);setChoice(0);setManual(null);setTravel(1);};
 const submitMovement=(action,after=0)=>{setCategory('movement');setSelected('');setChoice(0);setManual(null);setTravel(1);send({type:'move',action,advanceAfter:after});};
 const turningReason=e.commandDisabled||e.powerOff?'Powered Manoeuvres Unavailable':state.rollInProgress?'Halt The Roll Before Turning':state.pivotInProgress?'Halt The Pivot Before Turning':state.extendedTurn?'Resolve The Extended Turn First':state.pivotActive&&turnIntoPivotDirection(state)===null?'A Turn Into Pivot Requires A Halted 60° Pivot':state.turnDelayRemaining>0?`Move ${state.turnDelayRemaining} More ${state.turnDelayRemaining===1?'Hex':'Hexes'} To Satisfy Turn Delay`:'Insufficient Thrust Or Working Thruster Capacity';
 let destination=pick?.position,destinationTravel=null,projected=null,previewError='';try{if(pick){const result=commitMovement({ship,turn,action:pick.action,advanceAfter,mapPreset:detail.game.map_preset});projected=result.nextPrivateState.trial.movement;destination=result.nextShip;destinationTravel=destination.speed===0?null:movementHeading(result.nextPrivateState.trial.movement.state);}}catch(err){previewError=err.message;}
 const totalThrust=e.freeThrust+(t.powerAllocation?.purchasedThrust??0),ledger=t.movement.thrusterLedger??{},after=projected?.thrusterLedger??ledger;
 const rejected=blocked.reduce((m,o)=>{const names=m.get(o.reason)??[];names.push(o.name);m.set(o.reason,names);return m;},new Map());
 return <>{held&&<p>Held By Tractor: Hold Position In The Movement Order, Or Commit A Powered Manoeuvre To Break The Tow.</p>}{towing&&<p>Tractor Attached · Combined Manoeuvre Costs Apply When Towing.</p>}<p>Speed <strong>{ship.speed}</strong> · {t.movement.state.remaining} Hexes Remaining · Thrust <strong>{spent}/{e.freeThrust+t.powerAllocation.purchasedThrust}</strong> · Turn Delay {t.movement.state.turnDelayRemaining}</p>
  <details><summary>Thrust And Manoeuvre Accounting</summary><p>Effective Free Thrust {e.freeThrust} + Purchased {t.powerAllocation?.purchasedThrust??0} = {totalThrust} · Spent {spent} · Remaining {totalThrust-spent}</p>{pick&&projected&&<p>Selected Manoeuvre Costs {projected.engineThrustSpent-spent} Engine Thrust · Remaining After Action {totalThrust-projected.engineThrustSpent} · Turn Delay After Action {projected.state.turnDelayRemaining}</p>}<table><thead><tr><th>Thruster</th><th>Used / Rating</th><th>After Action</th></tr></thead><tbody>{Object.entries(after).map(([id,l])=><tr key={id}><td>{labelSystem(id,t.libraryId)}</td><td>{ledger[id]?.used??0} / {l.rating}</td><td>{l.used}{l.used>l.rating?' · Overthrust +'+(l.used-l.rating):''}</td></tr>)}</tbody></table></details>{rejected.size>0&&<details><summary>Unavailable Manoeuvres And Reasons</summary>{[...rejected].map(([reason,names])=><p key={reason}><strong>{reason}</strong> · {names.join(', ')}</p>)}</details>}<p>Speed Sets This Turn’s Total Travel. Normal Movement Uses Remaining Hexes; Extra Thrust Is For Manoeuvres.</p>
  <p>Facing: {facingLabel(t.movement.state.facing)} · Travel Direction: {ship.public_state.travelFacing===null?'Stationary':facingLabel(ship.public_state.travelFacing)}</p>
  {!t.movement.state.started?<p>Change Speed First If Desired. Starting Travel Or A Manoeuvre Keeps Your Current Speed And Closes Acceleration For This Turn. A Pivot May Begin Before Travel; Choose 0 Travel To Stay In This Hex.</p>:<p>Speed Is Fixed For This Turn. The Options Below Are Validated Against Your Remaining Movement, Thrust And Manoeuvres.</p>}
  {e.commandDisabled&&<p>Command Systems Disabled: Inertial Movement Only</p>}
  <p>Turning: {turns.length?(state.pivotActive?'Turn Into Pivot Is Available':'Available Under Manoeuvre'):turningReason}</p>
  <div role="group" aria-label="Turning Controls">
   <button className="secondary" disabled={busy||!port} onClick={()=>chooseTurn(port)}>Turn Port</button>
   <button className="secondary" disabled={busy||!starboard} onClick={()=>chooseTurn(starboard)}>Turn Starboard</button>
   {turns.length>0&&!port&&!starboard&&<button className="secondary" disabled={busy} onClick={()=>chooseTurn(turns[0])}>Choose Special Turn</button>}
   {advance&&<button className="secondary" disabled={busy} onClick={()=>submitMovement(advance.choices[0].action)}>Advance Until Turn Delay Satisfied ({state.turnDelayRemaining} {state.turnDelayRemaining===1?'Hex':'Hexes'})</button>}
  </div>
  {state.turnDelayRemaining>state.remaining&&<p className="hint">The Remaining Turn Delay Carries Into The Next Combat Turn.</p>}
  {advance&&<p className="hint">Stop At The Delay Boundary And Recheck Turning Thrust. Complete Straight Movement Deliberately Skips Intermediate Choices.</p>}
  <label>Movement Type<select value={category} onChange={e=>{setCategory(e.target.value);setSelected('');setChoice(0);}}><option value="movement">Movement</option><option value="manoeuvre">Manoeuvre</option></select></label>
  {current?<><label>{category==='movement'?'Movement Action':'Legal Manoeuvre'}<select value={current.name} onChange={e=>{setSelected(e.target.value);setChoice(0);}}>{options.map(o=><option key={o.name} value={o.name}>{o.name}</option>)}</select></label>
   {current.choices.length>1&&<label>Thruster Distribution<select value={Math.min(choice,current.choices.length-1)} onChange={e=>{setChoice(Number(e.target.value));setManual(null);}}>{current.choices.map((c,i)=><option key={i} value={i}>{Object.entries(c.action.thrusters||{}).map(([id,n])=>labelSystem(id)+' '+n).join(', ')}{c.overthrust.length?' · Overthrust Risk':''}</option>)}</select></label>}
   {current.compact&&<><p className="hint">This manoeuvre has many possible thrust distributions. Choose a suggested allocation or enter your own; all allocations use the same movement rules.</p><label className="check-row"><input type="checkbox" checked={!!custom} onChange={e=>setManual(e.target.checked?{key:manualKey,allocation:{...basePick.action.thrusters}}:null)}/>Custom Thruster Distribution</label>{custom&&current.thrusterIds.map(id=><label key={id}>{labelSystem(id,t.libraryId)}<input type="number" min="0" max={Math.max(0,2*(ledger[id]?.rating??0)-(ledger[id]?.used??0))} step="1" value={manual.allocation[id]??0} onChange={e=>setManual(old=>({...old,allocation:{...old.allocation,[id]:Number(e.target.value)}}))}/></label>)}</>}
   {maxTravel>0&&<Amount label="Travel After This Action · Hexes" value={advanceAfter} max={maxTravel} onChange={setTravel}/>}
   {maxTravel>0&&maxTravel<pick.remaining&&<p className="hint">Automatic Travel Stops When The Turn Delay Is Satisfied. Choose Complete Straight Movement Separately To Continue Without Turning.</p>}
   <p>{projected?projected.engineThrustSpent-spent:pick.cost} Engine Thrust · Destination ({destination.q}, {destination.r}) · Speed {destination.speed}<br/>Facing: {facingLabel(destination.facing)} · Travel Direction: {destinationTravel===null?'Stationary':facingLabel(destinationTravel)}</p>
   {projected&&Object.entries(after).some(([,l])=>l.used>l.rating)&&<p className="error">End-Of-Turn Critical Checks: {Object.entries(after).filter(([,l])=>l.used>l.rating).map(([id,l])=>labelSystem(id,t.libraryId)+' +'+(l.used-l.rating)+' Overthrust').join(', ')}</p>}
   {previewError&&<p className="error">{previewError}</p>}<button disabled={busy||!!previewError} onClick={()=>submitMovement(pick.action,advanceAfter)}>{pick.action.type==='advance'?'Move Selected Segment':'Commit Thrust And Move'}</button>
  </>:<p>{category==='movement'?(t.movement.state.remaining>0?'Resolve The Carried Extended Turn Under Manoeuvre Before Normal Travel.':`No normal movement remains at speed ${ship.speed}. Choose Manoeuvre to use remaining thrust, or finish movement.`):'No legal manoeuvre is currently available.'}</p>}
  {!!detail.recoveryObjects?.some(x=>x.status==='adrift')&&<details><summary>Recovery Contacts</summary>{detail.recoveryObjects.filter(x=>x.status==='adrift').map(x=><p key={x.id}>{x.label} · Hex ({x.q}, {x.r}) · Speed {x.speed} · {x.speed===0?'Stationary':facingLabel(movementHeading(x))}</p>)}</details>}
  {(detail.hangarGrapples??[]).map(o=><button key={o.craftId+':'+o.bayId} disabled={busy} onClick={()=>send({type:'hangar-grapple',craftId:o.craftId,bayId:o.bayId})}>Recover {o.label} Into {labelSystem(o.bayId,t.libraryId)}</button>)}
  {!held&&!towing&&detail.entryPoints?.map(p=><button key={p.id} disabled={busy} onClick={()=>send({type:'enter-jump',pointId:p.id})}>Enter {p.label}</button>)}
  <button disabled={busy||!held&&t.movement.state.remaining!==0} className="secondary" onClick={()=>send({type:'movement-done'})}>{held?'Hold Tractor Link':'Finish Movement'}</button>
 </>;
}
