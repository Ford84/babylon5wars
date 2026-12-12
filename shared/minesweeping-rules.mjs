// Kitchen Sink §§9.6.3, 9.9.5–7, pp164–165,174–175.
// Pure staged calculations, not yet wired to the authoritative battle loop.
const int=n=>Number.isSafeInteger(n)&&n>=0;
const check=(v,m)=>{if(!v)throw new RangeError(m);};
export function shipMineDetectionPulse({allocatedEW=0,availableEW,bonus=0}){
 check(int(allocatedEW)&&int(availableEW)&&allocatedEW<=availableEW&&int(bonus),'Invalid mine detection EW allocation');
 return {pulse:allocatedEW+bonus,spentEW:allocatedEW,remainingEW:availableEW-allocatedEW};
}
export function craftMineDetectionPulse({offensiveBonus,allocatedOffence,enhanced=false}){
 check(int(offensiveBonus)&&int(allocatedOffence)&&allocatedOffence<=offensiveBonus&&typeof enhanced==='boolean','Invalid craft mine detection allocation');
 check(!enhanced||offensiveBonus===4,'Reviewed specialist shuttle bonus must be four');
 return {pulse:enhanced?allocatedOffence:Math.floor(allocatedOffence/2),remainingOffence:offensiveBonus-allocatedOffence};
}
export function effectiveMineSignature({signature,activeDEWSignature=null,active=false,obscuringTerrain=false}){
 check(int(signature)&&(activeDEWSignature===null||int(activeDEWSignature))&&typeof active==='boolean'&&typeof obscuringTerrain==='boolean','Invalid mine signature');
 const raw=active&&activeDEWSignature!==null?activeDEWSignature:signature;
 return obscuringTerrain?Math.ceil(raw*1.5):raw;
}
export function mineDetectionContact({pulse,range,signature}){
 check(int(pulse)&&int(range)&&int(signature),'Invalid detection contact');
 const threshold=range+signature,detected=pulse>=threshold;
 return {detected,threshold,generalLockBonus:detected?pulse-threshold:0};
}
export function mineAttackLock({visible,firstRevealedThisTurn=false,generalLockBonus=0,specificEW=0,ship=true}){
 check(typeof visible==='boolean'&&typeof firstRevealedThisTurn==='boolean'&&int(generalLockBonus)&&int(specificEW)&&typeof ship==='boolean','Invalid mine lock');
 check(visible,'Mine not detected by this side');
 check(!specificEW||ship&&!firstRevealedThisTurn,'Specific mine lock requires a ship and a previously revealed mine');
 return {rangePenaltyMultiplier:specificEW?1:2,hitBonus:generalLockBonus+specificEW,identifyType:specificEW>0};
}
export function mineBaseDefence(signature){check(int(signature),'Invalid mine signature');return 12-signature;}
