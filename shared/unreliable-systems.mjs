import {hasShipTrait} from './ship-traits.mjs';
import {enhancementCriticalModifier} from './ship-enhancement-rules.mjs';
import {rollDice,rollDie} from './dice.mjs';
import {engineCriticalOutcome,sensorCriticalLoss,commandCriticalOutcome} from './system-critical-outcomes.mjs';
// Kitchen Sink 10.14.2 and 10.14.4, pp200–201.
// Source-backed fluctuation layer; misfire and pre-existing damage remain
// staged. No trait admission until all applicable integrations are verified.
const fluctuations=Object.freeze([['communications-problems','command'],['sensor-fluctuations','sensor'],['engine-fluctuations','engine']]);
const exemptDamage=new Set(['command','sensor','engine','reactor','hangar']);
const int=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
function verifiedTrack(system,damage){
 const marked=damage?.tracks?.[system.id]?.marked;
 if(!system.verified||!Number.isSafeInteger(system.boxes)||system.boxes<=0||!int(marked,0,system.boxes))throw new RangeError('Unverified unreliable system '+system.id);
 return marked;
}
export function unreliableTurnChecks(hull,trial,turn){
 if(!Number.isSafeInteger(turn)||turn<1)throw new RangeError('Invalid turn');
 const checks=[];
 if(trial.unreliableTurn?.turn===turn)return checks;
 for(const [trait,kind] of fluctuations){
  if(!hasShipTrait(hull,trait))continue;
  const systems=hull.scs.systems.filter(s=>s.kind===kind&&s.section==='primary');
  if(systems.length!==1)throw new RangeError('One verified primary '+kind+' required for '+trait);
  const system=systems[0],marked=verifiedTrack(system,trial.condition.damage);
  if(marked===system.boxes)continue;
  checks.push({systemId:system.id,kind,trait,turn,marked,modifier:1+marked+enhancementCriticalModifier(hull,trial,system.id)});
 }
 return checks;
}
export function unreliableCriticalOutcome(check,roll,secondaryRoll=null){
 if(!int(roll,1,20)||secondaryRoll!==null&&!int(secondaryRoll,1,20)||!Number.isSafeInteger(check.modifier)||!int(check.turn,1,Number.MAX_SAFE_INTEGER))throw new RangeError('Invalid fluctuation roll');
 const total=roll+check.modifier;
 let effects={},requiresSecondary=false;
 if(check.kind==='command'){
  const c=commandCriticalOutcome(total);
  effects={ewLock:c.ewLock,initiativeLoss:c.initiativeLoss+(c.majorCommunications?2:0),fireControlLoss:c.fireControlLoss,sensorLoss:c.sensorLoss,offensiveLimited:c.sensorLoss>0,commandDisabled:c.disabled};
 }else if(check.kind==='sensor')effects={sensorLoss:sensorCriticalLoss(total)};
 else if(check.kind==='engine'){
  const e=engineCriticalOutcome(total);
  requiresSecondary=e.requiresSecondary&&secondaryRoll===null;
  effects={engineLoss:e.engineLoss,...(e.requiresSecondary&&secondaryRoll!==null?{engineShort:secondaryRoll<15?'off':'runaway'}:{})};
 }else throw new RangeError('Unsupported fluctuation kind');
 if(secondaryRoll!==null&&(check.kind!=='engine'||!engineCriticalOutcome(total).requiresSecondary))throw new RangeError('Unexpected secondary roll');
 return {systemId:check.systemId,trait:check.trait,turn:check.turn,roll,modifier:check.modifier,total,effects,requiresSecondary,...(secondaryRoll!==null?{secondaryRoll}:{})};
}
// Store only a completed, current-turn result; no edits to permanent damage,
// critical records or permanent effects. The effective condition reads it.
export function resolveUnreliableTurn(hull,trial,turn,die=rollDie,context={}){
 if(trial.unreliableTurn?.turn===turn)return {trial,results:[]};
 const checks=unreliableTurnChecks(hull,trial,turn);
 if(!checks.length)return {trial,results:[]};
 const results=checks.map(check=>{
  const ctx={...context,label:'Unreliable Systems',systemId:check.systemId,formula:'1D20'};
  const [roll]=rollDice(die,20,1,ctx);
  const r=unreliableCriticalOutcome(check,roll);
  return r.requiresSecondary?unreliableCriticalOutcome(check,roll,rollDice(die,20,1,{...ctx,label:'Engine Short'})[0]):r;
 });
 // The first scenario turn has no previous EW allocation to freeze. On
 // subsequent turns retain an immutable snapshot, not a live order object.
 const ewLock=results.some(r=>r.effects.ewLock)&&turn>1?{turn,defensive:trial.ewAllocation?.defensive??0,offensive:structuredClone(trial.ewAllocation?.offensive??{}),elint:structuredClone(trial.ewAllocation?.elint??{})}:null;
 return {trial:{...trial,unreliableTurn:{turn,results,...(ewLock?{ewLock}:{})}},results};
}
export function unreliableTurnEffects(trial,turn){
 const effects={engineLoss:0,sensorLoss:0,initiativeLoss:0,fireControlLoss:0,ewLock:false,offensiveLimited:false,commandDisabled:false,engineShort:null};
 if(trial.unreliableTurn?.turn!==turn)return effects;
 for(const result of trial.unreliableTurn.results)for(const [key,value] of Object.entries(result.effects)){
  if(typeof value==='number')effects[key]+=value;else if(key==='engineShort')effects[key]=value;else effects[key]||=value;
 }
 return effects;
}
// Each actual offensive gun event rolls once, including sustained follow-ups.
// Collateral damage is not a second firing event.
export const weaponMisfireRequired=(hull,shot)=>hasShipTrait(hull,'weapon-misfirings')&&shot.role==='offensive'&&!shot.collateralFor;
export function offensiveMisfire(hull,shot,die=rollDie,context={}){
 if(!weaponMisfireRequired(hull,shot))return {roll:null,misfired:false};
 const [roll]=rollDice(die,10,1,{...context,label:'Weapon Misfire',systemId:shot.mountId,formula:'1D10'});
 return {roll,misfired:roll===1};
}
// One plan entry per physical eligible track. The normal standard-volley
// reducer must apply the plan, including overkill and critical eligibility;
// no direct damage mutation or initial critical policy is assumed here.
export function preExistingDamagePlan(hull,damage,die=rollDie,context={}){
 if(!hasShipTrait(hull,'pre-existing-damage')||Object.hasOwn(damage,'preExistingDamageRolls'))return [];
 return hull.scs.systems.filter(s=>!exemptDamage.has(s.kind)).map(system=>{
  verifiedTrack(system,damage);
  if(!int(system.armour,0,Number.MAX_SAFE_INTEGER))throw new RangeError('Unverified armour '+system.id);
  const armour=Math.max(0,system.armour-(damage.armourLoss?.[system.id]??0));
  const [roll]=rollDice(die,6,1,{...context,label:'Pre-Existing Damage',systemId:system.id,formula:'1D6'});
  const volley=roll===6?Math.max(roll,armour+1):roll;
  return {systemId:system.id,roll,armour,volley,minimumDamage:roll===6?1:0,netBeforeCapacity:Math.max(0,volley-armour)};
 });
}
