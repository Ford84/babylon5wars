// Original Assault Fighter SCS, Version 2: 2E/SF2 p1, Compendium
// Super-Heavy Fighters, and publisher 2E FAQ. Staged source, not fleet availability.
const SHA='cba32841df1264da2f0727c7e8026948de046ee04fd978c7b6998361fa5293c7';
export function isVorlonAssaultFighter(data){
 return data?.id==='vorlon-assault-fighter-v2-2e-sf2'&&data.source?.sha256===SHA&&data.class==='super-heavy fighter'&&data.fighterCount===1&&data.specialRules?.individualCombat===true;
}
export function assaultFighterWeaponOptions(data){
 if(!isVorlonAssaultFighter(data)||data.weapon?.guns!==2||!data.weapon.combinedShot||!data.weapon.alternateFire)throw new RangeError('Reviewed Assault Fighter source required');
 const w={...data.weapon,guns:1,linked:false,rechargeTurns:1,weaponClass:'electromagnetic',damageMode:'standard',fireControl:null,firingArc:'standard-fighter-forward',technologyOrigin:'first-one'};
 const shots=[{...w,id:'primary',name:w.name+' · Gun 1 / Shot 1',shotSlots:[1]},{...w,id:'gun-1-shot-2',name:w.name+' · Gun 1 / Shot 2',shotSlots:[2]},{...w,id:'gun-2-shot-1',name:w.name+' · Gun 2 / Shot 1',shotSlots:[3]},{...w,id:'gun-2-shot-2',name:w.name+' · Gun 2 / Shot 2',shotSlots:[4]}];
 return [...shots,{...w,...w.combinedShot,id:'gun-1-combined',name:w.name+' · Gun 1 Combined',shotSlots:[1,2],interceptRating:null},{...w,...w.combinedShot,id:'gun-2-combined',name:w.name+' · Gun 2 Combined',shotSlots:[3,4],interceptRating:null},{...w,...w.alternateFire,id:'all-guns',name:w.name+' · All Guns Combined',shotSlots:[1,2,3,4],interceptRating:null}];
}
export function individualAssaultAttack(data,flight,chanceToHit,roll,weapon){
 if(!isVorlonAssaultFighter(data)||flight.flightType!==data.id||flight.fighters?.length!==1||!Number.isSafeInteger(chanceToHit)||!Number.isInteger(roll)||roll<1||roll>20)throw new RangeError('Invalid individual Assault Fighter attack');
 const x=flight.fighters[0],activeCount=Number(!x.destroyed&&!x.droppedOut&&x.damage<data.structureBoxes),hits=Number(activeCount&&roll<=chanceToHit);
 return {chanceToHit,roll,margin:chanceToHit-roll,activeCount,fraction:hits?'all':'0',hits,misses:activeCount-hits,weapon:weapon.name,gunHits:hits,linked:false,individual:true};
}
export function assaultFighterTurnDelay(data,speed){
 if(!isVorlonAssaultFighter(data)||!Number.isSafeInteger(speed))throw new RangeError('Invalid Assault Fighter turn delay');
 const r=data.turnDelayRatio;
 if(r?.numerator!==1||r.denominator!==4)throw new RangeError('Unreviewed turn delay');
 return Math.ceil(Math.abs(speed)/4);
}
// Source-level occupancy/cost validator. The staged shared fleet and carrier
// reducers also enforce the weighted individual-craft contract.
export function assaultFighterPurchasePlan(data,carrier,count,occupied=0){
 if(!isVorlonAssaultFighter(data)||carrier?.faction!==data.faction||data.specialRules.hangarBoxesPerFighter!==2||data.specialRules.usesCatapult!==false||!Number.isSafeInteger(count)||count<0||!Number.isSafeInteger(occupied)||occupied<0||!Number.isSafeInteger(carrier.hangar?.fighters)||occupied+count*2>carrier.hangar.fighters)throw new RangeError('Invalid Assault Fighter hangar purchase');
 return {count,hangarBoxes:count*2,points:data.combatPoints*count,units:Array.from({length:count},()=>({flightType:data.id,fighterCount:1,hangarBoxes:2,usesCatapult:false}))};
}
