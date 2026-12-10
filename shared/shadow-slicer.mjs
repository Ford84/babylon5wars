import {isFullSlicer,slicerProfile,allocateSlicerPool} from './shadow-stage6-weapons.mjs';
// Source: Compendium PDF pp84–85 and Patrol Cruiser 2E/WA SCS.
const budgets=Object.freeze({1:4,2:6,3:8});
export const isLightSlicer=w=>(typeof w==='string'?w:w?.id)==='light-molecular-slicer-beam';

export function slicerCharge(history,turn){
 if(!Number.isSafeInteger(turn)||turn<1||!Number.isSafeInteger(history?.lastFiredTurn)||!Number.isSafeInteger(history?.lastActivatedTurn))throw new RangeError('Missing slicer arming history');
 return Math.max(0,Math.min(3,turn-history.lastFiredTurn,turn-history.lastActivatedTurn+1));
}

export function slicerFormula(turns,dice){
 const count=budgets[turns];
 if(!Number.isSafeInteger(turns)||!count||!Number.isSafeInteger(dice)||dice<1||dice>count)throw new RangeError('Invalid slicer segment dice');
 return {count:dice,sides:10,bonus:dice,perHex:0};
}

export function slicerPenalty(segment){
 if(!Number.isSafeInteger(segment)||segment<1||segment>8)throw new RangeError('Invalid slicer firing sequence');
 return 1-segment;
}

export function slicerSegments(shots,history,turn){
 const charge=slicerCharge(history,turn),budget=budgets[charge];
 if(!budget||!Array.isArray(shots)||!shots.length||shots.length>budget)throw new RangeError('Slicer not armed or too many segments');
 const sorted=[...shots].sort((a,b)=>a.order-b.order),seen=new Set();let spent=0;
 return sorted.map((s,i)=>{
  if(s.role!=='offensive'||s.mode!=='Raking'||!Number.isSafeInteger(s.order)||s.order<1||seen.has(s.order)||s.rateOfFireTurns!==charge||s.chargeTurns!=null&&s.chargeTurns!==charge||s.slicerSegment!==undefined||s.slicerConstant!==undefined||s.slicerIntercept!==undefined||s.slicerOffensiveIndex!==undefined||s.calledShot!=null||s.targetIds!==undefined)throw new RangeError('Invalid light slicer order');
  seen.add(s.order);
  const dice=s.slicerDice??(shots.length===1?budget:null);slicerFormula(charge,dice);spent+=dice;
  if(spent>budget)throw new RangeError('Slicer damage pool exceeded');
  return {...s,slicerDice:dice,slicerSegment:i+1,rateOfFireTurns:charge,chargeTurns:charge};
 });
}

export function segmentedAttackId(s){return [s.shipId,s.mountId,s.gun].join(':')+(s.slicerSegment===undefined?'':':slicer:'+s.slicerSegment);}

export function normaliseFullSlicerOrders(weapon,shots,history,turn){
 if(!isFullSlicer(weapon)||!Array.isArray(shots)||!shots.length)throw new RangeError('Full slicer orders required');
 const available=slicerCharge(history,turn),charge=shots[0].rateOfFireTurns;
 if(!Number.isSafeInteger(charge)||charge<1||charge>available||weapon==='molecular-slicer-beam'&&charge!==available)throw new RangeError('Invalid available charge');
 const p=slicerProfile(weapon,charge);
 const raw=shots.map(s=>{
  if(s.slicerSegment!==undefined||s.slicerOffensiveIndex!==undefined||s.slicerIntercept!==undefined||s.calledShot!=null||s.targetIds!==undefined||s.chargeTurns!=null&&s.chargeTurns!==charge||s.rateOfFireTurns!==charge)throw new RangeError('Invalid slicer declaration');
  if(s.role==='defensive'&&(s.targetId!==undefined||s.slicerFighterSlot!==undefined))throw new RangeError('Defensive allocation cannot select a target until reveal');
  const dice=s.slicerDice??(shots.length===1&&s.role==='offensive'?p.dice:null),constant=s.slicerConstant??(shots.length===1&&s.role==='offensive'?p.constant:null);
  return {...s,dice,constant};
 });
 let offensive=0;
 return allocateSlicerPool({weapon,charge,segments:raw}).map(s=>{
  const {dice,constant,segment,intercept,hitModifier,formula,raking,piercingStandard,...rest}=s;
  return {...rest,slicerDice:dice,slicerConstant:constant,slicerSegment:segment,chargeTurns:charge,rateOfFireTurns:charge,...(s.role==='defensive'?{slicerIntercept:intercept}:{slicerOffensiveIndex:++offensive})};
 });
}
