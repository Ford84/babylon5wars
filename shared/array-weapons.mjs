// Compatibility for the original Demos string-ID API. All active barrel rules
// now delegate to the shared behaviour-based module used by the Secundus.
import {WEAPON_CATALOG} from './weapon-catalog.mjs';
import {independentGunCount as count,arrayBarrelCritical as critical,loseArrayBarrel} from './independent-guns.mjs';
export function arrayBarrelCount(id){const card=WEAPON_CATALOG[id];return card?.behaviour?.arrayBarrelCritical?count(card):0;}
export function independentGunCount(id){return count(WEAPON_CATALOG[id]);}
export function arrayBarrelCritical(id,roll,lost=[]){const card=WEAPON_CATALOG[id];if(!critical(card,roll))return null;if(lost.length===count(card)&&new Set(lost).size===lost.length&&lost.every(n=>Number.isInteger(n)&&n>=1&&n<=count(card)))return {gun:null,destroyedGuns:[...lost],mountDestroyed:true};return loseArrayBarrel(card,lost);}
