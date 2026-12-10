import {sharedShotCount} from './shadow-phased-weapons.mjs';
// Shared independently firing array rules. B5W 2E Rules Compendium: Twin Array and Heavy Array.
export function independentGunCount(card){return sharedShotCount(card);}
export function arrayBarrelCritical(card,total){return card?.behaviour?.arrayBarrelCritical===true&&total>=20;}
export function loseArrayBarrel(card,lost=[]){
 const count=independentGunCount(card);
 if(card?.behaviour?.arrayBarrelCritical!==true||!Array.isArray(lost)||new Set(lost).size!==lost.length||lost.some(n=>!Number.isInteger(n)||n<1||n>count)||lost.length>=count)throw new RangeError('Invalid array barrel loss');
 const gun=Array.from({length:count},(_,i)=>count-i).find(n=>!lost.includes(n));
 const destroyedGuns=[...lost,gun];
 return {gun,destroyedGuns,mountDestroyed:destroyedGuns.length===count};
}
