// Official Gamma FCS v1 2E/SF2 p1; Dogfight Missile (Class-FY) rules,
// Small Races 1 p22 (supplementary reproduction); standard missile travel
// distance and default launch rate from 2E Compendium PDF pp58,103.
export const Y_FIGHTER_MISSILE=Object.freeze({
 id:'y-fighter-missile',name:'Y-Missile',class:'Ballistic',capacity:4,
 points:2,range:8,maximumTravelRange:24,fixedDamage:6,
 fireControl:Object.freeze([0,0,0]),missileAttackBonus:3,launchRate:1,reloadRate:1,
 losesOnDamage:true,independent:true,snapFire:true,snapAttackBonus:4
});
export default Y_FIGHTER_MISSILE;
