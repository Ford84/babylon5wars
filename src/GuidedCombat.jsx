import {AttackRollResult,DamageRollResult} from './RollResults.jsx';
import {damageCalculation,traceCalculation,damagePreviewLines} from '../shared/roll-presentation.mjs';
import RuleTable from './RuleTable.jsx';
import {locationTable} from '../shared/rule-tables.mjs';
import React,{useState} from 'react';
import AnimatedDice from './AnimatedDice.jsx';
import {labelSystem} from '../shared/ship-condition.mjs';
export default function GuidedCombat({detail,userId,send,busy,onAttackRevealed}){
 const r=detail.resolution,a=r.attack,attacker=detail.ships.find(s=>s.id===a.shipId),target=[...detail.ships,...(detail.shuttles||[]),...(detail.fighterFlights||[])].find(s=>s.id===a.targetId),actor=detail.members?.find(m=>m.user_id===r.actorId),mine=r.actorId===userId;
 const [revealed,setRevealed]=useState(null),attackKey=detail.game.turn+':'+a.id,rollKey=attackKey+':'+(r.raking?r.rakeIndex:0)+':'+r.stage+':'+r.locationResults.length,isResult=r.stage.endsWith('_result')&&r.stage!=='rake_result'&&!(r.stage==='attack_result'&&a.automaticHit),animating=isResult&&revealed!==rollKey;
 const damageResult=r.stage==='damage_result',locationResult=['location_result','primary_result'].includes(r.stage),values=damageResult?(r.damage.dice??r.dice?.damageDice??[]):locationResult?[r.locationResults.at(-1).roll]:[a.roll],diceLabel=damageResult?(r.damage.pulse?'Pulse Count · ':'Damage Dice · ')+damageCalculation(r.damage).formula:locationResult?'Hit Location d20':'Attack d20';
 const labels={pulse_choice:'Defender Allocates Pulse',fighter_slot_choice:'Defender Chooses Fighter',attack_roll:'Roll To Hit',attack_result:'Attack Result',location_roll:'Roll Hit Location',location_result:'Hit Location Result',primary_roll:'Roll Primary Hit Location',primary_result:'Primary Hit Result',hull_choice:'Defender Chooses Hull',system_choice:'Defender Chooses System',damage_roll:a.mode==='Pulse'?'Roll Pulse Count':'Roll Damage',damage_result:'Damage Result',rake_result:'Damage Assigned',piercing_choice:'Defender Allocates Piercing Remainder'};
 const action=type=>send({type,stage:r.stage,attackId:a.id});
 const isRoll=r.stage.endsWith('_roll'),isChoice=r.stage.endsWith('_choice');
 return <section className="panel combat-review" aria-live="polite"><h2>{animating?(damageResult?'Rolling Damage…':locationResult?'Rolling Hit Location…':'Rolling To Hit…'):labels[r.stage]}</h2><p>Attack {r.index} Of {r.total} · {attacker?.label} → {a.targetIds?.map(id=>[...detail.ships,...(detail.shuttles||[]),...(detail.fighterFlights||[])].find(x=>x.id===id)?.label??id).join(', ')??target?.label}</p>{a.collateralFor&&<p>Attached-Pod Collateral Damage · Automatic Hit On Friendly Host</p>}{a.pulseStack&&<p>Best-Defended Target: {a.pulseStack.limitingTargetId===target?.id?target?.label:[...detail.ships,...(detail.shuttles||[]),...(detail.fighterFlights||[])].find(x=>x.id===a.pulseStack.limitingTargetId)?.label??a.pulseStack.limitingTargetId} · One Attack Roll</p>}<p>{labelSystem(a.mountId,attacker?.public_state?.libraryId)} · Gun {a.gun} · {a.mode||'Standard'} Damage</p>{target?.kind==='shuttle'&&<p>{target.craftType?'Combat Flyer':'Shuttle'} · Damage Goes Directly To Its {target.stats?.boxes??10}-Box Track · Armour {target.stats?.armour||0} · No Hit-Location Roll</p>}
  {isResult&&<AnimatedDice key={rollKey} values={values} sides={damageResult?(r.damage.dieSides??r.damage.formula?.sides??10):20} label={diceLabel} onSettled={()=>{setRevealed(rollKey);if(r.stage==='attack_result')onAttackRevealed?.(attackKey);}}/>}
  {(!animating||r.stage!=='attack_result')&&(a.roll!=null||a.automaticHit)&&<AttackRollResult attack={a}/>}
  {!animating&&r.skipDamage&&<p>Target Already Destroyed · No Further Damage Will Be Allocated</p>}
  {r.locationResults.filter((_,i)=>!animating||!locationResult||i<r.locationResults.length-1).map((location,i)=><p key={i} className="server-dice">{labelSystem(location.chart)} Hits · d20 {location.roll} · <strong>{labelSystem(location.token)}</strong></p>)}
  {r.stage==='location_roll'&&<p>The firing player rolls on the {labelSystem(r.chart)} Hits table.</p>}
  {r.stage==='primary_roll'&&<p>The hit penetrated to primary systems. The firing player rolls again on the Primary Hits table.</p>}
  {r.stage==='piercing_choice'&&<p>Choose a section to receive one leftover damage point. Each section can receive at most one.</p>}
  {r.piercing&&r.part?.chart&&r.token==='primary'&&r.stage==='location_result'&&<p>Piercing rerolls Primary results on an outer section’s chart.</p>}
  {r.stage==='system_choice'&&<p>The defender selects which eligible {labelSystem(r.token)} receives this hit.</p>}
  {r.raking&&r.damage&&r.rakeCount>0&&!animating&&<p>{r.damage.pulse?'Pulse':a.mode==='Sustained'?'Sustained':r.piercing?'Piercing':r.damage.plasmaStream?'Plasma Stream':'Raking'} · Sub-Volley {r.rakeIndex} Of {r.rakeCount}{r.part?.chart?' · '+labelSystem(r.part.chart):''}{r.damage.pulse?' · Separate Armour Per Pulse':r.damage.plasmaStream?' · Each Full 5-Point Volley Reduces Armour By 1':r.piercing?' · Excess Damage Is Lost':' · 10-Point Groups; Armour Applied Only Once Per System Per Shot'}</p>}
  {r.selected&&<p>Selected Target: <strong>{typeof r.selected==='number'?'Fighter '+r.selected:labelSystem(r.selected,target?.public_state?.libraryId)}</strong></p>}
  {r.stage==='damage_roll'&&r.damagePreview&&<div className="roll-calculation">{damagePreviewLines(r.damagePreview).map(line=><p key={line}>{line}</p>)}</div>}
  {r.damage&&!animating&&<><DamageRollResult result={r.damage}/>{r.trace.map((t,i)=><p key={i}>{t.discarded?'Pulse '+t.pulse+' · No Surviving Selected Target':(t.pulse?'Pulse '+t.pulse+' · ':'')+(t.targetId?([...detail.ships,...(detail.shuttles||[]),...(detail.fighterFlights||[])].find(x=>x.id===t.targetId)?.label??t.targetId)+' · ':'')+(t.slot?'Fighter '+t.slot:labelSystem(t.systemId,target?.public_state?.libraryId))}{traceCalculation(t).length?' · '+traceCalculation(t).join(' · '):''}</p>)}</>}
  {['location_roll','location_result','primary_roll','primary_result'].includes(r.stage)&&<RuleTable title={'Possible '+labelSystem(r.chart)+' Hit Locations'} rows={locationTable(r.chart,target?.public_state.libraryId)} locations selected={!animating&&locationResult?r.locationResults.at(-1)?.roll:null} note="The firing player rolls; the defender chooses among eligible systems when required. Primary means a second roll on the Primary Hits table."/>}
  {!mine&&<p>Waiting For {actor?.display_name||'The Other Player'}</p>}
  {isRoll&&<button disabled={busy||!mine} onClick={()=>action('combat-roll')}>{labels[r.stage]}</button>}
  {(isResult||r.stage==='rake_result'||r.stage==='attack_result'&&a.automaticHit)&&!animating&&<button disabled={busy||!mine} onClick={()=>action('combat-ok')}>OK</button>}
  {r.pulsePending&&<p>Pulse {r.pulsePending.index} Of {r.pulsePending.total} · {r.pulsePending.amount} Damage Before Armour. Choose A Surviving Selected Craft Or Fighter.</p>}
  {isChoice&&r.candidates.map(value=><button key={value} disabled={busy||!mine} onClick={()=>send({type:'combat-choice',stage:r.stage,attackId:a.id,value})}>{r.pulsePending?.choices.find(c=>c.key===value)?.label??(typeof value==='number'?'Fighter '+value:labelSystem(value,target?.public_state?.libraryId))}</button>)}
  <p>Declared return fire remains valid throughout this simultaneous ship-fire step.</p>
 </section>;
}
