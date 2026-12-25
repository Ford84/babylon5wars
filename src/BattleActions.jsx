import {SurrenderOffer,SurrenderResponse} from './SurrenderControls.jsx';
import {hullProfile} from '../shared/hull-registry.mjs';
import {orderUnitLabel} from './order-unit.mjs';
import GravityNetActions from './GravityNetActions.jsx';
import {PrivateDefence,SignaturePower,ApparentEW} from './CSSResearchActions.jsx';
import {labelSystem} from '../shared/ship-condition.mjs';
import RepairActions from './RepairActions.jsx';
import PodMovement from './PodMovement.jsx';
import GrappleMovement from './GrappleMovement.jsx';
import BoardingActions from './BoardingActions.jsx';
import BallisticActions from './BallisticActions.jsx';
import DiceRequest from './DiceRequest.jsx';
import {TractorActions} from './TractorActions.jsx';
import {EWActions,ElintDisruption} from './ElintActions.jsx';
import {JumpFormation,VortexActions,HangarActions,ShuttleMovement} from './OperationsActions.jsx';
import CriticalActions from './CriticalActions.jsx';
import React,{useState,useEffect} from 'react';
import GuidedCombat from './GuidedCombat.jsx';
import {Power} from './PowerActions.jsx';
import {Movement} from './MovementActions.jsx';
import {Weapons,Defence} from './WeaponActions.jsx';
import {CarrierEscape,FighterOrders,FighterDamage,FighterAttackResult,FighterShipDamage,CombatPivots,FighterAspect,ShadowFighterDischarge} from './FighterActions.jsx';
import {CloseCombatEW} from './CloseCombatActions.jsx';
function MeteorInterception({detail,send,busy}){
 const p=detail.meteorPending,[selected,setSelected]=useState([]);
 if(p.waiting||!detail.needsAction)return <section className="panel battle-actions"><h2>Meteor Swarm</h2><p>Waiting For Required Player</p></section>;
 const guns=p.guns.filter(g=>selected.includes(g.id)),rating=guns.reduce((n,g)=>n-g.intercept,0);
 return <section className="panel battle-actions" aria-live="polite"><h2>Incoming Meteor · {p.strike} Of {p.total}</h2><p>{p.shipLabel} · Hex ({p.q}, {p.r}) · Speed {p.speed}</p><p>Meteor Check: {p.roll} → {p.adjustedRoll}. Incoming Damage: 1D10 + {p.speed}, Before Armour.</p><fieldset><legend>Choose Reserved Defensive Guns</legend>{p.guns.map(g=><label className="check-row" key={g.id}><input type="checkbox" checked={selected.includes(g.id)} disabled={busy} onChange={e=>setSelected(old=>e.target.checked?[...old,g.id]:old.filter(id=>id!==g.id))}/>{g.mountId.replaceAll('_',' ')} · Gun {g.gun} · Reduces Damage By {-g.intercept}</label>)}</fieldset><p>Selected Interception: {rating} Damage Reduction. Unused Guns Remain Reserved For Later Meteors.</p><button disabled={busy||!guns.length} onClick={()=>send({type:'meteor-intercept',id:p.id,guns:guns.map(g=>g.id)})}>Intercept Meteor</button><button className="secondary" disabled={busy} onClick={()=>send({type:'meteor-intercept',id:p.id,guns:[]})}>Accept Strike · Save Guns</button><p>Movement Remains Paused Until This Hex Is Resolved.</p></section>;
}
function ShadowTelepathyActions({detail,send,busy}){
 const options=detail.shadowTelepathOptions??[];
 return <section className="panel battle-actions"><h2>Telepathic Attacks</h2>{!detail.needsAction?<p>Waiting For Required Player</p>:options.map(o=><div key={o.unitId}><h3>{o.label}</h3><p>{o.maintaining?'Maintain The Existing Psychic Lock Or Release It.':'Select A Visible Shadow Vessel, Relocate Or Pass.'}</p>{o.targets.map(t=><button key={t.targetId} disabled={busy} onClick={()=>send({type:'shadow-telepath',unitId:o.unitId,targetId:t.targetId})}>{o.maintaining?'Maintain':'Attack'} {t.label} · D20 ≤ {t.threshold}</button>)}{o.relocations?.map(r=><button key={r.id} disabled={busy} onClick={()=>send({type:'shadow-telepath',unitId:o.unitId,relocateTo:r.id})}>Relocate To {r.label} · {r.turns} Turn{r.turns===1?'':'s'}</button>)}<button disabled={busy} onClick={()=>send({type:'shadow-telepath',unitId:o.unitId,targetId:null})}>{o.maintaining?'Release Lock':'Pass'}</button></div>)}</section>;
}
function EnormousEW({detail,send,busy}){
 const [choices,setChoices]=useState({});
 return <section className="panel"><h2>Blocked Offensive EW</h2><p>An enormous enemy unit is blocking the original target. Redirect the existing offensive EW to that unit, or retain the original allocation.</p>{detail.enormousEW.map(o=>{const k=JSON.stringify([o.shipId,o.from]);return <label className="check-row" key={k}><input type="checkbox" checked={!!choices[k]} onChange={e=>setChoices(old=>({...old,[k]:e.target.checked}))}/>{o.shipLabel} · {o.points} EW: {o.fromLabel} → {o.toLabel}</label>})}<button disabled={busy||!detail.needsAction} onClick={()=>send({type:'enormous-ew',redirects:detail.enormousEW.filter(o=>choices[JSON.stringify([o.shipId,o.from])]).map(({shipId,from,to})=>({shipId,from,to}))})}>Confirm EW Redirection</button></section>;
}
export default function BattleActions(props){
 const {detail,userId,send,scsFocus}=props,[localChosen,setLocalChosen]=useState('');
 const chosen=props.chosen??localChosen,setChosen=props.setChosen??setLocalChosen;
 useEffect(()=>{if(scsFocus&&detail.needsAction&&!detail.unitPhaseLocks?.[scsFocus.shipId]&&detail.ships.some(s=>s.id===scsFocus.shipId&&s.owner_id===userId&&!s.withdrawn&&!s.public_state?.condition?.shipDestroyed))setChosen(scsFocus.shipId);},[scsFocus,userId]);
 if(detail.surrenderPrompt)return <SurrenderResponse prompt={detail.surrenderPrompt} detail={detail} send={send} busy={props.busy}/>;
 if(detail.canContinueAI)return <section className="panel battle-actions"><h2>AI Fleet Actions</h2><p>Only automated participants are currently required. Continue the battle without issuing orders for them.</p><button disabled={props.busy} onClick={()=>send({type:'continue-ai'})}>Continue AI Actions</button></section>;
 if(detail.diceRequest)return <DiceRequest key={detail.diceRequest.id} {...props}/>;
 if(detail.game.phase_id==='enormous_ew')return <EnormousEW key={detail.game.turn} {...props}/>;
 if(detail.forcedJumpPending){const p=detail.forcedJumpPending;return <section className="panel battle-actions" aria-live="polite"><h2>Forced Movement · Enter Jump Point?</h2>{p.waiting?<p>Waiting For The Unit's Owner.</p>:<><p>{p.label} · Hex ({p.hex.q}, {p.hex.r}) · {p.remaining} Forced Hexes Remaining</p><p>Entering Is Optional. Enter Now To Disengage Or Continue The Forced Movement.</p>{p.points.map(point=><button key={point.id} disabled={props.busy} onClick={()=>send({type:'forced-jump-choice',id:p.id,enter:true,pointId:point.id})}>Enter {point.label}</button>)}<button className="secondary" disabled={props.busy} onClick={()=>send({type:'forced-jump-choice',id:p.id,enter:false})}>Continue Forced Movement</button></>}</section>;}
 if(detail.privatePhase){const task=detail.privatePhase,own=detail.ships.find(s=>s.owner_id===userId&&s.id===task.shipId);return <section className="panel battle-actions"><h2>Private Damage Resolution</h2><p>Resolve the actual hit. The public phase is unchanged.</p>{task.choices.map(value=><button key={value} disabled={props.busy} onClick={()=>send({type:'private-phase-complete',taskId:task.id,value})}>{typeof value==='number'?'Fighter '+value:labelSystem(value,own?.public_state?.libraryId)}</button>)}</section>;}
 if(detail.collisionPending){const p=detail.collisionPending,act=value=>send({type:'collision-action',id:p.id,stage:p.stage,...(value!==undefined?{value}:{})});return <section className="panel battle-actions" aria-live="polite"><h2>Compulsory Collision</h2><p>{p.attackerLabel} → {p.targetLabel}{p.fighterSlot?' · Fighter '+p.fighterSlot:''}</p>{p.recipient&&<p>Damage To {p.recipient}{p.amount?' · '+p.amount+' Damage':''}</p>}{p.stage==='attempt'&&<p>Collision Check: D20 {p.modifier>=0?'+':''}{p.modifier} ≥ 13</p>}{!detail.needsAction?<p>Waiting For Required Player</p>:p.choices.length?p.choices.map(value=><button key={value} disabled={props.busy} onClick={()=>act(value)}>{String(value).replaceAll('_',' ')}</button>):<button disabled={props.busy} onClick={()=>act()}>{({attempt:'Roll Collision D20',severity:'Roll Ramming Severity D20',location:'Roll Raking Location D20',primary:'Roll Primary Location D20'})[p.stage]}</button>}</section>;}
 if(detail.energyMinePending){const p=detail.energyMinePending,m=p.mine,act=value=>send({type:'energy-mine-action',id:p.id,stage:p.stage,...(value!==undefined?{value}:{})});return <section className="panel battle-actions" aria-live="polite"><h2>Energy Mine · {p.stage==='result'?'Resolved':p.stage==='choice'?'Defender Chooses Location':p.stage==='location'?'Flash Hit Location':'Detonation'}</h2>{m.target&&<p>Declared Target: Q {m.target.q} · R {m.target.r}</p>}{m.hitRoll!=null&&<p>Detonation D20: {m.hitRoll} · Target 15</p>}{m.impact&&<p>{m.impact.kind==='fizzle'?'Mine Fizzled':m.impact.kind+' · Q '+m.impact.hex.q+' · R '+m.impact.hex.r}</p>}{p.recipients?.map(x=><p key={x.targetId}>{[...detail.ships,...(detail.fighterFlights??[]),...(detail.shuttles??[])].find(u=>u.id===x.targetId)?.label??x.targetId} · {x.damage} Damage{x.eachFighter?' Per Fighter':''}</p>)}{p.remaining!=null&&<p>Flash Damage Remaining: {p.remaining}</p>}{!detail.needsAction?<p>Waiting For Required Player</p>:p.choices.length?p.choices.map(value=><button key={value} disabled={props.busy} onClick={()=>act(value)}>{String(value).replaceAll('_',' ')}</button>):<button disabled={props.busy} onClick={()=>act()}>{({hit:'Roll Detonation D20',scatter:'Roll Scatter D10',distance:'Roll Distance D5',location:'Roll Flash Hit Location',result:'OK'})[p.stage]}</button>}</section>;}
 if(detail.dewPending){const p=detail.dewPending;return <section className="panel battle-actions"><h2>DEW Mine Damage</h2>{p.waiting?<p>Waiting For Defender</p>:<><p>Choose the eligible {p.choiceType==='system'?'system':'hull section'}.</p>{p.choices.map(value=><button key={value} disabled={props.busy} onClick={()=>send({type:'dew-choice',attackId:p.attackId,value})}>{String(value).replaceAll('_',' ')}</button>)}</>}</section>;}
 if(detail.minePending){const p=detail.minePending;return <section className="panel battle-actions" aria-live="polite"><h2>Proximity Mine Strike</h2>{p.waiting?<p>Waiting For Defender</p>:<><p>{p.targetLabel} · Choose {p.choiceType}</p>{p.choices.map(value=><button key={value} disabled={props.busy} onClick={()=>send({type:'mine-choice',id:p.id,value})}>{typeof value==='number'?'Fighter '+value:String(value).replaceAll('_',' ')}</button>)}</>}</section>;}
 if(detail.meteorPending)return <MeteorInterception key={detail.meteorPending.id??'waiting'} {...props}/>;
 if(detail.pulsarPending){const p=detail.pulsarPending,act=value=>send({type:'pulsar-action',id:p.id,stage:p.stage,...(value!==undefined?{value}:{})});return <section className="panel battle-actions" aria-live="polite"><h2>Pulsar Mine · Movement Interrupted</h2><p>{p.sourceLabel} → {p.targetLabel} · {p.count} Craft Engaged</p><p>{({select:'Defender Selects Engaged Fighters',aspect:'Defender Chooses Incoming Aspect',roll:'Roll Attack D20',hit:'Defender Allocates Hits',result:'Attack Resolved'})[p.stage]}</p>{p.result&&<p>Roll {p.result.roll} · Target {p.result.targetNumber} · {p.result.hits} Hits · {p.result.damagePerHit} Damage Per Hit</p>}{p.trace.map((x,i)=><p key={i}>{x.slot?'Fighter '+x.slot:'Craft'} · {x.marked??x.damage??0} Damage</p>)}{!detail.needsAction?<p>Waiting For Required Player</p>:p.choices.length?p.choices.map(value=><button key={value} disabled={props.busy} onClick={()=>act(value)}>{typeof value==='number'?'Fighter '+value:String(value)}</button>):<button disabled={props.busy} onClick={()=>act()}>{p.stage==='roll'?'Roll Attack':'OK'}</button>}</section>;}
 if(detail.ballisticPending){const p=detail.ballisticPending,target=detail.ships.find(s=>s.id===p.targetId&&s.owner_id===userId);return <section className="panel"><h2>Ballistic Damage Allocation</h2>{detail.needsAction?<><p>Choose {p.choiceType==='piercingRemainder'?'a section to receive one extra piercing damage point':p.choiceType==='missileFlash'?'the Flash missile '+p.flashChoice:p.choiceType==='system'?'the eligible system':p.choiceType==='fighterSlot'?'the eligible fighter':p.choiceType==='rocketDiffuser'?'a diffuser tendril to destroy':'the eligible hull section'} for this ballistic hit.</p>{p.choices.map(value=><button key={value} disabled={props.busy} onClick={()=>send({type:'ballistic-choice',attackId:p.attackId,hitIndex:p.hitIndex,value})}>{typeof value==='number'?'Fighter '+value:labelSystem(value,target?.public_state?.libraryId)}</button>)}</>:<p>Waiting For Defender.</p>}</section>;}
 if(detail.carrierEscape)return <CarrierEscape key={detail.carrierEscape.carrierId} options={detail.carrierEscape} userId={userId} send={send} busy={props.busy}/>;
 if(detail.game.phase_id==='telepathic_attacks')return <ShadowTelepathyActions {...props}/>;
 if(detail.game.phase_id==='ballistic_launch')return <BallisticActions key={detail.game.turn} {...props}/>;
 if(detail.game.phase_id==='shadow_fighter_discharge')return <ShadowFighterDischarge key={detail.game.turn} {...props}/>;
 if(detail.game.phase_id==='adjust')return <RepairActions key={detail.game.turn} {...props}/>;
 if(detail.game.phase_id==='link_unlink')return <TractorActions key={detail.game.turn} {...props}/>;
 if(detail.pods?.pending||detail.pods?.movement)return <PodMovement {...props}/>;
 if(detail.grappling?.pending||detail.grappling?.attachedMover)return <GrappleMovement {...props}/>;
 if(['boarding_approach','marine_attack'].includes(detail.game.phase_id))return <BoardingActions {...props}/>;
 if(detail.game.phase_id==='weapon_movement')return <GravityNetActions key={detail.game.turn} {...props}/>;
 if(detail.game.phase_id==='combat_pivot')return <CombatPivots {...props}/>;
 if(detail.game.phase_id==='close_combat_ew')return <CloseCombatEW key={detail.closeCombatOptions?.[0]?.shipId} {...props}/>;
 if(detail.game.phase_id==='fighter_orders')return <FighterOrders key={detail.game.turn} {...props}/>;
 if(detail.game.phase_id==='fighter_aspect')return <FighterAspect {...props}/>;
 if(detail.game.phase_id==='fighter_attack_result')return <FighterAttackResult key={detail.fighterAttackResult?.attackId} {...props}/>;
 if(detail.game.phase_id==='fighter_ship_damage')return <FighterShipDamage {...props}/>;
 if(detail.game.phase_id==='fighter_damage')return <FighterDamage {...props}/>;
 const fighterScenario=detail.scenario?.shadowAutonomousFighters?.enabled===true;
 if(fighterScenario&&!detail.ships.some(x=>x.owner_id===userId&&!x.withdrawn&&!x.public_state?.condition?.shipDestroyed)){
  const phase=detail.game.phase_id;
  if(phase==='movement'&&[...(detail.fighterFlights??[]),...(detail.shuttles??[])].some(x=>x.id===detail.movingUnitId&&x.owner_id===userId))return <ShuttleMovement {...props}/>;
  if(phase==='fire_resolution'&&detail.resolution)return <GuidedCombat {...props}/>;
  if(!detail.needsAction)return <section className="panel"><h2>Waiting For Opponent</h2></section>;
  if(phase==='initiative')return <section className="panel"><h2>Fighter Initiative</h2><button disabled={props.busy} onClick={props.onInitiative}>Roll Initiative</button></section>;
  if(phase==='fire_resolution')return <Defence {...props} ship={{owner_id:userId}}/>;
 }
 const own=detail.ships.filter(x=>x.owner_id===userId&&!x.withdrawn&&!x.public_state.condition.shipDestroyed),movement=detail.game.phase_id==='movement',selected=movement?own.find(x=>x.id===detail.movingUnitId):own.find(x=>x.id===(props.jumpControl?.shipId??chosen)&&!detail.unitPhaseLocks?.[x.id])||own.find(x=>!detail.unitPhaseLocks?.[x.id])||own[0];
 return <>{!movement&&own.length>1&&detail.needsAction&&!detail.resolution&&!detail.criticalResolution&&!['initiative','ew_disruption'].includes(detail.game.phase_id)&&<label>Acting Ship<select value={selected?.id} onChange={e=>props.jumpControl?props.jumpControl.selectShip(e.target.value):setChosen(e.target.value)}>{own.filter(x=>!detail.unitPhaseLocks?.[x.id]).map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select></label>}<UnitBattleActions key={selected?.id+':'+detail.game.phase_id} {...props} activeShipId={selected?.id} send={c=>send({...c,shipId:selected?.id})}/></>;
}
function UnitBattleActions({detail,userId,send,busy,onInitiative,onAttackRevealed,activeShipId,scsFocus,jumpControl}){
 const ship=detail.ships.find(x=>x.id===activeShipId)||detail.ships.find(x=>x.owner_id===userId),t=ship?.private_state?.trial;
 useEffect(()=>{if(!scsFocus||scsFocus.shipId!==activeShipId||!detail.needsAction)return;const panel=document.getElementById('battle-actions');const target=[...(panel?.querySelectorAll('[data-scs-action]')??[])].find(el=>el.dataset.scsAction===scsFocus.systemId);if(target){target.scrollIntoView({block:'center'});const focusable=target.matches('button,input,select,[tabindex]')?target:target.querySelector('input:not(:disabled),select:not(:disabled),button:not(:disabled)');(focusable??target).focus({preventScroll:true});}},[scsFocus,activeShipId,detail.needsAction]);
 if(!t||!detail.automated||detail.game.status!=='active')return null;
 const phase=detail.game.phase_id,turn=detail.game.turn;
 if(phase==='ew_disruption')return <ElintDisruption key={detail.elintDisruption?.scoutId+':'+detail.elintDisruption?.targetId} detail={detail} userId={userId} send={send} busy={busy}/>;
 if(phase==='critical_resolution'&&detail.criticalResolution)return <CriticalActions detail={detail} userId={userId} send={send} busy={busy}/>;
 if(phase==='fire_resolution'&&detail.resolution)return <GuidedCombat detail={detail} userId={userId} send={send} busy={busy} onAttackRevealed={onAttackRevealed}/>;
 if(!detail.needsAction)return <section className="panel"><h2>{detail.locked?'Orders Locked':'Waiting For Opponent'}</h2><p>{detail.locked?'Your choices are saved. The next step opens when both players are ready.':'The other player has the next required action.'}</p></section>;
 const props={ship,detail,send,busy,turn,t};
 if(phase==='jump_formation')return <JumpFormation {...props} jumpPicker={jumpControl?.shipId===ship.id?jumpControl.picker:null}/>;
 if(phase==='vortex_closure')return <VortexActions {...props}/>;
 if(phase==='hangar')return <HangarActions {...props}/>;
 if(phase==='movement'&&[...(detail.shuttles||[]),...(detail.fighterFlights||[])].some(x=>x.id===detail.movingUnitId))return <ShuttleMovement {...props}/>;
 return <section className="panel battle-actions" id="battle-actions"><h2>{phase==='movement'?orderUnitLabel(ship,hullProfile):detail.phase.label}</h2><p className="acting-unit-label">Acting Ship · <strong>{orderUnitLabel(ship,hullProfile)}</strong></p>
  {phase==='power'&&<>{t.chameleon?<SignaturePower {...props}/>:<Power {...props}/>}<SurrenderOffer ship={ship} detail={detail} send={send} busy={busy}/></>}{phase==='initiative'&&<><p>Roll this ship’s initiative. The server applies speed and command modifiers and resolves opposing ties.</p><button disabled={busy} onClick={onInitiative}>Roll Initiative</button></>}
  {phase==='ew_commit'&&(t.chameleon?<ApparentEW {...props}/>:<EWActions {...props}/>)}{phase==='movement'&&<Movement {...props}/>}
  {phase==='fire_commit'&&<Weapons {...props}/>}{phase==='fire_resolution'&&(detail.privateDefence||detail.damageChoice?<PrivateDefence {...props}/>:<Defence {...props}/>)}
 </section>;
}
