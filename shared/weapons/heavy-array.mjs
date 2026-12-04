// Authoritative weapon data, migrated without changing values.
const record={id:'heavy-array',name:'Heavy Array',class:'Particle',modes:['Standard'],
   powerRequired:4,maximumRange:null,rangePenaltyPerHex:-1,damageRangePenaltyPerHex:0,
   damage:'2d10+6',damageDice:{count:2,sides:10,bonus:6,perHex:0},
   rangePenalty:'-1 per hex',fireControl:[4,3,2],intercept:-2,rateOfFire:'2 per turn',armingTurns:1,
   firingOptions:[{shots:2,turns:1,damageDice:{count:2,sides:10,bonus:6,perHex:0}}],
   source:{publication:'Centauri Secundus Assault Cruiser — Ships of the Fleet',revision:'Version 2: 2E/SF',page:1,archiveMember:'Ships of the Fleet/centauri secundus war cruiser.pdf',sha256:'50a96c9da9a01c19d5fd12e60e8931a8d320a435b264be30005cadd29f5b5f31',reference:'Weapon Data; 2E Rules Compendium Twin Array and Heavy Array'}};
export default record;
export const behaviours=["independent-array"];
export const modeOverrides={};
