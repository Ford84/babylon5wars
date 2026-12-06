// AoG Ships of the Fleet, Esharan Anti-Fighter Frigate, v2: 2E/SF, p.1.
// 2E Rules Compendium PDF p.88; Kitchen Sink §8.6.3.
const dice=Object.freeze({count:1,sides:10,bonus:4,perHex:0});
export const SHOCK_CANNON=Object.freeze({
 id:'shock-cannon',name:'Shock Cannon',class:'Electromagnetic',mode:'Standard',modes:Object.freeze(['Standard']),
 powerRequired:4,rangePenaltyPerHex:-1,rangeHexesPerStep:1,fireControl:Object.freeze([3,3,3]),
 intercept:null,armingTurns:2,maximumRange:null,damage:'1d10+4',damageDice:dice,
 firingOptions:Object.freeze([Object.freeze({turns:2,shots:1,damageDice:dice})]),
 effect:'shock-power-drain',source:Object.freeze({publication:'Agents of Gaming Ships of the Fleet',revision:'Version 2: 2E/SF',reference:'Esharan Anti-Fighter Frigate SCS p.1; Rules Compendium PDF p.88; Kitchen Sink §8.6.3'}),
 verification:Object.freeze({sourceReviewed:true,readyForCombat:false})
});
export const isShockCannon=w=>w?.id==='shock-cannon';
export default SHOCK_CANNON;
export const behaviours=[];
export const modeOverrides={};
