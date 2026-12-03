// Pulse mode §5.6.6: attack the best defended selected small craft,
// then the defender distributes each pulse. Server must supply validated
// previews and actual hit count. No hit or target claims from the client.
import {pulseStackTarget,validatePulseAssignments} from './pulse-fire.mjs';
export function prepareSmallCraftPulseStack(candidates){
 const selected=pulseStackTarget(candidates);
 const owners=new Set(candidates.map(c=>c.owner_id));
 if(owners.size!==1||owners.has(undefined))throw new RangeError('Pulse targets must have one defending owner');
 return {...selected,defenderId:candidates[0].owner_id};
}
export function resolveSmallCraftPulseAssignments(stack,count,assignments,playerId){
 if(playerId!==stack.defenderId)throw new RangeError('Only the defender allocates pulses');
 return validatePulseAssignments({count,eligibleIds:stack.eligibleIds,assignments});
}
