import {weaponForMode} from './weapon-mode-profile.mjs';
import {pulseProfile,pulseReadiness,resolvePulse} from './pulse-fire.mjs';
import {sustainedConfig} from './sustained-fire.mjs';
// Adapt staged source cards without promoting them into the executable catalogue.
export function prepareAdvancedWeapon(card){
 if(!card?.id||!Array.isArray(card.modes)||!Array.isArray(card.firingOptions))throw new RangeError('Invalid source card');
 const result={id:card.id,source:structuredClone(card),executable:false};
 if(card.modes.includes('Pulse')){
  const pulseCard=weaponForMode(card,'Pulse');
  const normal=pulseCard.firingOptions.find(x=>x.turns===pulseCard.armingTurns)?.pulse;
  const rapid=pulseCard.firingOptions.find(x=>x.turns===1&&x.pulse?.volleyCountBonus===false)?.pulse;
  if(normal?.damageDice){
   const d=normal.damageDice;
   if(!Number.isSafeInteger(d.count)||d.count<1||!Number.isSafeInteger(d.sides)||d.sides<2||!Number.isSafeInteger(d.bonus)||d.bonus<0)throw new RangeError('Invalid pulse damage dice');
  }
  if(!normal||normal.baseDice.count!==1||normal.volleyCountBonus!==true||normal.maximumPulses!==card.maximumPulses)throw new RangeError('Unsupported normal pulse profile');
  if(rapid&&(rapid.baseDice.count!==1||rapid.damagePerPulse!==normal.damagePerPulse||JSON.stringify(rapid.damageDice??null)!==JSON.stringify(normal.damageDice??null)))throw new RangeError('Unsupported rapid profile');
  result.pulse=pulseProfile({damage:normal.damagePerPulse,dieSides:normal.baseDice.sides,maximum:normal.maximumPulses,grouping:card.groupingRange,armingTurns:pulseCard.armingTurns,...(rapid?{rapid:{dieSides:rapid.baseDice.sides,maximum:rapid.maximumPulses??rapid.baseDice.sides,armingTurns:1}}:{})});
 }
 if(card.modes.includes('Sustained'))result.sustained=sustainedConfig({power:card.powerRequired,armingTurns:card.armingTurns,maxTurns:card.sustainedTurns,damageMode:card.modes.includes('Raking')?'raking':'standard'});
 if(!result.pulse&&!result.sustained)throw new RangeError('No advanced mode');
 return result;
}
export function advancedPulseAttack(profile,history,attack){
 if(!profile.pulse)throw new RangeError('Not a pulse weapon');
 const readiness=pulseReadiness({...history,profile:profile.pulse});
 if(!readiness.ready)throw new RangeError(readiness.reason);
 return {...resolvePulse({...attack,profile:profile.pulse,option:readiness.option}),option:readiness.option};
}
