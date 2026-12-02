// Flight-level weapon choice and turn-based readiness. No mutation of inputs.
export function fighterWeaponOptions(data){
 return [{...data.weapon,id:'primary',rechargeTurns:data.weapon.rechargeTurns??1},...(data.alternateWeapon?[{...data.alternateWeapon,id:'alternate',rechargeTurns:data.alternateWeapon.rechargeTurns??1}]:[])];
}
export function fighterWeaponReadiness(data,flight,turn){
 if(!Number.isInteger(turn)||turn<1)throw new RangeError('Invalid turn');
 return fighterWeaponOptions(data).map(weapon=>{
  const last=flight.weaponHistory?.[weapon.id]??null;
  const readyOn=last===null?1:last+weapon.rechargeTurns;
  return {...weapon,readyOn,ready:turn>=readyOn&&flight.lastWeaponTurn!==turn};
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
 for(let i=0;i<count;i++){const roll=die(sides);if(!Number.isInteger(roll)||roll<1||roll>sides)throw new RangeError('Invalid damage roll');total+=roll;}
 return Math.max(0,total);
}

// Compendium: Adding Weapon Fire Control Modifiers. Index 0 large, 1 medium, 2 small.
export function fighterWeaponFireControl(weapon,targetSizeIndex){
 if(!Number.isInteger(targetSizeIndex)||targetSizeIndex<0||targetSizeIndex>2)throw new RangeError('Invalid target size');
 return weapon.fireControl?.[targetSizeIndex]??0;
}
