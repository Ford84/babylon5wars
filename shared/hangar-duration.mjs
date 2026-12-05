// Compendium Hangar Operations; Kitchen Sink 7.4.6, 10.1.4–5, 11.4.23.
// Whole-turn operations cannot straddle a launch or landing in this engine.
import {crewHangarDuration} from './crew-rules.mjs';
import {breachingPodProfileById} from './breaching-pod-catalog.mjs';
export function hangarOperationTurns(base,quality='standard',slow=0,external=false){
 if(!Number.isInteger(slow)||slow<0)throw RangeError('Invalid docking-link critical count');
 return crewHangarDuration(base*2**slow*(external?2:1),quality);
}
export function damagedHangarRate(base,collapse=0){
 if(![base,collapse].every(n=>Number.isInteger(n)&&n>=0))throw RangeError('Invalid hangar rate');
 return collapse>=3?0:Math.floor(base/[1,2,6][collapse]);
}
export const HANGAR_OPERATION_BASE_TURNS=Object.freeze({marineReload:1,pilotReplacement:2,munitionReload:1,flightRecombination:1});
export function fullHangarTurns(craft,turn){
 return Math.max(0,turn-(craft.recoveredTurn??0)-(craft.hangarInterruptedTurns??0));
}
export function interruptHangarOperations(s,ship,bayId=null){
 for(const c of s.shuttles??[])if(c.carrierId===ship.id&&c.status==='aboard'&&(!bayId||c.hangarBayId===bayId)&&!c.marineLoaded&&!!breachingPodProfileById(c.craftType)&&(c.recoveredTurn??0)<s.turn&&c.hangarInterruptedTurn!==s.turn){
  c.hangarInterruptedTurns=(c.hangarInterruptedTurns??0)+1;c.hangarInterruptedTurn=s.turn;
 }
}
