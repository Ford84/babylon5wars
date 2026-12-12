// Source-specific candidate configuration facts. Not registered hulls.
// Original WCR v3 and V6 v1 page 1. Geometry and source review retained in
// centauri-stage3-source-preparation.zip; do not promote without canonical import.
const freeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
export const STRELA_ID='centauri-strela-v3-2e-wcr';
export const EQUATA_ID='centauri-equata-v1-2e-v6';
const source=(publication,archiveMember,revision,sha256)=>({publication,archiveMember,revision,page:1,sha256});
const strela=source('Wars of the Centauri Republic','Wars of the Centauri Republic/centauri strela light jump ship.pdf','Version 3: 2E/WCR','c896b18969ea5a582d92cc3e815db724100d14d16374fe3b1b3bf973817506a7');
const equata=source('Variants-6','Variants-6/centauri equata intruder.pdf','Version 1: 2E/V6','e14f9faf1c6cf1ce2abb76dc6ebbbb4c24606279585ef4731b2751452b0844ef');
const common={faction:'Centauri Republic',classPrinted:'Hvy Combat Vsl',selectable:false,automaticCombatReady:false,registrationAllowed:false,rammingFactor:150,jumpDelay:25,initiativeBonus:6,extraPower:0,engineEfficiency:{power:3,thrust:1},defence:{forward:14,aft:14,port:15,starboard:15},turnCost:Array.from({length:12},(_,i)=>i+1),turnDelay:[1,2,2,3,4,4,5,6,6,7,8,8],accelerationCost:3,pivotCost:[3,3],rollCost:[2,2],hangar:{fighters:6,shuttles:1,shuttleThrust:3,shuttleArmour:0,shuttleDefence:[10,11],shuttleDamageBoxes:9},hangarRate:6,limitedDeploymentFamily:STRELA_ID};
const T='tactical-laser',A='assault-laser',P='particle-projector',L='light-particle-beam';
const mount=(mountNumber,weaponId,section,armour,damageBoxes,sourcePathSequence,start,end)=>({id:'weapon_'+mountNumber,mountNumber,weaponId,section,armour,damageBoxes,arc:{sourcePathSequence,start,end,coverageDegrees:(end-start+360)%360,verified:false}});
const sm=[mount(1,T,'forward',3,5,912,240,0),mount(2,T,'forward',3,5,937,0,120),mount(3,T,'aft',3,5,887,120,240),mount(4,P,'forward',2,6,946,240,60),mount(5,P,'forward',2,6,955,300,120),mount(6,P,'aft',2,6,795,180,0),mount(7,P,'aft',2,6,804,0,180)];
const sa=[mount(6,L,'aft',2,2,1391,180,0),mount(7,L,'aft',2,2,1391,180,0),mount(8,L,'aft',2,2,1382,0,180),mount(9,L,'aft',2,2,1382,0,180)];
const em=[mount(1,T,'forward',3,5,193,300,60),mount(2,L,'forward',3,2,191,240,60),mount(3,L,'forward',3,2,195,300,120),mount(4,L,'aft',2,2,441,180,0),mount(5,L,'aft',2,2,441,180,0),mount(6,L,'aft',2,2,458,0,180),mount(7,L,'aft',2,2,458,0,180)];
const record=(base,name,source,first,start,end,combatPoints,sensorStrength,shipBoxes,weaponMounts,armourRefit)=>({...common,id:start===first?base:base+'-'+start,name:name+' ('+start+')',source,serviceYear:first,servicePeriod:{start,end},combatPoints,sensorStrength,shipBoxes,weaponMounts,armourRefit,limitedDeploymentPercent:base===STRELA_ID?33:10,elint:base===EQUATA_ID,...(base===EQUATA_ID?{variantOf:STRELA_ID,deployment:'Rare'}:{}),...(start!==first?{historicalRefitOf:base}:{})});
export const CENTAURI_STAGE3_CANDIDATES=freeze([
 record(STRELA_ID,'Strela Light Jump Ship',strela,1970,1970,2002,425,6,329,sm,{retro:3,main:3,reactor:5}),
 record(STRELA_ID,'Strela Light Jump Ship',strela,1970,2003,2007,440,6,325,[...sm.slice(0,5),...sa],{retro:3,main:3,reactor:5}),
 record(STRELA_ID,'Strela Light Jump Ship',strela,1970,2008,null,470,7,320,[mount(1,A,'forward',4,6,1308,240,0),mount(2,A,'forward',4,6,1299,0,120),mount(3,A,'aft',3,6,1284,120,240),mount(4,L,'forward',2,2,1330,240,60),mount(5,L,'forward',2,2,1321,300,120),...sa],{retro:4,main:4,reactor:6}),
 record(EQUATA_ID,'Equata Intruder',equata,2003,2003,2007,430,7,311,em,{retro:3,main:4,reactor:5}),
 record(EQUATA_ID,'Equata Intruder',equata,2003,2008,null,445,7,312,[mount(1,A,'forward',4,6,513,300,60),...em.slice(1)],{retro:4,main:4,reactor:6})
]);
export const stage3Candidate=id=>CENTAURI_STAGE3_CANDIDATES.find(h=>h.id===id)??null;
