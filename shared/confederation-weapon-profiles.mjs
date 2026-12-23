// Reviewed Phase 10 W-039/W-040 and Phase 9 §11. These cards are opt-in
// equipment definitions. No playable hull or global weapon catalogue is enabled.
function triPhasic(id,name,damage,die,maximum,grouping,rangeStep){
 const damageDice={count:1,sides:10,bonus:damage};
 const pulse=(sides,normal)=>({damagePerPulse:damage,damageDice:{...damageDice},baseDice:{count:1,sides},volleyCountBonus:normal,...(normal?{maximumPulses:maximum}:{})});
 return {id,name,class:'Plasma/Particle/Molecular',classes:['plasma','particle','molecular'],
  modes:['Pulse'],armingTurns:2,powerRequired:4,linkedGuns:2,maximumPulses:maximum,
  groupingRange:grouping,rangePenaltyPerHex:-1,rangeHexesPerStep:rangeStep,
  fireControl:[6,4,2],intercept:-3,shieldBypass:'tri-phasic',fighterHitBonus:7,
  firingOptions:[{turns:2,shots:1,pulse:pulse(die,true)},{turns:1,shots:1,pulse:pulse(3,false)}]};
}
export function confederationTriPhasicCard(mark){
 if(mark==='XV')return triPhasic('confederation-triphase-xv','Type XV Tri-phasic Plasma Pulse Phaser',14,5,6,5,2);
 if(mark==='XXI')return triPhasic('confederation-triphase-xxi','Type XXI Tri-phasic Plasma Pulse Phaser',20,6,7,3,3);
 throw new RangeError('Unreviewed tri-phasic mark');
}

// Constellation candidates from the supplied Confederation weapon table.
// They are source transcriptions for test equipment, not combat activation.
export function confederationConstellationCards(){
 const source={publication:'Confed Weapon Table.docx',sha256:'c5c2697b7a45a48055f0ff7ca04ce59393d743234152eb564128e1b6a6f8b8f8'};
 const phaser={id:'confederation-mk-xviii-phaser',name:'Mk XVIII Phaser',class:'Particle/Molecular',classes:['particle','molecular'],modes:['Piercing','Sustained'],sustainedPiercing:true,sustainedTurns:3,powerRequired:9,damage:'3D10+15',rangePenaltyPerHex:-1,rangeHexesPerStep:3,fireControl:[6,3,0],intercept:-2,armingTurns:3,firingOptions:[{turns:3,shots:1,damageDice:{count:3,sides:10,bonus:15,perHex:0}}],source:{...source,table:6,column:4},verification:{sourceReviewed:true,readyForCombat:false}};
 const interceptor=(id,name,power,bonus,sides,maximum,grouping,range,fc,intercept,heavy)=>({id,name,class:'Particle/Molecular',classes:['particle','molecular'],modes:['Pulse'],powerRequired:power,damage:`2D10+${bonus}`,rangePenaltyPerHex:-range,rangeHexesPerStep:1,fireControl:fc,intercept,armingTurns:1,maximumPulses:maximum,groupingRange:grouping,confederationInterceptor:true,heavyInterceptor:heavy,firingOptions:[{turns:1,shots:1,pulse:{damagePerPulse:bonus,damageDice:{count:2,sides:10,bonus},baseDice:{count:1,sides},volleyCountBonus:true,maximumPulses:maximum}}],source:{...source,table:2,column:heavy?2:1},verification:{sourceReviewed:true,readyForCombat:false}});
 phaser.behaviour={armourMode:'normal'};
 return {phaser,interceptor:interceptor('confederation-mk-viii-interceptor','Mk VIII/IX Pulse Interceptor',2,2,3,4,3,3,[null,null,9],-3,false),heavyInterceptor:interceptor('confederation-mk-xii-interceptor','Mk XII Heavy Pulse Interceptor',3,4,4,6,4,2,[null,-4,8],-4,true)};
}

export function constellationPhotonCard(){
 return {id:'confederation-photon-torpedo',name:'Photon Torpedo Launcher',class:'Ballistic/Antimatter',modes:['Flash'],powerRequired:4,armingTurns:1,firingOptions:[{turns:1,shots:1,accuracyDamage:{multiplier:2,bonus:10,maximumX:10}}],fireControl:[4,2,-3],intercept:null,classes:['ballistic','antimatter'],source:{publication:'Confed Weapon Table.docx',reference:'W-048 / Constellation SCS'},verification:{sourceReviewed:true,readyForCombat:false}};
}
