// Authoritative weapon data, migrated without changing values.
const record={id:'twin-array',name:'Twin Array',class:'Particle',modes:['Standard'],
   powerRequired:2,maximumRange:null,rangePenaltyPerHex:-2,damageRangePenaltyPerHex:0,
   damage:'1d10+4',damageDice:{count:1,sides:10,bonus:4,perHex:0},
   rangePenalty:'-2 per hex',fireControl:[4,5,6],intercept:-2,rateOfFire:'2 per turn',
   firingOptions:[{shots:2,turns:1,damageDice:{count:1,sides:10,bonus:4,perHex:0}}]};
export default record;
export const behaviours=["independent-array"];
export const modeOverrides={};
