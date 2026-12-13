// Variants-6 v1, p1, Historical Repair Team. Disabled source candidates,
// not canonical hull records. All geometry and source panel positions are
// preserved in the matching preparation archive; no faction admission inferred.
const freeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
const P='particle-projector',L='light-particle-beam',C='light-particle-cannon',M='medium-plasma-cannon',LP='light-plasma-cannon',T='tactical-laser';
const src=(name,sha256)=>({publication:'Variants-6',revision:'Version 1: 2E/V6',archiveMember:'Variants-6/centauri privateer '+name+'.pdf',page:1,sha256});
const mount=(mountNumber,weaponId,section,armour,damageBoxes,sourcePathSequence,start,end)=>({id:'weapon_'+mountNumber,mountNumber,weaponId,section,armour,damageBoxes,arc:{sourcePathSequence,start,end,coverageDegrees:(end-start+360)%360,verified:false}});
const cestus=src('cestus attack ship','9edb2bc80012617b29e40117d60be47fe25e54b6b1c1ab724106b1b4f1cda91e');
const dux=src('dux jump cruiser','3d3dd440029edc7cd8187e7c5a296bd8c8c83a20734786fc556b0a539e51eedb');
const liuli=src('liuli destroyer','15368a00d0fb45ddb2f1da3c4ee8f1156df3c894f583feb30a7cdf71973e830c');
export const CESTUS_ID='centauri-privateer-cestus-v1-2e-v6',DUX_ID='centauri-privateer-dux-v1-2e-v6',LIULI_ID='centauri-privateer-liuli-v1-2e-v6';
const common={selectable:false,automaticCombatReady:false,registrationAllowed:false,extraPower:0,engineEfficiency:{power:3,thrust:1},turnDelay:[1,2,2,3,4,4,5,6,6,7,8,8],hangar:{shuttleThrust:3,shuttleArmour:0,shuttleDefence:[10,11],shuttleDamageBoxes:9}};
const cm=[mount(1,M,'forward',2,5,211,300,60),mount(2,P,'forward',2,6,214,270,90),mount(3,P,'forward',2,6,238,270,90),mount(4,P,'aft',2,6,11,180,0),mount(5,P,'aft',2,6,13,0,180)];
const cr=[mount(1,L,'forward',2,2,535,270,90),mount(2,C,'forward',2,6,553,300,60),mount(3,C,'forward',2,6,553,300,60),mount(4,L,'aft',2,2,507,180,0),mount(5,L,'aft',2,2,509,0,180)];
const dm=[mount(1,T,'port',3,5,500,240,0),mount(2,T,'starboard',3,5,502,0,120),mount(3,P,'forward',2,6,30,270,90),mount(4,P,'forward',2,6,32,270,90),mount(5,P,'port',2,6,643,180,0),mount(6,P,'port',2,6,647,180,0),mount(7,P,'starboard',2,6,645,0,180),mount(8,P,'starboard',2,6,649,0,180)];
const dr=[mount(1,C,'port',3,6,722,240,0),mount(2,C,'starboard',3,6,724,0,120),mount(3,L,'forward',2,2,736,270,90),mount(4,L,'forward',2,2,736,270,90),mount(5,L,'port',2,2,687,180,0),mount(6,L,'port',2,2,687,180,0),mount(7,L,'starboard',2,2,689,0,180),mount(8,L,'starboard',2,2,689,0,180)];
const lm=[mount(1,P,'forward',2,6,131,270,90),mount(2,P,'forward',2,6,141,240,60),mount(3,P,'forward',2,6,267,300,120),mount(4,LP,'port',3,4,112,240,60),mount(5,LP,'port',3,4,115,240,60),mount(6,LP,'starboard',3,4,261,300,120),mount(7,LP,'starboard',3,4,264,300,120)];
const lr=[mount(1,C,'forward',2,6,540,300,60),mount(2,L,'forward',2,2,564,240,60),mount(3,L,'forward',2,2,577,300,120),mount(4,M,'port',2,5,550,300,60),mount(5,M,'starboard',2,5,550,300,60)];
const cestusCharts={forward:[[1,5,'retro_thrust'],[6,7,'weapon_1'],[8,10,'weapon_2_3'],[11,18,'forward_structure'],[19,20,'primary']],aft:[[1,6,'main_thrust'],[7,9,'particle_weapon'],[10,18,'aft_structure'],[19,20,'primary']],primary:[[1,9,'primary_structure'],[10,11,'side_thrust'],[12,13,'sensors'],[14,15,'engine'],[16,16,'cargo'],[17,17,'hangar'],[18,19,'reactor'],[20,20,'command']]};
const duxCharts={forward:[[1,5,'retro_thrust'],[6,7,'particle_weapon'],[8,10,'hangar'],[11,18,'forward_structure'],[19,20,'primary']],side:[[1,5,'side_thrust'],[6,8,'tac_laser_or_lt_particle_cannon'],[9,10,'particle_weapon'],[11,18,'side_structure'],[19,20,'primary']],aft:[[1,7,'main_thrust'],[8,12,'jump_drive'],[13,18,'aft_structure'],[19,20,'primary']],primary:[[1,9,'primary_structure'],[10,12,'sensors'],[13,15,'engine'],[16,17,'cargo'],[18,19,'reactor'],[20,20,'command']]};
const liuliCharts={side:[[1,5,'side_thrust'],[6,9,'plasma_weapon'],[10,10,'forward_particle_weapon'],[11,18,'side_structure'],[19,20,'primary']],primary:[[1,7,'primary_structure'],[8,10,'forward_aft_thrust'],[11,13,'forward_particle_weapon'],[14,15,'sensors'],[16,17,'engine'],[18,18,'hangar'],[19,19,'reactor'],[20,20,'command']]};
const stats=(className,rammingFactor,jumpDelay,sensorStrength,engineThrust,initiativeBonus,forward,side,turnCost,accelerationCost,pivotCost,rollCost,fighters,shuttles,hangarRate,hitCharts,other={})=>({...common,class:className,rammingFactor,jumpDelay,sensorStrength,engineThrust,initiativeBonus,defence:{forward,aft:forward,port:side,starboard:side},turnCost,accelerationCost,pivotCost,rollCost,hangar:{...common.hangar,fighters,shuttles},hangarRate,hitCharts,...other});
const cs=stats('heavy_combat',130,null,5,10,6,11,13,[1,1,2,2,3,3,4,4,5,5,6,6],2,[2,2],[2,2],0,1,1,cestusCharts);
const ds=stats('capital',220,20,6,9,0,15,15,Array.from({length:12},(_,i)=>i+1),3,[3,3],[3,3],12,2,6,duxCharts);
const ls=stats('heavy_combat',140,null,5,9,6,15,13,common.turnDelay,2,[2,2],[2,2],0,2,1,liuliCharts,{specialHullArrangement:'No Fwd/Aft Hits'});
const record=(id,name,source,stats,serviceYear,combatPoints,shipBoxes,weaponMounts,extra={})=>({...stats,id,name,source,serviceYear,combatPoints,shipBoxes,shuttleBoxes:stats.hangar.shuttles*9,weaponMounts,...extra});
export const CENTAURI_STAGE5_CANDIDATES=freeze([
 record(CESTUS_ID,'Centauri Privateer Cestus Attack Ship',cestus,cs,1870,280,258,cm,{faction:'Centauri Republic',cargoBoxes:8,reactorBoxes:12,cargoTransferRate:1}),
 record(CESTUS_ID+'-raider','Raider Cestus',cestus,cs,2002,300,247,cr,{conversionOf:CESTUS_ID,faction:null,cargoBoxes:4,reactorBoxes:16,cargoTransferRate:1}),
 record(DUX_ID,'Centauri Privateer Dux Jump Cruiser',dux,ds,1910,480,428,dm,{faction:'Centauri Republic',limitedDeploymentPercent:10,limitedDeploymentFamily:DUX_ID,cargoBoxes:12,cargoTransferRate:2}),
 record(DUX_ID+'-raider','Raider Dux',dux,ds,2002,460,406,dr,{conversionOf:DUX_ID,faction:null,printedParentDeploymentPercent:10,cargoBoxes:12,cargoTransferRate:2}),
 record(LIULI_ID,'Centauri Privateer Liuli Destroyer',liuli,ls,1935,370,278,lm,{faction:'Centauri Republic'}),
 record(LIULI_ID+'-raider','Raider Liuli',liuli,ls,1965,400,264,lr,{conversionOf:LIULI_ID,faction:null})
]);
export const stage5Candidate=id=>CENTAURI_STAGE5_CANDIDATES.find(h=>h.id===id)??null;
export const STAGE5_ARCHIVE_SHA256='bebac4caa32b695f29233e9bfbaed55e648a8d817dc635feacb3b5a2fe0bc9d0';
// These explicit overrides are source candidates, not a general rule for
// other HCVs. Resolve only the charts printed on the original Liuli.
// Forward/aft routing requires the missing narrative or accepted interpretation.
export function stage5LiuliChartEvidence(id,incoming){
 const h=stage5Candidate(id);
 if(!h||h.source.sha256!==liuli.sha256)throw new RangeError('Expected exact Liuli source candidate');
 if(!['forward','aft','port','starboard','primary'].includes(incoming))throw new RangeError('Invalid direction');
 return ['port','starboard'].includes(incoming)?h.hitCharts.side:incoming==='primary'?h.hitCharts.primary:null;
}
export function stage5LiuliPlasmaMounts(id,side){
 const h=stage5Candidate(id);if(!h||h.source.sha256!==liuli.sha256||!['port','starboard'].includes(side))throw new RangeError('Invalid Liuli source or side');
 return h.weaponMounts.filter(m=>m.section===side&&[LP,M].includes(m.weaponId)).map(m=>m.id);
}
