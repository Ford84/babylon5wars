import {scopedDice} from './dice.mjs';
import {hasFirstOneCapability,isFirstOneTechnology} from './first-one-technology.mjs';
// B5W Second Edition (1999), printed p.60, Hyperspace Table.
// Current is a shared, server-generated pre-movement roll, not a per-unit roll.
// Reference rows mirror the existing resolver; no mechanics are changed.
export const HYPERSPACE_CURRENT_TABLE=Object.freeze([
 [1,13,'No change'],
 [14,15,'Current strengthens: ship thrusters −1 (minimum 0); small-craft turn cost ½ speed, rounded up'],
 [16,17,'Current shifts unexpectedly: roll for a 60° change of direction'],
 [18,19,'Current thickens: speed reduced to 80%, rounded up'],
 [20,20,'Current shifts and thickens: roll for direction; speed reduced to 80%, rounded up']
]);
export const HYPERSPACE_DIRECTION_TABLE=Object.freeze([[1,10,'Turn 60° to port'],[11,20,'Turn 60° to starboard']]);
const validRoll=n=>Number.isInteger(n)&&n>=1&&n<=20;
export function resolveHyperspaceCurrent(roll,shiftRoll=null){
 if(!validRoll(roll))throw new RangeError('Invalid hyperspace D20');
 const shifts=roll===16||roll===17||roll===20;
 if(shifts?!validRoll(shiftRoll):shiftRoll!==null)throw new RangeError('Invalid hyperspace shift D20');
 return {roll,shiftRoll,thrusterPenalty:roll===14||roll===15?1:0,smallCraftTurnDivisor:roll===14||roll===15?2:3,
  turnSteps:shifts?(shiftRoll<=10?-1:1):0,speedPercent:roll>=18?80:100,
  label:roll<=13?'No Change':roll<=15?'Current Strengthens':roll<=17?'Current Shifts Unexpectedly':roll<=19?'Current Thickens':'Current Shifts And Thickens'};
}
export function rollHyperspaceCurrent(turn,die){
 die=scopedDice(die,{label:'Hyperspace Current'});
 const roll=die(20);
 return {turn,...resolveHyperspaceCurrent(roll,[16,17,20].includes(roll)?die(20):null)};
}
export function beginHyperspaceCurrent(s,die){
 if(s.mapEnvironment!=='hyperspace')return null;
 if(s.hyperspaceCurrent?.turn===s.turn)return s.hyperspaceCurrent;
 const current=rollHyperspaceCurrent(s.turn,die);s.hyperspaceCurrent=current;
 s.journal.push({turn:s.turn,phase:s.phase,type:'hyperspace_current',...current});
 return current;
}
// Rotate both the hull and inertial heading together, preserving any pivot offset.
// Round the resulting absolute speed up, preserving reverse travel. Neither effect consumes thrust.
export function currentMotion(unit,current){
 if(!current)return {...unit};
 const rotate=v=>(v+current.turnSteps+6)%6;
 return {...unit,facing:rotate(unit.facing),motionFacing:rotate(unit.motionFacing??unit.facing),
  speed:Math.sign(unit.speed)*Math.ceil(Math.abs(unit.speed)*current.speedPercent/100)};
}
export function currentThrusterRating(rating,trial,turn){
 return Math.max(0,rating-(trial.hyperspaceCurrent?.turn===turn?trial.hyperspaceCurrent.thrusterPenalty:0));
}
export function smallCraftTurnCost(unit){
 return Math.max(1,Math.ceil(Math.abs(unit.speed)/(unit.hyperspaceCurrent&&unit.hyperspaceCurrent.turn===unit.movement?.turn?unit.hyperspaceCurrent.smallCraftTurnDivisor:3)));
}

export function describeHyperspaceCurrent(current){
 const parts=[];
 if(current.thrusterPenalty)parts.push('Ship thruster ratings reduced by 1 this turn (minimum 0). Small-craft turn cost is one-half speed, rounded up.');
 if(current.turnSteps)parts.push('All units turn 60° '+(current.turnSteps<0?'to port.':'to starboard.'));
 if(current.speedPercent<100)parts.push('Unit speeds reduced to '+current.speedPercent+'%, rounded up.');
 return parts.join(' ')||'No change to movement this turn.';
}

 // Compendium PDF p233: First Ones interpret the shared roll differently.
 // No additional dice are rolled, and the public shared current is unchanged.
export function hyperspaceCurrentForUnit(current,profile){
 const explicitlyConfigured=profile?.firstOne?.capabilities&&typeof profile.firstOne.capabilities==='object';
 if(!current||!hasFirstOneCapability(profile,'hyperspaceResistance')&&!(isFirstOneTechnology(profile)&&!explicitlyConfigured))return current;
 const c={...current};
 if(c.roll===14||c.roll===15){c.thrusterPenalty=0;c.smallCraftTurnDivisor=3;c.label='First Ones: No Change';}
 if([16,17,20].includes(c.roll)&&((c.shiftRoll>=6&&c.shiftRoll<=10)||(c.shiftRoll>=16&&c.shiftRoll<=20)))c.turnSteps=0;
 if(c.roll>=18)c.speedPercent=90;
 return c;
}

// Table 15 (Kitchen Sink p262). 'fighter' is a legacy light-fighter alias only;
// live resolution must identify the printed size before using this policy.
const SIZE_ORDER=['fighter','light_fighter','medium_fighter','heavy_fighter','shuttle','medium','heavy_combat','capital','enormous'];
const RESISTED_SIZE={fighter:'none',light_fighter:'none',medium_fighter:'light_fighter',heavy_fighter:'medium_fighter',shuttle:'heavy_fighter',medium:'shuttle',heavy_combat:'medium',capital:'heavy_combat',enormous:'capital'};
export function hyperspaceWhirlpoolRoll(roll,profile,{otherBonuses=0}={}){
 if(!validRoll(roll)||!Number.isSafeInteger(otherBonuses))throw new RangeError('Invalid whirlpool roll');
 return roll+otherBonuses-(hasFirstOneCapability(profile,'hyperspaceResistance')?4:0);
}
export function hyperspaceWaveformSize(size,profile){
 if(!SIZE_ORDER.includes(size))throw new RangeError('Invalid waveform size category');
 return hasFirstOneCapability(profile,'hyperspaceResistance')?RESISTED_SIZE[size]:size;
}
export function hyperspaceRapidsSeverity(severity,profile,{resistanceLevels=2}={}){
 if(!Number.isSafeInteger(severity)||severity<0||!Number.isSafeInteger(resistanceLevels)||resistanceLevels<0||resistanceLevels>2)throw new RangeError('Invalid rapids severity');
 return Math.max(0,severity-(hasFirstOneCapability(profile,'hyperspaceResistance')?resistanceLevels:0));
}
