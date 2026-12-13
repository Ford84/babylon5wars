import React from 'react';
import {PLAY_PHASES} from '../shared/automated-battle.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
export default function BattleTimeline({detail,ships}){return <>   <section className="panel turn-timeline"><div className="sectionhead"><h2>{detail.game.title} · {detail.game.status==='finished'?'Battle Finished':'Turn '+detail.game.turn+' · '+detail.phase.label}</h2><span className="pill">{detail.game.status==='finished'?(detail.npcOutcome?(detail.npcOutcome.winners.length?detail.npcOutcome.winners.map(id=>detail.members.find(m=>m.user_id===id)?.display_name??id).join(' & ')+' Wins':'No Scenario Winner'):detail.winner?detail.members.find(m=>m.user_id===detail.winner)?.display_name+' Wins':'Draw'):detail.needsAction?'Your Action':'Waiting'}</span></div>
    <p>{detail.members.map(m=>`${m.display_name}: ${ships.filter(x=>x.owner_id===m.user_id).reduce((n,x)=>n+(x.public_state.combatPoints||LIB.combatPoints),0)+(detail.scenario?.shadowAutonomousFighters?.points?.[m.user_id]??0)} Points`).join(' · ')}</p><nav className="phase-nav" aria-label="Turn Sequence">{PLAY_PHASES.map(p=><span className={p.id===detail.game.phase_id?'current-phase':''} key={p.id}>{p.label}</span>)}</nav>
    {detail.game.status==='finished'&&<p>All final damage and critical results are saved below.</p>}
   </section>
   {ships.filter(x=>x.public_state.jumpCheck?.turn===detail.game.turn).map(x=><section className="panel" key={x.id}><h2>Jump Engine Check · {x.label}</h2><p>d100 {x.public_state.jumpCheck.roll} · {x.public_state.jumpCheck.risk}% Explosion Risk · <strong>{x.public_state.jumpCheck.exploded?'Ship Destroyed':'Jump Engine Safe'}</strong></p></section>)}
</>;}
