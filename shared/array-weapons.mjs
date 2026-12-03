// B5W Compendium PDF pp. 71–72: Twin Array and Heavy Array.
// Independent barrels share a turret, power draw and ordinary critical effects.
const arrays=Object.freeze({'twin-array':2,'heavy-array':2});
export function arrayBarrelCount(weaponId){return Object.hasOwn(arrays,weaponId)?arrays[weaponId]:0;}
export function independentGunCount(weaponId){return arrayBarrelCount(weaponId)||1;}
export function arrayBarrelCritical(weaponId,modifiedRoll,destroyedGuns=[]){
 const count=arrayBarrelCount(weaponId);
 if(!count||modifiedRoll<20)return null;
 if(!Array.isArray(destroyedGuns)||new Set(destroyedGuns).size!==destroyedGuns.length||destroyedGuns.some(n=>!Number.isInteger(n)||n<1||n>count))throw new RangeError('Invalid array barrel history');
 const gun=Array.from({length:count},(_,i)=>count-i).find(n=>!destroyedGuns.includes(n));
 const lost=gun===undefined?[...destroyedGuns]:[...destroyedGuns,gun];
 return {gun:gun??null,destroyedGuns:lost,mountDestroyed:lost.length===count};
}
