// Official Badger v2 and Thunderbolt v3 SCS; Compendium PDF pp55,59,107,137.
// Shared ammunition identity, installation-specific hardpoint count.
export const BASIC_FIGHTER_MISSILE=Object.freeze({
 id:'basic-fighter-missile',name:'Basic Fighter Missile',class:'Ballistic',
 points:8,range:10,maximumTravelRange:30,fixedDamage:10,
 fireControl:Object.freeze([0,0,0]),missileAttackBonus:3,launchRate:2,reloadRate:1,
 losesOnDamage:true,independent:true,
 source:Object.freeze({publication:'Babylon 5 Wars Rules Compendium, Second Edition',pdfPages:[55,59,107,137],cards:['Ships of the Fleet/earth badger.pdf','Ships of the Fleet/earth thunderbolt.pdf']})
});
export function basicFighterMissileInstallation(capacity){
 if(![6,8].includes(capacity))throw new RangeError('Unreviewed basic fighter missile installation');
 return Object.freeze({...BASIC_FIGHTER_MISSILE,capacity});
}
export default BASIC_FIGHTER_MISSILE;
