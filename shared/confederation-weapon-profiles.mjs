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
