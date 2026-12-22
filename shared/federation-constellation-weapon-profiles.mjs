// Federation Constellation Patrol Cruiser v4 2E/ST, p.1.
// Candidate cards: activation requires source and runtime acceptance.
export function federationConstellationPhaserCards(){
 const common={class:'Molecular',classes:['molecular'],intercept:-2,rangePenaltyPerHex:-1,verification:{readyForCombat:false},source:{publication:'Federation Constellation Patrol Cruiser Version 4: 2E/ST',page:1}};
 return [
 {...common,id:'federation-medium-phaser-bank',name:'Medium Phaser Bank',modes:['Raking','Standard'],powerRequired:3,armingTurns:2,damage:'3D10+5',rangeHexesPerStep:2,fireControl:[3,3,2],firingOptions:[{turns:2,shots:1,damageDice:{count:3,sides:10,bonus:5,perHex:0}},{turns:1,shots:1,damageDice:{count:1,sides:10,bonus:4,perHex:0}}]},
 {...common,id:'federation-light-phaser-bank',name:'Light Phaser Bank',modes:['Standard'],powerRequired:2,armingTurns:1,damage:'1D10+4',rangeHexesPerStep:1,fireControl:[3,3,3],firingOptions:[{turns:1,shots:1,damageDice:{count:1,sides:10,bonus:4,perHex:0}}]}
 ];
}

 // Original Federation weapon, not the generated Confederation W-048 torpedo.
 export function federationConstellationPhotonCard(){
 return {id:'federation-photon-torpedo',name:'Photon Torpedo',class:'Ballistic/Antimatter',classes:['ballistic','antimatter'],modes:['Standard'],powerRequired:4,armingTurns:2,fireControl:[4,2,-3],intercept:null,maximumLaunchRange:50,maximumTravelRange:50,firingOptions:[{turns:2,shots:1,accuracyDamage:{multiplier:1,bonus:10,maximumX:20}}],source:{publication:'Federation Constellation Patrol Cruiser Version 4: 2E/ST',page:1},verification:{readyForCombat:false}};
 }
