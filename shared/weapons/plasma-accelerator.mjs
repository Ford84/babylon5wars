// Authoritative weapon data, migrated without changing values.
const record={id:'plasma-accelerator',name:'Plasma Accelerator',class:'Plasma',modes:['Standard'],
   powerRequired:5,maximumRange:null,rangePenaltyPerHex:-1,damageRangePenaltyPerHex:-1,
   damage:'4d10+12 minus 1 per hex',damageDice:{count:4,sides:10,bonus:12,perHex:-1},
   rangePenalty:'-1 per hex',fireControl:[3,1,-4],intercept:null,rateOfFire:'1 per 3 turns',
   firingOptions:[
    {shots:1,turns:3,damageDice:{count:4,sides:10,bonus:12,perHex:-1}},
    {shots:1,turns:1,damageDice:{count:1,sides:10,bonus:4,perHex:-1}},
    {shots:1,turns:2,damageDice:{count:2,sides:10,bonus:8,perHex:-1}}
   ],
   alternates:[{rateOfFire:'1 per turn',damage:'1d10+4 minus 1 per hex'},{rateOfFire:'1 per 2 turns',damage:'2d10+8 minus 1 per hex'}]};
export default record;
export const behaviours=["variable-charge"];
export const modeOverrides={};
