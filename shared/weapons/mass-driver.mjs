// Original Tavor Siege Vessel V3 2E/WCR, Weapon Data; KS §8.7.1.
// Research-only until source mount arcs and complete battle acceptance.
export default {
 id:'mass-driver',name:'Mass Driver',class:'Matter',modes:['Standard'],
 powerRequired:9,maximumRange:null,damage:'8d10+60',rangePenaltyPerHex:-1,rangeHexesPerStep:6,
 fireControl:[2,null,null],intercept:null,armingTurns:4,rateOfFire:'1 per 4 turns',
 firingOptions:[{turns:4,shots:1,damageDice:{count:8,sides:10,bonus:60,perHex:0}}],
 source:{publication:'Wars of the Centauri Republic — Centauri Tavor Siege Vessel',revision:'Version 3: 2E/WCR',page:1,archiveMember:'Wars of the Centauri Republic/centauri tavor siege vessel.pdf',sha256:'123330705b271b7f8ca47794e94e58fd1e2dd21b1cddb5ad9bb234718a924040',reference:'Weapon Data; Kitchen Sink §8.7.1 pp116–117; Rules Compendium PDF p91'},
 verification:{sourceReviewed:true,registeredForShipFire:false,readyForCombat:false}
};
export const behaviours=[];
export const modeOverrides={};
