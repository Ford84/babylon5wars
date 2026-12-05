import {vulnerabilityCriticalModifier} from './critical-modifiers.mjs';
import {crewFor,crewQuality,crewDamageDice} from './crew-rules.mjs';
import {officerState,officerModifiers,officerCriticalModifier,navigatorTurnFraction,navigatorManoeuvreCost} from './officer-rules.mjs';
export function initiativeBonusBreakdown(hull,trial){return {base:hull.initiativeBonus,crew:crewFor(hull).initiative,officers:officerModifiers(hull,officerState(trial,hull)).initiative};}
export function enhancementInitiative(hull,trial){return Object.values(initiativeBonusBreakdown(hull,trial)).reduce((a,b)=>a+b,0);}
export function criticalBonusBreakdown(hull,trial,systemId){return {crew:crewFor(hull).criticalRoll||0,officer:officerCriticalModifier(hull,systemId,officerState(trial,hull)),...(vulnerabilityCriticalModifier(hull)?{vulnerability:vulnerabilityCriticalModifier(hull)}:{})};}
export function enhancementCriticalModifier(hull,trial,systemId){return Object.values(criticalBonusBreakdown(hull,trial,systemId)).reduce((a,b)=>a+b,0);}
export function enhancementMovementHull(hull,trial){if(!hull||!officerModifiers(hull,officerState(trial,hull)).navigator)return hull;const r=hull.turnCostRatio,frac=navigatorTurnFraction(r?r.numerator/r.denominator:1/(hull.turnCostDivisor??2));const {turnCostRatio,...rest}=hull;return {...rest,turnCostDivisor:1/frac,turnCost:Array.from({length:12},(_,i)=>Math.ceil((i+1)*frac)),pivotCost:navigatorManoeuvreCost(hull.pivotCost),rollCost:navigatorManoeuvreCost(hull.rollCost),accelerationCost:hull.accelerationCost*.75};}
export function enhancementDamageDice(hull,dice,sides,loss=0){return crewDamageDice(dice.map(n=>Math.max(1,n-loss)),sides,crewQuality(hull));}
