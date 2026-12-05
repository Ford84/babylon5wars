import {hasShipTrait} from './ship-traits.mjs';
import {rollDice,rollDie} from './dice.mjs';
// Kitchen Sink 10.14.5, printed p201. Roll once for every physical system,
// including structure, C&C, sensors, engines, reactors and hangars.
// This is armour loss, not hull damage or a critical check.
export function initialiseAblatedArmour(hull,damage,die=rollDie,context={}){
 if(!hasShipTrait(hull,'ablated-armour')||Object.hasOwn(damage,'ablatedArmourRolls'))return {damage,rolls:null};
 const next=structuredClone(damage),rolls=[];
 for(const system of hull.scs.systems){
  if(!system.verified||!Number.isSafeInteger(system.armour)||system.armour<0||!Object.hasOwn(next.tracks,system.id))throw new RangeError('Unverified ablated armour system '+system.id);
  const [roll]=rollDice(die,6,1,{...context,label:'Ablated Armour',systemId:system.id,formula:'1D6'});
  const loss=next.armourLoss?.[system.id]??0,before=Math.max(0,system.armour-loss),reduction=roll===1&&before>0?1:0;
  if(reduction){next.armourLoss??={};next.armourLoss[system.id]=loss+reduction;}
  rolls.push({systemId:system.id,roll,reduction,armour:before-reduction});
 }
 next.ablatedArmourRolls=rolls;
 return {damage:next,rolls};
}
