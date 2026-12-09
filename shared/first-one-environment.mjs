// Rules Compendium PDF p233; Kitchen Sink §12.5.14.
import {hasFirstOneCapability} from './first-one-technology.mjs';
const n=(v,label)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<0)throw new RangeError('Invalid '+label);return v;};
export const resistsEnvironment=profile=>hasFirstOneCapability(profile,'environmentalResistance');
export function atmosphereThickness(thickness,profile){n(thickness,'atmosphere thickness');return Math.max(0,thickness-(resistsEnvironment(profile)?1:0));}
export function gravitySourceStrength(strength,profile){n(strength,'gravity strength');return Math.max(0,strength-(resistsEnvironment(profile)?1:0));}
export function asteroidDamageSpeed(speed,profile){n(speed,'asteroid speed');return Math.max(0,speed-(resistsEnvironment(profile)?2:0));}
// Apply the 25% reduction before dropping fractions, as the example in the source requires.
export function dustDamage(damage,profile){n(damage,'dust damage');return Math.floor(damage*(resistsEnvironment(profile)?.75:1));}
export function nebulaPenalties({thrusters=0,jinking=0}={},profile){
 n(thrusters,'nebula thruster penalty');n(jinking,'nebula jinking penalty');
 return resistsEnvironment(profile)?{thrusters:0,jinking:0}:{thrusters,jinking};
}
export function meteorEffectRoll(roll,profile,{otherModifiers=0}={}){
 if(!Number.isSafeInteger(roll)||!Number.isSafeInteger(otherModifiers))throw new RangeError('Invalid meteor effect roll');
 return roll+otherModifiers-(resistsEnvironment(profile)?2:0);
}
export function electromagneticStormEffects(profile,{effectRoll=null,powerLoss=0,attacks=[]}={}){
 n(powerLoss,'storm power loss');if(!Array.isArray(attacks))throw new RangeError('Invalid storm attacks');
 const resistant=resistsEnvironment(profile);
 return {effectRoll:effectRoll===null?null:(()=>{if(!Number.isSafeInteger(effectRoll))throw new RangeError('Invalid storm effect roll');return effectRoll-(resistant?1:0);})(),powerLoss:resistant?0:powerLoss,attacks:resistant?[]:[...attacks],stormImmune:resistant};
}
export function darkMatterPing(profile,{sensorRating,baseRangePerSensor=5,jammerLikeBenefit=false}={}){
 if(!Number.isSafeInteger(sensorRating)||sensorRating<0||!Number.isFinite(baseRangePerSensor)||baseRangePerSensor<0)throw new RangeError('Invalid dark-matter ping');
 const firstOne=resistsEnvironment(profile),pingRange=sensorRating*baseRangePerSensor*(firstOne?2:1);
 return {pingRange,revealRange:sensorRating*baseRangePerSensor,jammerBenefitsRemain:!!(firstOne&&jammerLikeBenefit)};
}
