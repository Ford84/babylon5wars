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
  if(s.role!=='offensive'||s.mode!=='Raking'||!Number.isSafeInteger(s.order)||s.order<1||seen.has(s.order)||s.rateOfFireTurns!==charge||s.chargeTurns!=null&&s.chargeTurns!==charge||s.slicerSegment!==undefined||s.calledShot!=null||s.targetIds!==undefined)throw new RangeError('Invalid light slicer order');
  seen.add(s.order);
  const dice=s.slicerDice??(shots.length===1?budget:null);slicerFormula(charge,dice);spent+=dice;
  if(spent>budget)throw new RangeError('Slicer damage pool exceeded');
  return {...s,slicerDice:dice,slicerSegment:i+1,rateOfFireTurns:charge,chargeTurns:charge};
 });
}

export function segmentedAttackId(s){return [s.shipId,s.mountId,s.gun].join(':')+(s.slicerSegment===undefined?'':':slicer:'+s.slicerSegment);}
