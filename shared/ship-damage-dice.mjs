import {damageFloor} from './campaign-readiness.mjs';
import {isFullSlicer,fullSlicerDamageFormula} from './shadow-stage6-weapons.mjs';
import {isLightSlicer,slicerFormula} from './shadow-slicer.mjs';
import {modernShotCard} from './vorlon-modern-weapons.mjs';
import {weaponForMode} from './weapon-mode-profile.mjs';
import {rollDice} from './dice.mjs';
import {resolvePulse} from './pulse-fire.mjs';
import {prepareAdvancedWeapon} from './advanced-weapon-profiles.mjs';
import {selectedFiringOption,variableRate} from './weapon-rate-of-fire.mjs';
// Single server-owned damage journal contract for guided and automatic fire.
export function shipDamageDice(weapon,attack,die,{surprise=false}={}){
 weapon=attack.vorlon?modernShotCard(attack,null):weaponForMode(weapon,attack.mode);
 const option=selectedFiringOption(weapon,variableRate(weapon)?{rateOfFireTurns:attack.rateOfFireTurns??attack.chargeTurns}:{}),pulse=attack.mode==='Pulse';
 const checked=sides=>{const n=die(sides);if(!Number.isInteger(n)||n<1||n>sides)throw new RangeError('Invalid server damage die');return n;};
 if(pulse){
  if(!option?.pulse||option.pulse.baseDice.count!==1)throw new RangeError('Missing reviewed pulse count profile');
  const volleyRoll=checked(option.pulse.baseDice.sides);
  if(option.pulse.damageDice){
   const profile=prepareAdvancedWeapon(weapon).pulse,rapid=option.pulse.volleyCountBonus===false;
   const count=resolvePulse({profile,option:rapid?'rapid':'normal',targetNumber:attack.collateralFor?1:attack.targetNumber,attackRoll:attack.collateralFor?1:attack.roll,volleyRoll}).count;
   const guns=weapon.linkedGuns??1;
   if(!Number.isSafeInteger(guns)||guns<1)throw new RangeError('Invalid linked gun count');
   const d=option.pulse.damageDice,pulseDamageDice=Array.from({length:count*guns},()=>Array.from({length:d.count},()=>checked(d.sides)));
   return {volleyRoll,pulseDamageDice,damageDice:[volleyRoll,...pulseDamageDice.flat()]};
  }
  return {volleyRoll,damageDice:[volleyRoll]};
 }
 if(attack.mode==='Flash'&&option?.accuracyDamage)return {damageDice:[]};
 const d=isFullSlicer(weapon)?fullSlicerDamageFormula(weapon,attack.rateOfFireTurns??attack.chargeTurns,attack.slicerDice,attack.slicerConstant):isLightSlicer(weapon)?slicerFormula(attack.rateOfFireTurns??attack.chargeTurns,attack.slicerDice):option?.damageDice;
 if(option?.fixedDamage!==undefined){
  if(attack.mode!=='Standard'||!Number.isSafeInteger(option.fixedDamage)||option.fixedDamage<1||d?.count!==0||d.bonus!==option.fixedDamage||d.perHex!==0)throw new RangeError('Invalid fixed damage profile');
  return {damageDice:[]};
 }
 if(!d||!Number.isInteger(d.count)||d.count<1||!Number.isInteger(d.sides)||d.sides<2)throw new RangeError('Missing conventional damage dice profile');
 return {damageDice:rollDice(die,d.sides,d.count).map(n=>damageFloor(d.sides,n,surprise))};
}
export const requiresGuidedShipDamage=shot=>!!shot.calledShot||shot.mountId==='plasma_stream'||['Raking','Piercing','Pulse','Sustained','Special','Flash'].includes(shot.mode);
