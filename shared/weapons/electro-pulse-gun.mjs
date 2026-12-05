// B5W Second Edition Rules Compendium, printed p86: Electro-Pulse Gun.
// This module is intentionally NOT registered for generic ship damage.
// A separate deferred individual-craft resolution is required.
export const ELECTRO_PULSE_GUN=Object.freeze({
 id:'electro-pulse-gun',name:'Electro-Pulse Gun',class:'Electromagnetic',
 mode:'Special',powerRequired:3,rangePenaltyPerHex:-3,rangeHexesPerStep:1,
 fireControl:Object.freeze([null,null,3]),intercept:null,armingTurns:2,
 effect:'forced-dropout',source:'Sharlin and Tinashi Version 3: 2E/SF Weapon Data'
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
