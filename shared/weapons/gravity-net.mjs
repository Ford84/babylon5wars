// Agents of Gaming, Ships of the Fleet, Rogata, Shargoti and Troligan v2 2E/SF, page 1.
// Draft candidate: dedicated weapon-movement phase only, never ordinary damage fire.
export const GRAVITY_NET=Object.freeze({
 id:'gravity-net',name:'Gravity Net',class:'Gravitic',mode:'Special',modes:Object.freeze(['Special']),
 powerRequired:5,rangePenaltyPerHex:-1,rangeHexesPerStep:1,fireControl:Object.freeze([3,2,1]),
 intercept:null,armingTurns:2,maximumRange:null,damage:'None — move target up to 1d6 hexes',
 effect:'forced-movement',weaponMovement:true,firingOptions:Object.freeze([Object.freeze({turns:2,shots:1})]),
 source:Object.freeze({publication:'Agents of Gaming Ships of the Fleet',revision:'Version 2: 2E/SF',reference:'Rogata Tug, Shargoti Heavy Battlecruiser and Troligan Armored Cruiser, p.1; 2E Rules Compendium printed p.93 / PDF p.94'}),
 verification:Object.freeze({sourceReviewed:true,readyForCombat:false,registeredForShipFire:false,blockedBy:Object.freeze([])})
});
export const isGravityNet=weapon=>weapon?.id==='gravity-net';
export default GRAVITY_NET;
export const behaviours=[];
export const modeOverrides={};
