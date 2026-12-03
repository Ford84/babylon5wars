import {ewPositionSnapshot,disruptionQueue} from './elint.mjs';
const trial=x=>x.private_state.trial;
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
export function finishEWPhase(s,die,{attackShips,next,beginJump}){
 record(s,'ew_allocations_revealed',{allocations:s.ships.map(x=>({shipId:x.id,ownerId:x.owner_id,shipLabel:x.label,...trial(x).ewAllocation}))});
 const units=attackShips(s);s.ewSnapshot=ewPositionSnapshot(units);
 const {queue,journal}=disruptionQueue(units,die);s.elintDisruptions=queue;
 for(const result of journal)record(s,'elint_disruption_tiebreak',result);
 if(queue.length)next(s,'ew_disruption');else beginJump(s,die);
}

