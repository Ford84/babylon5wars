import React from 'react';
import {npcRelationship} from '../shared/battle-ai-scenario.mjs';
export default function NpcScenarioProgress({detail,userId}){
 const scenario=detail.scenario?.npcScenario;if(!scenario)return null;
 const member=id=>detail.members.find(m=>m.user_id===id)?.display_name??id;
 const unit=id=>detail.ships.find(s=>s.id===id)?.label??id;
 const status=id=>detail.npcObjectiveStatus?.find(o=>o.id===id)?.status??'pending';
 const title=s=>s[0].toUpperCase()+s.slice(1);
 return <section className="panel" aria-label="NPC Scenario Progress"><h3>Diplomacy And Mission Objectives</h3>
 <div>{detail.members.filter(m=>m.user_id!==userId).map(m=><p key={m.user_id}>{member(m.user_id)} · {title(npcRelationship(scenario,userId,m.user_id))}</p>)}</div>
 <p>{scenario.victoryMode==='objectives'?'Resolve all missions or end after Turn '+scenario.turnLimit:'Battle ends when no hostile combatants remain.'}</p>
 {scenario.objectives.map(o=><div key={o.id}><strong>{member(o.ownerId)} · {title(o.type)} · {title(status(o.id))}</strong><p>{unit(o.shipId)}{o.escortId?' · Escort: '+unit(o.escortId):''}{o.untilTurn?' · Through Turn '+o.untilTurn:''}{o.destination?' · Destination ('+o.destination.q+', '+o.destination.r+')':''}</p></div>)}
 {detail.npcOutcome&&<p role="status"><strong>{detail.npcOutcome.winners.length?'Scenario Winners: '+detail.npcOutcome.winners.map(member).join(', '):'No Scenario Winner'}</strong> · {detail.npcOutcome.reason.replaceAll('-',' ')}</p>}
 </section>;
}
