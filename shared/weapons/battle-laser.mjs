// Authoritative weapon data, migrated without changing values.
const record={id:'battle-laser',name:'Battle Laser',class:'Laser',powerRequired:6,modes:['Raking','Piercing'],damage:'4d10+12',rangePenaltyPerHex:-1,rangeHexesPerStep:4,fireControl:[4,3,-3],intercept:null,armingTurns:3,firingOptions:[{turns:3,shots:1,damageDice:{count:4,sides:10,bonus:12,perHex:0}}]};
export default record;
export const behaviours=[];
export const modeOverrides={"rakingVolleySize":10};
