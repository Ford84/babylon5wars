import {guardianCanProtect,guardianPowerMode} from '../shared/guardian-array.mjs';
import {hullProfile} from '../shared/vorchar.mjs';
import React,{useState} from 'react';
import {SYSTEMS,systemPowerForHull,effectiveCondition,labelSystem} from '../shared/ship-condition.mjs';
import {extraEWCost} from '../shared/preturn.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {Amount,numbers} from './BattleActionInputs.jsx';
export function Power({t,ship,turn,send,busy,detail}){
 const hull=hullProfile(t.libraryId)||LIB,systemPower=systemPowerForHull(hull.id);
 const [deactivated,setDeactivated]=useState(()=>t.jump?.maintaining?hull.weaponMounts.map(x=>x.id).filter(id=>!effectiveCondition(t,turn).destroyedSystems.includes(id)):[]),[purchasedThrust,setThrust]=useState(0),[extraEW,setEW]=useState(0),[shutdown,setShutdown]=useState(false);
 const [guardianMode,setGuardianMode]=useState(t.guardianMode?.pendingMode||t.guardianMode?.mode||'defensive');
 const hasGuardian=hull.weaponMounts.some(m=>m.weaponId==='guardian-array')&&!effectiveCondition(t,turn).destroyedSystems.includes('guardian'),mode=hasGuardian?guardianPowerMode(t,turn,guardianMode):null,inactive=[...new Set([...deactivated,...(mode?.mode==='switching'?['guardian']:[])])];
 const e=effectiveCondition(t,turn),available=t.jump?.maintaining?0:Math.max(0,hull.extraPower-e.reactorLoss+inactive.reduce((n,id)=>n+systemPower[id],0));
 const forced=hull.extraPower-e.reactorLoss+inactive.reduce((n,id)=>n+systemPower[id],0)<0,off=shutdown||forced;
 const maxEW=!t.jump?.maintaining&&e.sensorStrength&&!inactive.includes('sensors')&&!off?numbers(4).filter(n=>extraEWCost(hull.sensorStrength,n)<=available).at(-1):0;
 const ew=Math.min(extraEW,maxEW),maxThrust=t.jump?.maintaining||e.commandDisabled||e.engineShort||e.destroyedSystems.includes('engine')||off?0:Math.floor((available-extraEWCost(hull.sensorStrength,ew))/2),thrust=Math.min(purchasedThrust,maxThrust);
 return <>{hasGuardian&&<><label>Guardian Array Mode<select value={guardianMode} onChange={e=>setGuardianMode(e.target.value)}><option value="defensive">Defensive · Intercept For This Ship Or Eligible Friendlies</option><option value="offensive">Offensive · Fighters And Shuttles Only</option></select></label><p>{turn===1?'Starting Mode Is Available Immediately':'Changing Mode Deactivates The Array For One Full Turn'}{mode?.mode==='switching'?' · Ready Turn '+mode.readyTurn:''}</p></>}<p><strong>{available}</strong> Power Available · <strong>{off?0:available-thrust*2-extraEWCost(hull.sensorStrength,ew)}</strong> Remaining</p>
  {e.reactorLoss>0&&<p>Reactor Criticals: −{e.reactorLoss} Power</p>}
  {t.jump?.maintaining&&<p>Maintaining Jump Point: Weapons And Hangar Must Remain Shut Down; All Spare Power Goes To The Jump Engine.</p>}<fieldset><legend>Deactivate Systems To Release Power</legend>{Object.entries(systemPower).filter(([id])=>!e.destroyedSystems.includes(id)&&(id!=='jump_aft_centre'||!detail?.operations||t.condition.damage.tracks.jump_aft_centre.marked>hull.scs.systems.find(x=>x.id==='jump_aft_centre').boxes/2)).map(([id,power])=><label className="check-row" key={id}><input type="checkbox" disabled={t.jump?.maintaining||id==='guardian'&&mode?.mode==='switching'} checked={inactive.includes(id)} onChange={event=>setDeactivated(old=>event.target.checked?[...old,id]:old.filter(x=>x!==id))}/>{labelSystem(id)} · {power} Power</label>)}</fieldset>
  {t.condition.effects.containmentBreach&&<label className="check-row"><input type="checkbox" checked={shutdown} onChange={e=>setShutdown(e.target.checked)}/>Shut Down Reactor To Avoid Detonation ({t.condition.damage.tracks.reactor.marked}% Risk)</label>}
  {off?<p className="error">Reactor Shutdown: No Powered Systems Or Purchased Thrust This Turn.{forced?' Deactivate more systems to cover the shortage, or commit shutdown.':''}</p>:<><div className="thrust-purchase"><Amount label="Extra Thrust · 2 Power Each" value={thrust} max={maxThrust} onChange={setThrust}/><p><strong>Current Thrust: {e.freeThrust+thrust}</strong><br/>{e.freeThrust} Available + {thrust} Extra</p></div>{maxEW>0&&<Amount label={'Extra EW · '+(hull.sensorStrength+1)+' Power For The First Point'} value={ew} max={maxEW} onChange={setEW}/>}</>}
  <button disabled={busy} onClick={()=>send({type:'power',deactivated:inactive,...(hasGuardian?{guardianMode}:{}),purchasedThrust:off?0:thrust,extraEW:off?0:ew,shutdown})}>Commit Power</button>
 </>;
}
