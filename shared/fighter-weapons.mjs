import {fighterRocketSacrifice} from './fighter-prebattle-options.mjs';
import {damageFloor,independentFighterReadyOn} from './campaign-readiness.mjs';
import {fighterCloudGroup} from './shadow-energy-cloud.mjs';
import {isShadowFighter,polarityOptions,polarityReadiness,polarityFire} from './shadow-fighter-bombs.mjs';
import {isVorlonAssaultFighter,assaultFighterWeaponOptions} from './vorlon-assault-fighter.mjs';
import {tailGunnerBusy} from './fighter-navigators.mjs';
import {rollDice} from './dice.mjs';
import {spendFighterAmmunition} from './fighter-ammunition.mjs';
// Flight-level weapon choice and turn-based readiness. No mutation of inputs.
export function fighterWeaponOptions(data){
 if(isShadowFighter(data))return polarityOptions(data);
 if(isVorlonAssaultFighter(data))return assaultFighterWeaponOptions(data);
 if(data.weapon.fighterShotBudget===2&&data.weapon.combinedShot){
  const w={...data.weapon,rechargeTurns:data.weapon.rechargeTurns??1};
  return [{...w,id:'primary',name:w.name+' (Shot 1)',shotSlots:[1]},{...w,id:'secondary',name:w.name+' (Shot 2)',shotSlots:[2]},{...w,...w.combinedShot,id:'combined',name:w.name+' (Combined)',shotSlots:[1,2],interceptRating:null}];
 }
 return [{...data.weapon,id:'primary',rechargeTurns:data.weapon.rechargeTurns??1},...(data.alternateWeapon?[{...data.alternateWeapon,id:'alternate',rechargeTurns:data.alternateWeapon.rechargeTurns??1}]:[]),...(data.tailWeapon?[{...data.tailWeapon,id:'tail',rechargeTurns:data.tailWeapon.rechargeTurns??1}]:[]),...(data.ammunitionWeapon?.snapFire?Array.from({length:data.fighterCount},(_,i)=>({id:'snap-'+(i+1),name:data.ammunitionWeapon.name+' Snap Fire — Fighter '+(i+1),slot:i+1,snapFire:true,damage:String(data.ammunitionWeapon.fixedDamage),fixedDamage:data.ammunitionWeapon.fixedDamage,damageMode:'standard',class:'Ballistic',weaponClass:'ballistic',guns:1,linked:false,interceptable:true,interceptRating:null,fireControl:null,rangePenaltyPerHex:0,rechargeTurns:1,firingArc:'standard-fighter-forward',snapAttackBonus:data.ammunitionWeapon.snapAttackBonus})):[])];
}
export function fighterWeaponReadiness(data,flight,turn){
 // Hangar launches occur after combat; a newly launched flight cannot fire
 // or reserve interception until the following turn. Predeployed flights
 // have no positive launch-turn marker.
 if(Number.isInteger(flight.launchedTurn)&&flight.launchedTurn>0&&turn<=flight.launchedTurn)return fighterWeaponOptions(data).map(w=>({...w,ready:false,readyOn:flight.launchedTurn+1,...(w.readySlots?{readySlots:[]}: {})}));
 const cloud=flight.shadowCloud,base=ordinaryFighterWeaponReadiness(data,flight,turn).filter(w=>w.id!==fighterRocketSacrifice(flight,data)?.weaponId).map(w=>{const readyOn=Math.max(w.readyOn??1,independentFighterReadyOn(flight,w.rechargeTurns??1));return turn<readyOn?{...w,ready:false,readyOn,...(w.readySlots?{readySlots:[]}:{} )}:w;});
 if(!cloud)return base;
 return base.map(w=>{const id=fighterCloudGroup(w.id),blocked=cloud.exposure?.consecutive>=3||cloud.disabled?.includes(id),rearm=cloud.rearm?.[id]??0;return blocked||turn<rearm?{...w,ready:false,readyOn:Math.max(turn+Number(blocked),rearm),...(w.readySlots?{readySlots:[]}:{}),cloudBlocked:true}:w;});
}
function ordinaryFighterWeaponReadiness(data,flight,turn){
 if(!Number.isInteger(turn)||turn<1)throw new RangeError('Invalid turn');
 if(flight.terrainLanded)return fighterWeaponOptions(data).map(weapon=>({...weapon,readyOn:turn+1,ready:false}));
 if(isShadowFighter(data))return polarityReadiness(data,flight,turn);
 return fighterWeaponOptions(data).map(weapon=>{
  if(weapon.snapFire){const p=data.ammunitionWeapon,x=flight.fighters?.find(x=>x.slot===weapon.slot),used=x?.ammoLaunchTurn===turn?(x.ammoLaunched?.[p.id]??0):0;return {...weapon,readyOn:turn,ready:!!x&&!x.destroyed&&!x.droppedOut&&x.damage<data.structureBoxes&&(x.ammunition?.[p.id]??0)>0&&used<p.launchRate};}
  if(weapon.shotSlots){
   const options=fighterWeaponOptions(data),history=flight.weaponHistory??{};
   const overlaps=options.filter(w=>w.shotSlots.some(slot=>weapon.shotSlots.includes(slot)));
   const used=overlaps.some(w=>history[w.id]===turn);
   const prior=Math.max(0,...options.map(w=>history[w.id]??0).filter(t=>t<turn));
   const readyOn=prior?prior+weapon.rechargeTurns+(flight.flightCriticals?.rechargeLoss??0):1;
   return {...weapon,readyOn:used?Math.max(readyOn,turn+1):readyOn,ready:!used&&turn>=readyOn};
  }
  const last=flight.weaponHistory?.[weapon.id]??null;
  const readyOn=last===null?1:last+weapon.rechargeTurns+(flight.flightCriticals?.rechargeLoss??0);
  return {...weapon,readyOn,ready:!(weapon.id==='tail'&&tailGunnerBusy(flight,data,turn))&&turn>=readyOn&&(data.tailWeapon||data.ammunitionWeapon?.snapFire?last!==turn:flight.lastWeaponTurn!==turn)};
 });
}
export function selectFighterWeapon(data,flight,turn,id='primary'){
 const weapon=fighterWeaponReadiness(data,flight,turn).find(w=>w.id===id);
 if(!weapon?.ready)throw new RangeError('Unknown or unavailable fighter weapon');
 return weapon;
}
export function recordFighterWeaponFire(data,flight,turn,id='primary',slots=null){
 const weapon=selectFighterWeapon(data,flight,turn,id);
 if(isShadowFighter(data))return polarityFire(data,flight,turn,id,slots);
 if(weapon.snapFire)return {...flight,fighters:flight.fighters.map(x=>x.slot===weapon.slot?spendFighterAmmunition(x,data.ammunitionWeapon,1,turn):x),weaponHistory:{...flight.weaponHistory,[weapon.id]:turn}};
 return {...flight,lastWeaponTurn:turn,weaponHistory:{...flight.weaponHistory,[weapon.id]:turn}};
}
export function rollFighterWeaponDamage(weapon,die,range=0,{surprise=false}={}){
 if(!Number.isSafeInteger(range)||range<0)throw new RangeError('Invalid weapon damage range');
 if(Number.isSafeInteger(weapon.fixedDamage)&&weapon.fixedDamage>=0)return weapon.fixedDamage;
 const match=/^(\d+)d(\d+)([+-]\d+)?$/i.exec(weapon.damage);
 if(!match)throw new RangeError('Invalid fighter damage expression');
 const count=Number(match[1]),sides=Number(match[2]);
 if(count<1||count>100||sides<2||sides>1000)throw new RangeError('Invalid damage dice');
 let total=Number(match[3]||0);
 for(const roll of rollDice(die,sides,count))total+=damageFloor(sides,roll,surprise);
 return Math.max(0,total-(weapon.damageLossPerHex??0)*range);
}

// Compendium: Adding Weapon Fire Control Modifiers. Index 0 large, 1 medium, 2 small.
export function fighterWeaponFireControl(weapon,targetSizeIndex){
 if(!Number.isInteger(targetSizeIndex)||targetSizeIndex<0||targetSizeIndex>2)throw new RangeError('Invalid target size');
 return weapon.fireControl?.[targetSizeIndex]??0;
}

// Separate the independent tail gun from ordinary mutually-exclusive gun modes.
export function fighterWeaponOrderKey(data,weaponId='primary'){
 if(isShadowFighter(data)||data.weapon.fighterShotBudget===2||isVorlonAssaultFighter(data))return weaponId;
 if(data.ammunitionWeapon?.snapFire&&/^snap-[1-6]$/.test(weaponId))return weaponId;
 return data.tailWeapon&&weaponId==='tail'?'tail':'main';
}
export function fighterOrderKey(flight,data,weaponId='primary'){
 return JSON.stringify([flight.id,fighterWeaponOrderKey(data,weaponId)]);
}

// Reservation slots are shared by combined and independent fire; the attack ID is not.
export function fighterWeaponOrderSlots(data,id='primary'){
 const weapon=fighterWeaponOptions(data).find(w=>w.id===id);
 if(!weapon)throw new RangeError('Unknown fighter weapon');
 return weapon.shotSlots?.map(n=>'shot-'+n)??[fighterWeaponOrderKey(data,id)];
}
export function fighterOrderKeys(flight,data,id='primary'){
 return fighterWeaponOrderSlots(data,id).map(k=>JSON.stringify([flight.id,k]));
}
