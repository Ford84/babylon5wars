import {petalDefenceModifier} from './vorlon-ship-petals.mjs';
// B5W 2E Compendium PDF p.159; Kitchen Sink 11.4.23. Standard crew is neutral.
const levels=Object.freeze({standard:0,elite:1,'ultra-elite':2});
export const CREW_QUALITIES=Object.freeze(Object.keys(levels));
export function crewQuality(hull={}){const a=hull?.crewQuality,b=hull?.customRefit?.crew;if(a!=null&&b!=null&&a!==b)throw RangeError('Conflicting crew quality');const q=a??b??'standard';if(!Object.hasOwn(levels,q))throw RangeError('Unknown crew quality: '+q);return q;}
export function crewModifiers(quality='standard'){const level=levels[crewQuality({crewQuality:quality})];return {quality,level,initiative:level,freeThrust:level,thrusterRating:level,sensorStrength:level,defence:-level,freeTurnShortening:level,hangarRateMultiplier:2**level,hangarTimeDivisor:2**level,armedShuttleAllowance:level,extraPower:2*level,damagePerDie:level,criticalRoll:-level,jumpDelayPercent:100-20*level,costSurchargePercent:[0,50,125][level]};}
export const crewFor=hull=>crewModifiers(crewQuality(hull));
export function crewPointCost(base,quality='standard'){if(!Number.isSafeInteger(base)||base<0)throw RangeError('Invalid base cost');return base*crewModifiers(quality).costSurchargePercent/100;}
export function crewJumpDelay(base,quality='standard'){if(base==null)return base;if(!Number.isInteger(base)||base<0)throw RangeError('Invalid jump delay');return Math.round(base*crewModifiers(quality).jumpDelayPercent/100);}
export function crewHangarRate(rate,complement,quality='standard'){if(![rate,complement].every(n=>Number.isInteger(n)&&n>=0))throw RangeError('Invalid hangar rate');return Math.min(complement,rate*crewModifiers(quality).hangarRateMultiplier);}
export function crewHangarDuration(turns,quality='standard'){if(!Number.isInteger(turns)||turns<0)throw RangeError('Invalid duration');return Math.ceil(turns/crewModifiers(quality).hangarTimeDivisor);}
export function crewArmedShuttles(count,quality='standard'){if(!Number.isInteger(count)||count<0)throw RangeError('Invalid shuttle count');return Math.min(count,crewModifiers(quality).armedShuttleAllowance);}
export function crewDamageDice(dice,sides,quality='standard'){if(!Number.isInteger(sides)||sides<1||!Array.isArray(dice)||dice.some(n=>!Number.isInteger(n)||n<1||n>sides))throw RangeError('Invalid damage dice');return dice.map(n=>Math.min(sides,n+crewModifiers(quality).damagePerDie));}
export const crewDefence=(hull,target)=>hull?.defence?Object.fromEntries(Object.entries(hull.defence).map(([k,v])=>[k,v+crewFor(hull).defence+petalDefenceModifier(hull,target)])):undefined;
export function crewTurnDelay(delay,speed,hull){return Math.max(Math.min(delay,speed===0?0:1),delay-crewFor(hull).freeTurnShortening);}
