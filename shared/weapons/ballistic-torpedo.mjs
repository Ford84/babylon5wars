// Authoritative weapon data, migrated without changing values.
const record={id:'ballistic-torpedo',name:'Ballistic Torpedo',class:'Ballistic',modes:['Standard'],powerRequired:6,maximumRange:25,rangePenaltyPerHex:0,damage:'2d10',damageDice:{count:2,sides:10,bonus:0,perHex:0},fireControl:[4,3,0],intercept:null,rateOfFire:'1 per turn; stores 6',capacity:6,maximumLaunchRange:25,maximumTravelRange:25,firingOptions:[{shots:1,turns:1,damageDice:{count:2,sides:10,bonus:0,perHex:0}}]};
export default record;
export const behaviours=[];
export const modeOverrides={};

// Legacy ballistic engine projection; no duplicate combat statistics.
export const ballisticProfile=Object.freeze(Object.fromEntries(['id','name','class','powerRequired','capacity','maximumLaunchRange','maximumTravelRange','fireControl','rangePenaltyPerHex','intercept','damageDice'].map(k=>[k,record[k]]).concat([['chargePerPoweredTurn',1],['saturationStep',4]])));
Object.freeze(record.fireControl);Object.freeze(record.damageDice);
