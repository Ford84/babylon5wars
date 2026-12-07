import {rollDice} from './dice.mjs';
// Flight-level weapon choice and turn-based readiness. No mutation of inputs.
export function fighterWeaponOptions(data){
 return [{...data.weapon,id:'primary',rechargeTurns:data.weapon.rechargeTurns??1},...(data.alternateWeapon?[{...data.alternateWeapon,id:'alternate',rechargeTurns:data.alternateWeapon.rechargeTurns??1}]:[]),...(data.tailWeapon?[{...data.tailWeapon,id:'tail',rechargeTurns:data.tailWeapon.rechargeTurns??1}]:[])];
}
export function fighterWeaponReadiness(data,flight,turn){
 if(!Number.isInteger(turn)||turn<1)throw new RangeError('Invalid turn');
 return fighterWeaponOptions(data).map(weapon=>{
  const last=flight.weaponHistory?.[weapon.id]??null;
  const readyOn=last===null?1:last+weapon.rechargeTurns+(flight.flightCriticals?.rechargeLoss??0);
  return {...weapon,readyOn,ready:turn>=readyOn&&(data.tailWeapon?last!==turn:flight.lastWeaponTurn!==turn)};
 });
}
export function selectFighterWeapon(data,flight,turn,id='primary'){
 const weapon=fighterWeaponReadiness(data,flight,turn).find(w=>w.id===id);
 if(!weapon?.ready)throw new RangeError('Unknown or unavailable fighter weapon');
 return weapon;
}
export function recordFighterWeaponFire(data,flight,turn,id='primary'){
 const weapon=selectFighterWeapon(data,flight,turn,id);
 return {...flight,lastWeaponTurn:turn,weaponHistory:{...flight.weaponHistory,[weapon.id]:turn}};
}
export function rollFighterWeaponDamage(weapon,die){
 const match=/^(\d+)d(\d+)([+-]\d+)?$/i.exec(weapon.damage);
 if(!match)throw new RangeError('Invalid fighter damage expression');
 const count=Number(match[1]),sides=Number(match[2]);
 if(count<1||count>100||sides<2||sides>1000)throw new RangeError('Invalid damage dice');
 let total=Number(match[3]||0);
 for(const roll of rollDice(die,sides,count))total+=roll;
 return Math.max(0,total);
}

// Compendium: Adding Weapon Fire Control Modifiers. Index 0 large, 1 medium, 2 small.
export function fighterWeaponFireControl(weapon,targetSizeIndex){
 if(!Number.isInteger(targetSizeIndex)||targetSizeIndex<0||targetSizeIndex>2)throw new RangeError('Invalid target size');
 return weapon.fireControl?.[targetSizeIndex]??0;
}

// Separate the independent tail gun from ordinary mutually-exclusive gun modes.
export function fighterWeaponOrderKey(data,weaponId='primary'){
 return data.tailWeapon&&weaponId==='tail'?'tail':'main';
}
export function fighterOrderKey(flight,data,weaponId='primary'){
 return JSON.stringify([flight.id,fighterWeaponOrderKey(data,weaponId)]);
}
