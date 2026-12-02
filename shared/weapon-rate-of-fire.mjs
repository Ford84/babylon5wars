// Rate of fire is independent of damage resolution mode. A turn interval
// selects a printed firing option; old clients may still send chargeTurns.
export const variableRate=weapon=>new Set((weapon.firingOptions??[]).map(x=>x.turns)).size>1;
export function firingInterval(weapon,order={}){
 const options=weapon.firingOptions??[];
 if(!options.length)throw new RangeError('No firing options');
 const {rateOfFireTurns,chargeTurns}=order;
 if(rateOfFireTurns!=null&&chargeTurns!=null&&rateOfFireTurns!==chargeTurns)throw new RangeError('Conflicting firing intervals');
 const explicit=rateOfFireTurns??chargeTurns;
 if(explicit!=null&&!variableRate(weapon))throw new RangeError('Weapon has no variable firing interval');
 const turns=explicit??weapon.armingTurns??options[0].turns;
 if(!Number.isInteger(turns)||!options.some(x=>x.turns===turns))throw new RangeError('Invalid firing interval');
 return turns;
}
export function rateReadiness({weapon,history,turn,order={}}){
 const requested=firingInterval(weapon,order);
 const pulse=weapon.modes?.includes('Pulse');
 // A normal Pulsar declaration on the following turn automatically takes
 // the printed one-turn option, not a second normal-strength shot.
 const consecutive=pulse&&weapon.firingOptions.some(x=>x.turns===1&&x.pulse)&&history?.lastFiredTurn===turn-1&&history.lastFiredTurn>0;
 const turns=consecutive?1:requested;
 const option=weapon.firingOptions.find(x=>x.turns===turns);
 if(!history||!Number.isInteger(history.lastFiredTurn)||!Number.isInteger(history.lastActivatedTurn))return {ready:false,turns,option,reason:'Missing per-gun arming history'};
 if(turn<=history.lastFiredTurn||turn<history.lastActivatedTurn)return {ready:false,turns,option,reason:'Gun not ready'};
 const ready=turn-history.lastFiredTurn>=turns&&turn-history.lastActivatedTurn+1>=turns;
 return {ready,turns,option,reason:ready?null:'Weapon rearming: insufficiently charged for selected rate of fire'};
}
export function selectedFiringOption(weapon,order={}){
 return weapon.firingOptions.find(x=>x.turns===firingInterval(weapon,order));
}
