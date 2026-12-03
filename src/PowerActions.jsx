import {guardianModeForMount,guardianPowerMode} from '../shared/guardian-array.mjs';
import {hullProfile} from '../shared/vorchar.mjs';
import React,{useState} from 'react';
import {SYSTEMS,systemPowerForHull,effectiveCondition,labelSystem} from '../shared/ship-condition.mjs';
import {extraEWCost} from '../shared/preturn.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {Amount,numbers} from './BattleActionInputs.jsx';
export function Power({t,ship,turn,send,busy,detail}){
 const hull=hullProfile(t.libraryId)||LIB,systemPower=systemPowerForHull(hull.id);
 const [deactivated,setDeactivated]=useState(()=>t.jump?.maintaining?hull.weaponMounts.map(x=>x.id).filter(id=>!effectiveCondition(t,turn).destroyedSystems.includes(id)):[]),[purchasedThrust,setThrust]=useState(0),[extraEW,setEW]=useState(0),[shutdown,setShutdown]=useState(false);
 const [tractorReserve,setTractorReserve]=useState({});
 const e=effectiveCondition(t,turn),tractors=hull.scs.systems.filter(x=>x.kind==='tractor'&&!e.destroyedSystems.includes(x.id)),guardians=hull.weaponMounts.filter(m=>m.weaponId==='guardian-array'&&!e.destroyedSystems.includes(m.id));
 const [guardianModes,setGuardianModes]=useState(()=>Object.fromEntries(guardians.map(m=>{const mode=guardianModeForMount(t,m.id);return [m.id,mode.pendingMode||mode.mode];})));
 const modes=Object.fromEntries(guardians.map(m=>[m.id,guardianPowerMode(t,turn,guardianModes[m.id],m.id)]));
 const inactive=[...new Set([...deactivated,...guardians.filter(m=>modes[m.id].mode==='switching').map(m=>m.id)])],powerPerThrust=hull.engineEfficiency.power/hull.engineEfficiency.thrust;
 const available=t.jump?.maintaining?0:Math.max(0,hull.extraPower-e.reactorLoss+inactive.reduce((n,id)=>n+systemPower[id],0));
 const forced=hull.extraPower-e.reactorLoss+inactive.reduce((n,id)=>n+systemPower[id],0)<0,off=shutdown||forced;
 const reserved=off||t.jump?.maintaining?{}:Object.fromEntries(tractors.map(x=>[x.id,Math.max(0,Number(tractorReserve[x.id]??0))]));
 const tractorPower=Object.values(reserved).reduce((a,b)=>a+b,0),spare=Math.max(0,available-tractorPower);
 const maxEW=!t.jump?.maintaining&&e.sensorStrength&&!inactive.includes('sensors')&&!off?numbers(4).filter(n=>extraEWCost(hull.sensorStrength,n)<=spare).at(-1):0;
 const ew=Math.min(extraEW,maxEW),maxThrust=t.jump?.maintaining||e.commandDisabled||e.engineShort||e.destroyedSystems.includes('engine')||off?0:Math.floor((spare-extraEWCost(hull.sensorStrength,ew))/powerPerThrust),thrust=Math.min(purchasedThrust,maxThrust);
 return <>{guardians.map(m=><React.Fragment key={m.id}><label>{guardians.length===1?'Guardian Array Mode':'Guardian Array · Mount '+m.mountNumber+' Mode'}<select value={guardianModes[m.id]} onChange={event=>setGuardianModes(old=>({...old,[m.id]:event.target.value}))}><option value="defensive">Defensive · Intercept For This Ship Or Eligible Friendlies</option><option value="offensive">Offensive · Fighters And Shuttles Only</option></select></label><p>{turn===1?'Starting Mode Is Available Immediately':'Changing Mode Deactivates This Array For One Full Turn'}{modes[m.id].mode==='switching'?' · Ready Turn '+modes[m.id].readyTurn:''}</p></React.Fragment>)}<p><strong>{available}</strong> Power Available · <strong>{off?0:available-tractorPower-Math.ceil(thrust*powerPerThrust)-extraEWCost(hull.sensorStrength,ew)}</strong> Remaining</p>
  {e.reactorLoss>0&&<p>Reactor Criticals: −{e.reactorLoss} Power</p>}
  {t.jump?.maintaining&&<p>Maintaining Jump Point: Weapons And Hangar Must Remain Shut Down; All Spare Power Goes To The Jump Engine.</p>}<fieldset><legend>Deactivate Systems To Release Power</legend>{Object.entries(systemPower).filter(([id])=>!e.destroyedSystems.includes(id)&&(id!=='jump_aft_centre'||!detail?.operations||t.condition.damage.tracks.jump_aft_centre.marked>hull.scs.systems.find(x=>x.id==='jump_aft_centre').boxes/2)).map(([id,power])=><label className="check-row" key={id}><input type="checkbox" disabled={t.jump?.maintaining||modes[id]?.mode==='switching'} checked={inactive.includes(id)} onChange={event=>setDeactivated(old=>event.target.checked?[...old,id]:old.filter(x=>x!==id))}/>{labelSystem(id)} · {power} Power</label>)}</fieldset>
  {t.condition.effects.containmentBreach&&<label className="check-row"><input type="checkbox" checked={shutdown} onChange={e=>setShutdown(e.target.checked)}/>Shut Down Reactor To Avoid Detonation ({t.condition.damage.tracks.reactor.marked}% Risk)</label>}
  {tractors.map(b=><label key={b.id}>Tractor Power Reservation · {labelSystem(b.id)}<input type="number" min="0" max={available} step="1" disabled={off||!!t.jump?.maintaining} value={tractorReserve[b.id]??0} onChange={e=>setTractorReserve(old=>({...old,[b.id]:Math.max(0,Math.floor(Number(e.target.value)||0))}))}/>{(detail.tractorLinks??[]).filter(l=>l.sourceId===ship.id&&l.beamId===b.id).map(l=><span key={l.targetId}>Maintain Link: {l.requiredPower} Power Required</span>)}</label>)}
  {off?<p className="error">Reactor Shutdown: No Powered Systems Or Purchased Thrust This Turn.{forced?' Deactivate more systems to cover the shortage, or commit shutdown.':''}</p>:<><div className="thrust-purchase"><Amount label={'Extra Thrust · '+powerPerThrust+' Power Each'} value={thrust} max={maxThrust} onChange={setThrust}/><p><strong>Current Thrust: {e.freeThrust+thrust}</strong><br/>{e.freeThrust} Available + {thrust} Extra</p></div>{maxEW>0&&<Amount label={'Extra EW · '+(hull.sensorStrength+1)+' Power For The First Point'} value={ew} max={maxEW} onChange={setEW}/>}</>}
  <button disabled={busy||tractorPower>available} onClick={()=>send({type:'power',deactivated:inactive,...(guardians.length?{guardianModes}:{}),purchasedThrust:off?0:thrust,extraEW:off?0:ew,...(tractors.length?{tractorReserve:reserved}:{}),shutdown})}>Commit Power</button>
 </>;
}
