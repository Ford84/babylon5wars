import {useUiWorkspace} from './UiWorkspace.jsx';
import {movementMapPreview} from '../shared/movement-map-preview.mjs';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';
import {terrainDisplayObjects} from '../shared/terrain-models.mjs';
import {movementHeading,turnIntoPivotDirection,movementCompletionStatus} from '../shared/movement-rules.mjs';
import {facingLabel} from '../shared/ship-facing.mjs';
import React,{useMemo,useState,useEffect} from 'react';
import {effectiveCondition,labelSystem} from '../shared/ship-condition.mjs';
import {commitMovement} from '../shared/movement-commit.mjs';
import {manualMovementOptions,manualTurnControls} from '../shared/movement-options.mjs';
import JumpEntryChoice from './JumpEntryChoice.jsx';
export function Movement({t,ship,turn,detail,send,busy,previewObjects=[]}){
 const {preferences,setPreview}=useUiWorkspace();
 const [showPreview,setShowPreview]=useState(true);
 const [phaseDrives,setPhaseDrives]=useState([]),[maintained,setMaintained]=useState(null),[selected,setSelected]=useState(''),[choice,setChoice]=useState(0),[travel,setTravel]=useState(1),[manual,setManual]=useState(null);
 const held=(detail.tractorLinks??[]).find(x=>x.targetId===ship.id),towing=(detail.tractorLinks??[]).find(x=>x.sourceId===ship.id);
 const mapPreset=detail.game.map_preset,state=t.movement.state,speedKey=ship.id+':'+turn,canSetSpeed=!state.started&&maintained!==speedKey&&!t.condition.damage.shadowRescue;
 const speedOptions=useMemo(()=>canSetSpeed?manualMovementOptions(ship,turn,mapPreset,null,{speedOnly:true}):[],[ship,turn,mapPreset,canSetSpeed]);
 const speedStage=speedOptions.length>0;
 const {allOptions,blocked}=useMemo(()=>{
  const blocked=[],raw=speedStage?speedOptions:manualMovementOptions(ship,turn,mapPreset,blocked);
  return {allOptions:raw.filter(o=>!t.condition.damage.shadowRescue||o.choices[0]?.action.type==='advance').filter(o=>!held||o.choices.some(c=>c.cost>0)),blocked};
 },[ship,turn,mapPreset,speedStage,speedOptions,!!held,t.condition.damage.shadowRescue]);
 const options=allOptions.filter(o=>speedStage||o.choices[0]?.action.type!=='advance');
 const name=options.find(o=>o.name===selected)?.name??(speedStage?options[0]?.name:undefined);
 const current=useMemo(()=>name?manualMovementOptions(ship,turn,mapPreset,null,{speedOnly:speedStage,selectedName:name})[0]:undefined,[ship,turn,mapPreset,speedStage,name]);
 const basePick=current?.choices[Math.min(choice,current.choices.length-1)],e=effectiveCondition(t,turn),spent=t.movement.engineThrustSpent||0;
 const manualKey=ship.id+':'+turn+':'+t.movement.state.version+':'+current?.name,custom=current?.compact&&manual?.key===manualKey;
 const customAllocation=custom?Object.fromEntries(Object.entries(manual.allocation).filter(([,n])=>n!==0)):null;
 const pick=basePick&&custom?{...basePick,action:{...basePick.action,thrusters:customAllocation,...(current.bioGroups?{bioDriveDirections:Object.fromEntries(Object.keys(customAllocation).map(id=>[id,t.movement.bioDirections?.[id]??manual.directions[id]??(current.bioGroups[0]==='any'?'aft':current.bioGroups[0])]))}:{})}}:basePick;
 if(custom&&pick?.action.oddTo&&current.nominalCost%2){const main=Object.entries(customAllocation).filter(([id])=>current.bioGroups?pick.action.bioDriveDirections[id]===current.bioGroups[0]:current.mainThrusterIds.includes(id)).reduce((n,[,v])=>n+v,0);pick.action.oddTo=main>current.nominalCost/2?'main':'side';}
 const {turns,port,starboard,advance}=manualTurnControls(allOptions,state);
 const completion=movementCompletionStatus(state,{held:!!held}),finalTravel=!speedStage&&completion.travelComplete;
 const canAdvance=!speedStage&&allOptions.some(o=>o.choices[0]?.action.type==='advance'&&o.choices[0].action.hexes===1);
 const hexes=Math.min(state.remaining,Math.max(1,Number.isInteger(travel)?travel:1));
 const chooseTurn=option=>{setSelected(option?.name??'');setChoice(0);setManual(null);};
 const submitMovement=action=>{setSelected('');setChoice(0);setManual(null);setTravel(1);send({type:'move',action,advanceAfter:0});};
 const advanceHexes=n=>{if(canAdvance&&Number.isInteger(n)&&n>0&&n<=state.remaining)submitMovement({type:'advance',hexes:n});};
 const turningReason=t.condition.damage.shadowRescue?'Rescue State Permits Inertial Travel Only':e.commandDisabled||e.powerOff?'Powered Manoeuvres Unavailable':state.rollInProgress?'Halt The Roll Before Turning':state.pivotInProgress?'Halt The Pivot Before Turning':state.extendedTurn?'Resolve The Extended Turn First':state.pivotActive&&turnIntoPivotDirection(state)===null?'A Turn Into Pivot Requires A Halted 60° Pivot':state.turnDelayRemaining>0?`Move ${state.turnDelayRemaining} More ${state.turnDelayRemaining===1?'Hex':'Hexes'} To Satisfy Turn Delay`:'Insufficient Thrust Or Working Thruster Capacity';
 let destination=pick?.position,destinationTravel=null,projected=null,previewError='';try{if(pick){const result=commitMovement({ship,turn,action:pick.action,advanceAfter:0,mapPreset});projected=result.nextPrivateState.trial.movement;destination=result.nextShip;destinationTravel=destination.speed===0?null:movementHeading(result.nextPrivateState.trial.movement.state);}}catch(err){previewError=err.message;}
 let previewState=projected?.state,previewAction=pick?.action;
 if(!pick&&canAdvance&&showPreview&&preferences.preview){
  try{previewAction={type:'advance',hexes};previewState=commitMovement({ship,turn,action:previewAction,mapPreset}).nextPrivateState.trial.movement.state;}catch{previewState=null;}
 }
 const previewData=showPreview&&preferences.preview&&previewState&&!previewError
  ?movementMapPreview(ship,previewState,previewAction,MAP_PRESETS[mapPreset],
    terrainDisplayObjects(detail.scenario?.terrainHazards??[],previewObjects).filter(o=>o.overlay!==false))
  :null;
 const previewKey=JSON.stringify(previewData);
 useEffect(()=>{setPreview(JSON.parse(previewKey));return()=>setPreview(null);},[setPreview,previewKey]);
 const totalThrust=e.freeThrust+(t.powerAllocation?.purchasedThrust??0),ledger=t.movement.thrusterLedger??{},after=projected?.thrusterLedger??ledger;
 const rejected=blocked.reduce((m,o)=>{const names=m.get(o.reason)??[];names.push(o.name);m.set(o.reason,names);return m;},new Map());
 return <>{!held&&!towing&&<JumpEntryChoice points={detail.entryPoints} busy={busy} send={send}/>} {(detail.shadowHalfDrives??[]).length>=2&&<fieldset><legend>Half-Phasing</legend><p>Reserve Two Undamaged Bio-Drives · −10 Fire · −4 Defence, −8 Against Ballistics</p>{detail.shadowHalfDrives.map(d=><label key={d.id}><input type="checkbox" checked={phaseDrives.includes(d.id)} disabled={busy||!phaseDrives.includes(d.id)&&phaseDrives.length>=2} onChange={e=>setPhaseDrives(old=>e.target.checked?[...old,d.id]:old.filter(id=>id!==d.id))}/>{labelSystem(d.id,t.libraryId)} · {d.rating} Thrust</label>)}<button disabled={busy||phaseDrives.length!==2||detail.shadowHalfDrives.filter(d=>phaseDrives.includes(d.id)).reduce((n,d)=>n+d.rating,0)>e.freeThrust} onClick={()=>send({type:'half-phase',drives:phaseDrives})}>Declare Half-Phasing</button></fieldset>}{e.shadowPhase?.half&&<p>Half-Phasing Active · Reserved Bio-Drives Unavailable</p>}{held&&<p>Held By Tractor: Hold Position In The Movement Order, Or Commit A Powered Manoeuvre To Break The Tow.</p>}{towing&&<p>Tractor Attached · Combined Manoeuvre Costs Apply When Towing.</p>}<p>Speed <strong>{ship.speed}</strong> · {t.movement.state.remaining} Hexes Remaining · Thrust <strong>{spent}/{e.freeThrust+t.powerAllocation.purchasedThrust}</strong> · Turn Delay {t.movement.state.turnDelayRemaining}</p>
  <details><summary>Thrust And Manoeuvre Accounting</summary><p>Effective Free Thrust {e.freeThrust} + Purchased {t.powerAllocation?.purchasedThrust??0} = {totalThrust} · Spent {spent} · Remaining {totalThrust-spent}</p>{pick&&projected&&<p>Selected Manoeuvre Costs {projected.engineThrustSpent-spent} Engine Thrust · Remaining After Action {totalThrust-projected.engineThrustSpent} · Turn Delay After Action {projected.state.turnDelayRemaining}</p>}<table><thead><tr><th>Thruster</th><th>Used / Rating</th><th>After Action</th></tr></thead><tbody>{Object.entries(after).map(([id,l])=><tr key={id}><td>{labelSystem(id,t.libraryId)}</td><td>{ledger[id]?.used??0} / {l.rating}</td><td>{l.used}{l.used>l.rating?' · Overthrust +'+(l.used-l.rating):''}</td></tr>)}</tbody></table></details>{rejected.size>0&&<details><summary>Unavailable Manoeuvres And Reasons</summary>{[...rejected].map(([reason,names])=><p key={reason}><strong>{reason}</strong> · {names.join(', ')}</p>)}</details>}<p>Speed Sets This Turn’s Total Travel. Normal Movement Uses Remaining Hexes; Extra Thrust Is For Manoeuvres.</p>
  {preferences.preview&&<div className="movement-preview-controls"><label className="check-row"><input type="checkbox" checked={showPreview} onChange={e=>setShowPreview(e.target.checked)}/>Show Movement Preview</label>
   {previewData&&<><p className="hint">Dashed route forecasts straight travel after this action. Terrain may interrupt it.</p>
   {previewData.warnings.length>0&&<p className="warning" role="status">Terrain Along Preview: {previewData.warnings.map(w=>w.label+' ('+w.hexes+' hexes)').join(' · ')}</p>}</>}
  </div>}
  {!speedStage&&selected&&<button type="button" className="secondary" onClick={()=>{setSelected('');setChoice(0);setManual(null);}}>Clear Uncommitted Manoeuvre</button>}
  <p>Facing: {facingLabel(t.movement.state.facing)} · Travel Direction: {ship.public_state.travelFacing===null?'Stationary':facingLabel(ship.public_state.travelFacing)}</p>
  {speedStage?<><h3>Stage 1 — Set Speed</h3><p>Change Speed Before Travel Or Other Manoeuvres. Commit The Thrust For The Speed Change Only, Or Maintain Current Speed At No Thrust Cost.</p><button className="secondary" disabled={busy} onClick={()=>{setMaintained(speedKey);setSelected('');setChoice(0);setManual(null);}}>Maintain Current Speed</button></>:<><h3>{finalTravel?'Stage 3 — Finish Movement':'Stage 2 — Movement And Manoeuvre'}</h3>{!state.started&&maintained===speedKey?<button className="secondary" disabled={busy} onClick={()=>{setMaintained(null);setSelected('');setChoice(0);setManual(null);}}>Change Speed Before Moving</button>:null}<p>{state.started?'Speed Is Fixed For This Turn.':'Starting Travel Or A Manoeuvre Keeps Your Current Speed And Closes Acceleration For This Turn.'}</p></>}
  {e.commandDisabled&&<p>Command Systems Disabled: Inertial Movement Only</p>}
  {!speedStage&&<>{finalTravel&&<p role="status"><strong>Compulsory Travel Complete.</strong> {options.length?'You May Commit Any Remaining Legal Manoeuvre In This Hex Before Finishing. No Additional Travel Is Required.':'No Further Legal Manoeuvre Is Available. You May Finish Movement.'}</p>}
  <p>Turning: {turns.length?(state.pivotActive?'Turn Into Pivot Is Available':'Available Under Manoeuvre'):turningReason}</p>
  <div role="group" aria-label="Turning Controls">
   <button className="secondary" disabled={busy||!port} onClick={()=>chooseTurn(port)}>Turn Port</button>
   <button className="secondary" disabled={busy||!starboard} onClick={()=>chooseTurn(starboard)}>Turn Starboard</button>
   {turns.length>0&&!port&&!starboard&&<button className="secondary" disabled={busy} onClick={()=>chooseTurn(turns[0])}>Choose Special Turn</button>}
   {advance&&<button className="secondary" disabled={busy} onClick={()=>advanceHexes(advance.choices[0].action.hexes)}>Advance Until Turn Delay Satisfied ({state.turnDelayRemaining} {state.turnDelayRemaining===1?'Hex':'Hexes'})</button>}
  </div>
  {state.turnDelayRemaining>state.remaining&&<p className="hint">The Remaining Turn Delay Carries Into The Next Combat Turn.</p>}
  {canAdvance&&<fieldset><legend>Normal Travel · No Thrust Cost</legend><button disabled={busy} onClick={()=>advanceHexes(1)}>Move 1 Hex</button>{state.remaining>1&&<><label>Hexes To Advance<input type="number" min="1" max={state.remaining} step="1" value={hexes} onChange={e=>setTravel(Number(e.target.value))}/></label><button disabled={busy} onClick={()=>advanceHexes(hexes)}>Move Selected Segment</button><button className="secondary" disabled={busy} onClick={()=>advanceHexes(state.remaining)}>Complete Straight Movement</button></>}<p className="hint">Each Segment Is Committed Separately. Choose Another Action Afterwards. Eligible Jump Points And Terrain Interruptions Still Stop Travel.</p></fieldset>}
  </>}
  {options.length>0&&<label>{speedStage?'New Speed':'Legal Manoeuvre'}<select disabled={busy} value={name??''} onChange={e=>{setSelected(e.target.value);setChoice(0);setManual(null);}}>{!speedStage&&<option value="">Choose A Manoeuvre</option>}{options.map(o=><option key={o.name} value={o.name}>{speedStage?o.name+' → '+o.choices[0].position.speed:o.name}</option>)}</select></label>}
  {current?<>
   {current.choices.length>1&&<label>Thruster Distribution<select value={Math.min(choice,current.choices.length-1)} onChange={e=>{setChoice(Number(e.target.value));setManual(null);}}>{current.choices.map((c,i)=><option key={i} value={i}>{Object.entries(c.action.thrusters||{}).map(([id,n])=>labelSystem(id)+' '+n+(c.action.bioDriveDirections?.[id]?' '+c.action.bioDriveDirections[id]:'')).join(', ')}{c.overthrust.length?' · Overthrust Risk':''}</option>)}</select></label>}
   {current.compact&&<><p className="hint">This manoeuvre has many possible thrust distributions. Choose a suggested allocation or enter your own; all allocations use the same movement rules.</p><label className="check-row"><input type="checkbox" checked={!!custom} onChange={e=>setManual(e.target.checked?{key:manualKey,allocation:{...basePick.action.thrusters},directions:{...basePick.action.bioDriveDirections}}:null)}/>Custom Thruster Distribution</label>{custom&&current.thrusterIds.map(id=><label key={id}>{labelSystem(id,t.libraryId)}{current.bioGroups&&<select aria-label={labelSystem(id,t.libraryId)+' Direction'} disabled={!!t.movement.bioDirections?.[id]} value={t.movement.bioDirections?.[id]??manual.directions[id]??(current.bioGroups[0]==='any'?'aft':current.bioGroups[0])} onChange={e=>setManual(old=>({...old,directions:{...old.directions,[id]:e.target.value}}))}>{(current.bioGroups.includes('any')?['forward','aft','port','starboard']:current.bioGroups).map(d=><option key={d} value={d}>{d}</option>)}</select>}<input type="number" min="0" max={Math.max(0,(current.maxMultiplier??2)*(ledger[id]?.rating??0)-(ledger[id]?.used??0))} step="1" value={manual.allocation[id]??0} onChange={e=>setManual(old=>({...old,allocation:{...old.allocation,[id]:Number(e.target.value)}}))}/></label>)}</>}
   <p>{projected?projected.engineThrustSpent-spent:pick.cost} Engine Thrust · Destination ({destination.q}, {destination.r}) · Speed {destination.speed}<br/>Facing: {facingLabel(destination.facing)} · Travel Direction: {destinationTravel===null?'Stationary':facingLabel(destinationTravel)}</p>
   {projected&&Object.entries(after).some(([,l])=>l.used>l.rating)&&<p className="error">End-Of-Turn Critical Checks: {Object.entries(after).filter(([,l])=>l.used>l.rating).map(([id,l])=>labelSystem(id,t.libraryId)+' +'+(l.used-l.rating)+' Overthrust').join(', ')}</p>}
   {previewError&&<p className="error">{previewError}</p>}<button disabled={busy||!!previewError} onClick={()=>submitMovement(pick.action)}>{speedStage?'Commit Speed':finalTravel&&pick.action.type==='turn'?'Commit Final Turn':'Commit Manoeuvre'}</button>
  </>:!canAdvance&&<p>{state.remaining>0?'Resolve The Required Manoeuvre Before Normal Travel.':options.length?'Choose A Manoeuvre Or Finish Movement.':'No Legal Manoeuvre Is Currently Available.'}</p>}
  {!!detail.recoveryObjects?.some(x=>x.status==='adrift')&&<details><summary>Recovery Contacts</summary>{detail.recoveryObjects.filter(x=>x.status==='adrift').map(x=><p key={x.id}>{x.label} · Hex ({x.q}, {x.r}) · Speed {x.speed} · {x.speed===0?'Stationary':facingLabel(movementHeading(x))}</p>)}</details>}
  {(!e.shadowPhase?.fighterBlocked?detail.hangarGrapples??[]:[]).map(o=><button key={o.craftId+':'+o.bayId} disabled={busy} onClick={()=>send({type:'hangar-grapple',craftId:o.craftId,bayId:o.bayId})}>Recover {o.label} Into {labelSystem(o.bayId,t.libraryId)}</button>)}

  {!speedStage&&completion.canFinish&&<fieldset><legend>Confirm Final Movement</legend><p>Final Hex ({ship.q}, {ship.r}) · Speed {ship.speed} · Facing {facingLabel(state.facing)} · Travel Direction {ship.speed===0?'Stationary':facingLabel(movementHeading(state))}</p><p>Hexes Travelled {state.moved} · Engine Thrust Used {spent}/{totalThrust} · Unused Thrust {Math.max(0,totalThrust-spent)} · Turn Delay Carried Forward {state.turnDelayRemaining}</p>{state.rollInProgress&&<p>Roll In Progress · Carries Into Next Turn</p>}{state.pivotInProgress&&<p>Pivot In Progress · Carries Into Next Turn</p>}{state.extendedTurn&&<p>Extended Turn In Progress · Resolve Next Turn</p>}{Object.entries(ledger).some(([,l])=>l.used>l.rating)&&<p className="error">Overthrust Critical Checks Remain Pending At End Of Combat Turn.</p>}{pick&&<p className="hint">The Selected Manoeuvre Is Only A Preview. Commit It First If You Want To Perform It.</p>}<button disabled={busy} className="secondary" onClick={()=>send({type:'movement-done',shipId:ship.id})}>{held?'Hold Tractor Link':'Finish Movement'}</button></fieldset>}
  {!speedStage&&!completion.canFinish&&<p className="hint">Finish Movement Becomes Available After The Remaining {state.remaining} Hexes Have Been Travelled.</p>}
 </>;
}
