import {graviticShieldConfig,graviticShieldPowerPlan} from '../shared/gravitic-shields.mjs';
import {fixedSystemPower} from '../shared/advanced-ship-state.mjs';
import {adaptiveOptions} from '../shared/adaptive-armour.mjs';
import {weaponType} from '../shared/weapon-types.mjs';
import React,{useState} from 'react';
import {Power} from './PowerActions.jsx';
import {Movement} from './MovementActions.jsx';
import {EWActions,ElintDisruption} from './ElintActions.jsx';
import {Weapons} from './WeaponActions.jsx';
import {hullProfile} from '../shared/hull-registry.mjs';
import {apparentSignature} from '../shared/chameleon-sensors.mjs';
import {labelSystem} from '../shared/ship-condition.mjs';
export function PrivateDefence({detail,ship,send,busy}){
 const r=detail.privateDefence??detail.researchDefence,[assignments,setAssignments]=useState({}),[directions,setDirections]=useState({}),[fighterAssignments,setFighterAssignments]=useState({}),[ballisticDirections,setBallisticDirections]=useState({}),[shields,setShields]=useState({}),[ballisticShields,setBallisticShields]=useState({});
 if(detail.damageChoice){const p=detail.damageChoice;return <><p>Allocate The Apparent Hit</p>{p.choices.map(value=><button key={value} disabled={busy} onClick={()=>send({type:'damage-choice',attackId:p.attackId,value})}>{String(value).replaceAll('_',' ')}</button>)}</>;}
 if(!r)return <p>Waiting For Combat Resolution.</p>;
 const key=a=>a.shipId+':'+a.mountId+':'+a.gun;
 const ball=r.ballisticIncoming??[],isBallistic=id=>ball.some(a=>a.id===id);
 const shieldOptions=r.shieldChoices??[];
 const shieldPicker=(id,choices,value,set)=>choices?.length>0&&<label>Covering Shield<select value={value[id]??''} onChange={e=>set(old=>({...old,[id]:e.target.value}))}><option value="">Select Shield</option>{choices.map(c=><option key={c.id} value={c.id}>{String(c.id).replaceAll('_',' ')} · Strength {c.strength}{c.absorptionDisabled?' · No Absorption':''}</option>)}</select></label>;
 const name=id=>[...detail.ships,...(detail.fighterFlights??[]),...(detail.shuttles??[])].find(s=>s.id===id)?.label??'Vessel';
 return <><h3>Incoming Fire</h3>{r.incoming.map(a=><p key={a.id}>{name(a.shipId)} · {a.weaponId} · {a.mode}</p>)}{r.directions.map(d=><label key={d.id}>{name(d.sourceId)} — Incoming Direction<select value={directions[d.id]??''} onChange={e=>setDirections(old=>({...old,[d.id]:e.target.value}))}><option value="">Select Direction</option>{d.choices.map(v=><option key={v} value={v}>{v}</option>)}</select></label>)}{shieldOptions.map(a=><div key={a.id}><p>{name(a.sourceId)} → {name(a.targetId)}</p>{shieldPicker(a.id,a.choices,shields,setShields)}</div>)}{ball.map(a=><div key={a.id}><p>{a.sourceLabel} · {a.count} {a.munitionLabel??'Torpedo'}{a.count!==1?'s':''} · {a.targetLabel}</p>{a.requiresAspect&&<label>Incoming Direction<select value={ballisticDirections[a.id]??''} onChange={e=>setBallisticDirections(old=>({...old,[a.id]:e.target.value}))}><option value="">Select Direction</option>{a.aspectChoices.map(v=><option key={v} value={v}>{v}</option>)}</select></label>}{shieldPicker(a.id,a.shieldChoices,ballisticShields,setBallisticShields)}</div>)}{r.reserves.map(a=><label key={key(a)}>{name(a.shipId)} · {labelSystem(a.mountId,detail.ships.find(x=>x.id===a.shipId)?.public_state.libraryId)} · Gun {a.gun}<select value={assignments[key(a)]??''} onChange={e=>setAssignments(old=>({...old,[key(a)]:e.target.value}))}><option value="">Do Not Intercept</option>{r.incoming.map(x=><option key={x.id} value={x.id}>{name(x.shipId)} · {x.weaponId}</option>)}{ball.filter(x=>x.allowedGuns.includes(key(a))).map(x=><option key={x.id} value={x.id}>{x.sourceLabel} · {x.munitionLabel??'Torpedo'}{x.count!==1?'s':''}</option>)}</select></label>)}
 {(r.fighterReserves??[]).map(g=><label key={g.id}>{g.label} · Fighter {g.slot} · {g.rating}<select value={fighterAssignments[g.id]??''} onChange={e=>setFighterAssignments(old=>({...old,[g.id]:e.target.value}))}><option value="">Do Not Intercept</option>{r.incoming.filter(x=>x.interceptable!==false).map(x=><option key={x.id} value={x.id}>{name(x.shipId)} · {x.weaponId}</option>)}{ball.map(x=><option key={x.id} value={x.id}>{x.sourceLabel} · {x.munitionLabel??'Torpedo'}{x.count!==1?'s':''}</option>)}</select></label>)}
 <button disabled={busy||r.directions.some(d=>!directions[d.id])||ball.some(a=>a.requiresAspect&&!ballisticDirections[a.id]||a.shieldChoices?.length&&!ballisticShields[a.id])||shieldOptions.some(a=>!shields[a.id])} onClick={()=>send({type:'defence',directions,shieldChoices:Object.fromEntries(shieldOptions.map(a=>[a.id,shields[a.id]])),assignments:r.reserves.filter(a=>assignments[key(a)]&&!isBallistic(assignments[key(a)])).map(a=>({...a,attackId:assignments[key(a)]})),...(ball.length?{ballisticDirections,ballisticShieldChoices:Object.fromEntries(ball.filter(a=>a.shieldChoices?.length).map(a=>[a.id,ballisticShields[a.id]])),ballisticAssignments:r.reserves.filter(a=>isBallistic(assignments[key(a)])).map(a=>({...a,attackId:assignments[key(a)]}))}:{}),...((r.fighterReserves??[]).length?{fighterAssignments:r.fighterReserves.filter(g=>fighterAssignments[g.id]).map(g=>({flightId:g.flightId,groupId:g.id,attackId:fighterAssignments[g.id]}))}:{})})}>Lock Defence And Resolve Fire</button></>;
}
export function SignaturePower({t,send,...props}){
 const css=t.chameleon,apparent=css?.disguiseHullId&&!css.revealed?hullProfile(css.disguiseHullId):null;
 const [status,setStatus]=useState(()=>apparent?apparentSignature(css,apparent):{});
 const defences=css?.apparentDefences,config=apparent&&defences?graviticShieldConfig(apparent):null;
 const fixed=apparent&&defences?fixedSystemPower(apparent):{},switchable=apparent&&defences?apparent.scs.systems.filter(x=>['shield','jammer','shield-generator'].includes(x.kind)&&Object.hasOwn(fixed,x.id)):[];
 const dead=apparent?apparent.scs.systems.filter(x=>(css.apparentDamage?.tracks?.[x.id]?.marked??0)>=x.boxes).map(x=>x.id):[];
 const [inactive,setInactive]=useState(()=>defences?.deactivated??[]),[emitters,setEmitters]=useState(null);
 const eligible=Object.values(config?.emitters??{}).filter(x=>!dead.includes(x.id)&&!dead.includes(x.generatorId)&&!inactive.includes(x.generatorId));
 const plan=config?graviticShieldPowerPlan(config,defences.advancedSystems,{turn:props.turn,selected:emitters===null?undefined:emitters.filter(id=>eligible.some(x=>x.id===id)),dead,deactivated:inactive,shutdown:dead.includes('reactor')}):null;
 return <>{apparent&&<fieldset disabled={props.busy}><legend>Private False Weapon Signature</legend><p>Choose Which Apparent Weapons Seem Powered. This Does Not Change Actual Power Or Arming.</p>{apparent.weaponMounts.map(m=><label key={m.id}><input type="checkbox" checked={status[m.id]??true} onChange={e=>setStatus(old=>({...old,[m.id]:e.target.checked}))}/>{labelSystem(m.id,apparent.id)}</label>)}</fieldset>}{switchable.length>0&&<fieldset disabled={props.busy}><legend>Private Apparent Defensive Power</legend>{switchable.map(x=><label key={x.id}><input type="checkbox" checked={!inactive.includes(x.id)&&!dead.includes(x.id)} disabled={dead.includes(x.id)} onChange={ev=>setInactive(old=>ev.target.checked?old.filter(id=>id!==x.id):[...old,x.id])}/>{labelSystem(x.id,apparent.id)}</label>)}{plan&&<><p>Apparent Additional Shield Demand {plan.totalPower}</p>{eligible.map(x=><label key={x.id}><input type="checkbox" checked={plan.active.includes(x.id)} onChange={ev=>setEmitters(ev.target.checked?[...plan.active,x.id]:plan.active.filter(id=>id!==x.id))}/>{labelSystem(x.id,apparent.id)}</label>)}</>}</fieldset>}<Power {...props} t={t} send={c=>send(apparent?{...c,apparentWeaponStatus:status,...(defences?{apparentDefenceDeactivated:inactive}:{}),...(plan?{apparentActiveGraviticShields:plan.active}:{})}:c)}/></>;
}
export function ApparentEW({t,turn,send,busy,...props}){
 const armour=!t.chameleon?.revealed?t.chameleon?.apparentDefences?.advancedSystems?.adaptiveArmour:null;
 const [additions,setAdditions]=useState({}),opts=armour?adaptiveOptions(armour,turn):null;
 const spent=Object.values(additions).reduce((a,b)=>a+b,0),preSpent=Object.entries(additions).reduce((a,[c,n])=>a+Math.max(0,n-(opts?.learned[c]??0)),0);
 const invalid=!!opts&&(spent>opts.remaining||preSpent>opts.preRemaining);
 return <>{armour&&<fieldset disabled={busy}><legend>Private Simulated Adaptive Armour · Announced With EW</legend><p>{opts.remaining-spent} Of {armour.pool} Points Remaining. Separate From Real Armour And Sensor EW.</p>{Object.entries(armour.allocated).map(([c,n])=><p key={c}>{weaponType(c).label} +{n}</p>)}{Object.entries(opts.available).filter(([,n])=>n>0).map(([c,n])=><label key={c}>Add {weaponType(c).label} Armour<select value={additions[c]??0} onChange={e=>setAdditions(old=>({...old,[c]:Number(e.target.value)}))}>{Array.from({length:n+1},(_,i)=><option key={i} value={i}>{i}</option>)}</select></label>)}{invalid&&<p className="error">Apparent Armour Pool Or Starting Allowance Exceeded</p>}</fieldset>}<EWActions {...props} t={t} turn={turn} busy={busy||invalid} send={c=>send(armour?{...c,apparentAdaptiveArmour:additions}:c)}/></>;
}
export default function CSSResearchActions({detail,userId,send,busy}){
 const phase=detail.game.phase_id,[penalty,setPenalty]=useState(0);
 const ship=detail.ships.find(x=>x.owner_id===userId),t=ship?.private_state?.trial;
 if(!t||detail.game.status!=='active')return null;
 if(!detail.needsAction)return <section className="panel"><h2>Waiting For Opponent</h2></section>;
 if(detail.privatePhase){const task=detail.privatePhase;return <section className="panel"><h2>Private Damage Resolution</h2><p>{task.choiceType==='fighterSlot'?'Select the fighter to receive this hit.':'Resolve the actual hit on your ship before normal fire resolution resumes. Your opponent sees only the public battle phase.'}</p>{task.choices.map(value=><button key={value} type="button" disabled={busy} onClick={()=>send({type:'private-phase-complete',taskId:task.id,value})}>{task.choiceType==='fighterSlot'?'Fighter '+value:labelSystem(value,ship.public_state.libraryId)}</button>)}</section>;}
 const props={ship,t,turn:detail.turn,detail,busy,send:c=>send({...c,shipId:ship.id})};
 return <section className="panel"><h2>Research Battle Actions</h2>
 {phase==='power'&&<SignaturePower {...props}/>}
 {phase==='initiative'&&<><label>Voluntary Initiative Modifier<input type="number" min="-20" max="0" value={penalty} onChange={e=>setPenalty(Math.max(-20,Math.min(0,Number(e.target.value)||0)))}/></label><button disabled={busy} onClick={()=>props.send({type:'initiative',unitId:ship.id,voluntaryPenalty:penalty})}>Roll Initiative</button></>}
 {phase==='ew_commit'&&<ApparentEW {...props}/>}
 {phase==='ew_disruption'&&<ElintDisruption {...props} userId={userId}/>}
 {phase==='movement'&&<Movement {...props}/>}
 {phase==='fire_commit'&&<><p>Standard, Raking, Piercing, Single-Target Pulse, Ship-Target Burst Beam And Reviewed Flash Weapons. No Called Shots.</p><Weapons {...props}/></>}
 {phase==='fire_resolution'&&<PrivateDefence {...props}/>}
 </section>;
}
