import {advancedJumpDetonationRisk} from './advanced-jump-recharge.mjs';
// Rules Compendium: Fixed Jump Gates; Kitchen Sink 10.3.9.
export function fixedGateLimits(condition={}){
 const tracks=condition.damage?.tracks;
 const reactor=tracks?.reactor?.marked??0;
 const {reactorBoxesLost=reactor,reactorDamage=reactor,reactorDestroyed=reactor>=50,engineDestroyed=(tracks?.['jump-engine']?.marked??0)>=10,destroyed=!!condition.damage?.shipDestroyed||(tracks?.primary?.marked??0)>=160}=condition;
 if(![reactorBoxesLost,reactorDamage].every(n=>Number.isSafeInteger(n)&&n>=0))throw RangeError('Invalid gate damage');
 return {delay:20+Math.floor(reactorBoxesLost/3),duration:Math.max(0,4-Math.floor(reactorDamage/15)),destroyed:destroyed||reactorDestroyed,engineDestroyed};
}
export function fixedGateOperational(point){
 const limits=fixedGateLimits(point.condition);
 return !limits.destroyed&&!limits.engineDestroyed&&limits.duration>0&&!point.disrupted;
}
export function fixedGateActivationAllowed(point,turn,distance){
 return fixedGateOperational(point)&&point.status==='closed'&&turn>=(point.readyTurn??1)&&Number.isInteger(distance)&&distance>=0&&distance<=10;
}
export function fixedGateClose(point,turn,reason){
 point.status='closed';point.closedTurn=turn;point.closeReason=reason;point.readyTurn=turn+fixedGateLimits(point.condition).delay;
 return point;
}

/** Resolve eligible requests in the formation segment. Rolls are supplied by the authoritative dice engine. */
export function resolveFixedGateRequests(point,turn,requests,roll,detonationRoll){
 const eligible=requests.filter(r=>fixedGateActivationAllowed(point,turn,r.distance)&&Number.isInteger(r.duration)&&r.duration>=1&&r.duration<=fixedGateLimits(point.condition).duration);
 if(!eligible.length)return null;
 const nearest=Math.min(...eligible.map(r=>r.distance));
 const contenders=eligible.filter(r=>r.distance===nearest);
 const owners=[...new Set(contenders.map(r=>r.ownerId))];
 let winner=owners[0];
 if(owners.length>1){
  let tied=owners;
  for(let attempt=0;tied.length>1;attempt++){
   if(attempt>=100)throw Error('Fixed gate tie remains unresolved');
   const scores=tied.map(id=>({id,score:roll(id)}));
   const high=Math.max(...scores.map(r=>r.score));
   tied=scores.filter(r=>r.score===high).map(r=>r.id);
  }
  winner=tied[0];
 }
 const request=contenders.find(r=>r.ownerId===winner);
 const risk=advancedJumpDetonationRisk(point.condition?.damage?.tracks?.['jump-engine']?.marked??0,10,0);
 if(risk){
  if(typeof detonationRoll!=='function')throw new RangeError('Damaged fixed gate requires an authoritative detonation roll');
  const die=detonationRoll(100);
  if(!Number.isInteger(die)||die<1||die>100)throw new RangeError('Invalid jump engine check');
  point.lastJumpCheck={turn,roll:die,risk,exploded:die<=risk};
  if(die<=risk){point.condition.damage.shipDestroyed=true;point.destroyed=true;fixedGateClose(point,turn,'jump-engine-explosion');return null;}
 }
 Object.assign(point,{status:'open',openedTurn:turn,activeTurn:turn,closeAfterTurn:turn+request.duration-1,requestedBy:winner});
 return request;
}
export function settleFixedGateTurn(point,turn){
 if(point.status!=='open')return false;
 const duration=fixedGateLimits(point.condition).duration;
 if(!fixedGateOperational(point)||turn>=Math.min(point.closeAfterTurn??Infinity,point.openedTurn+duration-1)){
  fixedGateClose(point,turn,!fixedGateOperational(point)?'damage-or-disruption':'programmed-duration');
  return true;
 }
 return false;
}
