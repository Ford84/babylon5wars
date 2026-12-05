// B5W Second Edition Rules Compendium, printed p86: Electro-Pulse Gun.
// Reviewed special weapon: no conventional damage dice or hit locations.
export const ELECTRO_PULSE_GUN=Object.freeze({
 id:'electro-pulse-gun',name:'Electro-Pulse Gun',class:'Electromagnetic',
 mode:'Special',modes:Object.freeze(['Special']),powerRequired:3,rangePenaltyPerHex:-3,rangeHexesPerStep:1,
 fireControl:Object.freeze([null,null,3]),intercept:null,armingTurns:2,
 effect:'forced-dropout',maximumRange:null,damage:'Forced Dropout',firingOptions:Object.freeze([Object.freeze({turns:2,shots:1})]),source:Object.freeze({publication:'Agents of Gaming Ships of the Fleet',revision:'Version 3: 2E/SF',reference:'Sharlin and Tinashi Weapon Data; Kitchen Sink §§8.6.1, 7.4.5'}),verification:Object.freeze({sourceReviewed:true,readyForCombat:false})
});
export function electroPulseTargetEligible({kind,superHeavy=false,status='active'}){
 return ['fighter','shuttle'].includes(kind)&&!superHeavy&&status==='active';
}
// Caller supplies the normal hit result, after other attacks on this flight.
// A damage-reduced critical requires a d6 only on a successful hit.
export function resolveElectroPulseEffect({target,hit,damageReducedCriticals=0,criticalRoll}){
 if(!target||!electroPulseTargetEligible(target))throw new RangeError('Ineligible EP gun target');
 if(typeof hit!=='boolean'||!Number.isSafeInteger(damageReducedCriticals)||damageReducedCriticals<0)throw new RangeError('Invalid EP gun resolution');
 if(!hit)return {effect:false,damage:0,dropoutAtEndOfTurn:false};
 if(damageReducedCriticals){
  if(!Number.isInteger(criticalRoll)||criticalRoll<1||criticalRoll>6)throw new RangeError('EP gun requires a d6 critical-effect roll');
  if(criticalRoll-2*damageReducedCriticals<1)return {effect:false,damage:0,dropoutAtEndOfTurn:false};
 }
 return {effect:true,damage:0,dropoutAtEndOfTurn:true};
}

export default ELECTRO_PULSE_GUN;
export const behaviours=[];
export const modeOverrides={};
export const isElectroPulse=weapon=>weapon?.id==='electro-pulse-gun';
