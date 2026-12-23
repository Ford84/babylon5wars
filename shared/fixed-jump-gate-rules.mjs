// Rules Compendium: Fixed Jump Gates; Kitchen Sink 10.3.9.
export function fixedGateLimits({reactorBoxesLost=0,reactorDamage=0,reactorDestroyed=false,engineDestroyed=false,destroyed=false}={}){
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
