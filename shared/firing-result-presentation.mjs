import {attackCalculation,ballisticAttackCalculation,fighterAttackCalculation} from './roll-presentation.mjs';

// Adapt recorded results for the shared display without changing adjudication.
export function firingAttackPresentation(kind,record){
 if(kind==='ballistic'){
  return {roll:record.roll,target:record.targetNumber,outcome:record.automaticallyIntercepted?'Automatically Intercepted':record.hits+' Hits',
   automatic:record.roll==null?'Automatic Result':null,steps:ballisticAttackCalculation(record.breakdown),intercept:record.intercept};
 }
 if(kind==='fighter'){
  const r=record.result??record;
  return {roll:r.roll,target:r.chanceToHit,outcome:r.individual?(r.hits?'Hit':'Miss'):r.hits+' Of '+r.activeCount+' Fighters Hit',
   steps:record.presentation?.lines??fighterAttackCalculation(r.breakdown,record.intercept),intercept:record.intercept};
 }
 return {roll:record.roll,target:record.targetNumber,outcome:record.misfired?'Automatic Miss':record.hit?'Hit':'Miss',
  automatic:record.misfired?'Weapon Misfire · D10 '+record.misfireRoll:record.automaticHit?'Automatic Sustained Hit':null,
  steps:attackCalculation(record),intercept:record.intercept};
}

export function ballisticVolleyPresentation(formula,volley){
 if(!formula||!volley?.values?.length)return null;
 const bonus=formula.bonus??0;
 const sign=bonus<0?' − '+Math.abs(bonus):bonus>0?' + '+bonus:'';
 return {formula:formula.count+'d'+formula.sides+sign,
  arithmetic:(volley.effectiveDice??volley.values).join(' + ')+sign+' = '+volley.damage,
  penalty:volley.effectiveDice&&volley.effectiveDice.some((n,i)=>n!==volley.values[i])?'Rolled: '+volley.values.join(', ')+' · Adjusted Dice: '+volley.effectiveDice.join(', '):null};
}
