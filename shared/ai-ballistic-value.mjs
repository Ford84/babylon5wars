import {saturationHits} from './ballistic-weapons.mjs';
// Exact expectation over the authoritative D20 saturation table.
export function expectedSaturationHits(count,targetNumber,step=4){
 if(count<=0)return 0;
 return Array.from({length:20},(_,i)=>saturationHits({count,targetNumber,roll:i+1,step})).reduce((a,b)=>a+b,0)/20;
}
export function saturationInterceptionValue({count,targetNumber,step=4,modifier=0,automatic=0,gain=0,automaticGain=0,damage=1}){
 const remaining=Math.max(0,count-automatic),number=targetNumber-modifier;
 return Math.max(0,expectedSaturationHits(remaining,number,step)-expectedSaturationHits(Math.max(0,remaining-automaticGain),number-gain,step))*damage;
}
// Unknown target numbers: prefer uncovered threats without imposing a hard cap.
export function uncertainInterceptionValue({count,modifier=0,automatic=0,gain=0,automaticGain=0}){
 const remaining=Math.max(0,count-automatic);
 return remaining===0?0:automaticGain>0?Math.min(remaining,automaticGain)*5:remaining*Math.max(0,gain)/(1+Math.max(0,modifier)/4);
}
export function ballisticInterceptionValue(estimate,coverage){
 return Number.isSafeInteger(estimate.targetNumber)?saturationInterceptionValue({...estimate,...coverage}):uncertainInterceptionValue({...estimate,...coverage});
}
