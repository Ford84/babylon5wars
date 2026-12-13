import {validParticipantCount} from './opponent-behaviour.mjs';
// Start button admission feedback. Server validation remains authoritative.
export function battleStartBlockers({busy=false,dirty=false,error='',planetError='',ships=[],members=[],privateMode=false,readiness=[],cssProgramming=[]}={}){
 const reasons=[];
 if(busy)reasons.push('A battle request is being processed.');
 if(!validParticipantCount(members)||privateMode&&members.length!==2)reasons.push('Waiting for a second player to join the battle.');
 if(!ships.length)reasons.push('Select ships and save your fleet before starting.');
 if(dirty)reasons.push('Save your fleet and deployment changes before starting.');
 if(error)reasons.push(error);
 if(planetError)reasons.push(planetError);
 if(privateMode){
  for(const m of members)if(!readiness.some(r=>r.id===m.user_id&&r.submitted))reasons.push((m.display_name||'Player')+' must save their fleet.');
  if(cssProgramming.some(o=>!o.programmed))reasons.push('Complete the required Chameleon Sensor programming.');
 }
 return [...new Set(reasons)];
}
