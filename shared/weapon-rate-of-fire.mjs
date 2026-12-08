import {weaponForMode} from './weapon-mode-profile.mjs';
// Rate of fire is independent of damage resolution mode. A turn interval
// selects a printed firing option; old clients may still send chargeTurns.
export const variableRate=weapon=>!weapon.modeProfiles&&new Set((weapon.firingOptions??[]).map(x=>x.turns)).size>1;
export function firingInterval(weapon,order={}){
 weapon=weaponForMode(weapon,order.mode);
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
 weapon=weaponForMode(weapon,order.mode);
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
 weapon=weaponForMode(weapon,order.mode);
 return weapon.firingOptions.find(x=>x.turns===firingInterval(weapon,order));
}

 // Charge display only: forecast assumes uninterrupted power and no further
 // fire. The actual current option still comes from rateReadiness.
 export function weaponChargeOverview(weapon,history,turn,{powered=true}={}){
  if(weapon.modeProfiles){const normal=weapon.modes.filter(m=>m!=='Sustained').map(mode=>({mode,...weaponChargeOverview(weaponForMode(weapon,mode),history,turn,{powered})}));return {known:normal.every(x=>x.known),powered,rows:normal.flatMap(x=>x.rows.map(r=>({...r,mode:x.mode})))};}
  const known=Number.isInteger(history?.lastFiredTurn)&&Number.isInteger(history?.lastActivatedTurn);
  const charged=known?Math.max(0,Math.min(turn-history.lastFiredTurn,turn-history.lastActivatedTurn+1)):null;
  const rows=(weapon.firingOptions??[]).map(o=>{
   const d=o.damageDice,p=o.pulse;
   const damage=o.fixedDamage!==undefined?String(o.fixedDamage):p?'1D'+p.baseDice.sides+' Pulses'+(p.volleyCountBonus?' + Accuracy Bonus':''):d?d.count+'D'+d.sides+(d.bonus>0?' + '+d.bonus:d.bonus<0?' − '+Math.abs(d.bonus):'')+(d.perHex?' '+(d.perHex<0?'− ':'+ ')+Math.abs(d.perHex)+(d.rangeHexesPerStep>1?' Per '+d.rangeHexesPerStep+' Hexes':' Per Hex'):''):o.accuracyDamage?weapon.damage:weapon.specialRules?.offensiveFire===false?'Defensive Only':weapon.damage??'See Weapon Card';
   const readiness=known?rateReadiness({weapon,history,turn,order:variableRate(weapon)?{rateOfFireTurns:o.turns}:{}}):null;
   const ready=!!(powered&&readiness?.ready&&readiness.turns===o.turns);
   const earliest=known&&powered?Math.max(turn,history.lastFiredTurn+o.turns,history.lastActivatedTurn+o.turns-1):null;
   return {turns:o.turns,damage,charged:charged===null?null:Math.min(charged,o.turns),ready,earliest,substituted:!!(readiness?.ready&&readiness.turns!==o.turns)};
  });
  return {known,powered,rows};
 }
