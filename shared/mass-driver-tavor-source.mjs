// Source: Wars of the Centauri Republic, Tavor Siege Vessel v3 2E/WCR p1.
// All track positions transcribed from the actual 612 x 792 PDF vector fills.
// Two Mass Driver arcs alone use the 15 December owner-approved convention.
// No historical import receipt, public registry entry or final SVG is implied.
import {shipWeapon} from './weapon-catalog.mjs';
import {approvedMassDriverArc,MASS_DRIVER_ADJUDICATION} from './mass-driver-conventions.mjs';
export const TAVOR_ID='centauri-tavor-v3-2e-wcr';
export const TAVOR_SOURCE=Object.freeze({publication:'Wars of the Centauri Republic — Centauri Tavor Siege Vessel',revision:'Version 3: 2E/WCR',page:1,archiveMember:'Wars of the Centauri Republic/centauri tavor siege vessel.pdf',sha256:'123330705b271b7f8ca47794e94e58fd1e2dd21b1cddb5ad9bb234718a924040'});
// [id,kind,section,armour,x,y,rows,optional icon rating,optional row shifts]
// PDF coordinates are rounded to three decimal places, original pitch 6.75.
const tracks=[
 ['light_particle_3','weapon','forward',2,254.466,294.562,[1,1]],
 ['light_particle_4','weapon','forward',2,340.466,294.562,[1,1]],
 ['forward_structure','structure','forward',4,273.374,352.751,[8,8,8,8,8]],
 ['forward_port_thrust','thruster','forward',3,228.5,358.25,[5,5],3],
 ['forward_starboard_thrust','thruster','forward',3,339.5,358.5,[5,5],3],
 ['mass_driver_1','weapon','port',2,160.458,424.792,[2,2,2,4,4,4],null,[1,1,1,0,0,0]],
 ['mass_driver_2','weapon','starboard',2,414.459,424.792,[2,2,2,4,4,4],null,[1,1,1,0,0,0]],
 ['engine','engine','primary',5,226.375,429.25,[4,4,4,4],8],
 ['hangar','hangar','primary',4,297.625,431.5,[1],1],
 ['sensors','sensor','primary',5,349.25,442,[4,4,4,4],6],
 ['primary_structure','structure','primary',5,283.5,469.375,[5,5,5,5,5,5,5,5,5,5]],
 ['starboard_thrust','thruster','starboard',4,420.75,496.5,[3,3,3,3,3],4],
 ['port_thrust','thruster','port',4,160.249,496.75,[3,3,3,3,3],4],
 ['light_particle_5','weapon','port',2,118.607,499.938,[2]],
 ['light_particle_6','weapon','starboard',2,472.232,499.938,[2]],
 ['command','command','primary',5,352.25,504.375,[3,3,3,3]],
 ['reactor','reactor','primary',5,222.75,504.75,[5,5,5,5]],
 ['port_structure','structure','port',4,156.499,556.626,[5,5,5,5,5,5,5,5]],
 ['starboard_structure','structure','starboard',4,412.499,556.626,[5,5,5,5,5,5,5,5]],
 ['aft_structure','structure','aft',4,240.25,584.25,[18,18]],
 ['aft_port_outer_thrust','thruster','aft',3,214.625,627.25,[4,4],2],
 ['aft_port_thrust','thruster','aft',3,255.625,627.25,[4,4],2],
 ['aft_starboard_thrust','thruster','aft',3,318.625,627.25,[4,4],2],
 ['aft_starboard_outer_thrust','thruster','aft',3,359.625,627.25,[4,4],2],
 ['light_particle_7','weapon','aft',2,296.982,677.562,[1,1]]
];
const arc=(start,end)=>({start,end,coverageDegrees:(end-start+360)%360,verified:true,source:'Original Tavor p1 numbered shaded arc glyph; boundaries quantised to the printed sector'});
const weapons=[shipWeapon('mass-driver',2),shipWeapon('light-particle-beam',5)];
const particleArcs={3:arc(270,90),4:arc(270,90),5:arc(180,0),6:arc(0,180),7:arc(120,240)};
const round=n=>Number(n.toFixed(3));
export function buildTavorDraft(){
 const systems=tracks.map(([id,kind,section,armour,x,y,rows,iconValue,shift])=>{
  let n=0;const damageBoxes=rows.flatMap((count,row)=>Array.from({length:count},(_,col)=>{
   const a=x+(col+(shift?.[row]??0))*6.75,b=y+row*6.75;
   return {id:id+':'+(++n),rect:[round(a),round(b),round(a+6.75),round(b+6.75)]};
  }));
  const mountNumber=kind==='weapon'?Number(id.split('_').at(-1)):null,weaponCardId=kind==='weapon'?(id.startsWith('mass_driver')?'mass-driver':'light-particle-beam'):null;
  return {id,kind,section,armour,verified:true,boxes:n,rows:[...rows],damageBoxes,...(iconValue!=null?{iconValue}:{}),...(weaponCardId?{weaponCardId,mountNumber,displayName:weapons.find(w=>w.id===weaponCardId).name+' · Mount '+mountNumber}:{}),...(kind==='sensor'?{sensorStrength:6,powerRequired:3}:{})};
 });
 const weaponMounts=systems.filter(s=>s.kind==='weapon').map(s=>({id:s.id,mountNumber:s.mountNumber,weaponId:s.weaponCardId,section:s.section,armour:s.armour,damageBoxes:s.boxes,arc:s.weaponCardId==='mass-driver'?approvedMassDriverArc():structuredClone(particleArcs[s.mountNumber])})).sort((a,b)=>a.mountNumber-b.mountNumber);
 const side=[[1,4,'side_thrust'],[5,8,'mass_driver'],[9,9,'light_particle_beam'],[10,18,'side_structure'],[19,20,'primary']];
 const sideOverride=(s,n,p)=>({side_thrust:[s+'_thrust'],mass_driver:['mass_driver_'+n],light_particle_beam:['light_particle_'+p],side_structure:[s+'_structure']});
 const hitCharts={forward:[[1,5,'retro_thrust'],[6,9,'mass_driver'],[10,11,'light_particle_beam'],[12,18,'forward_structure'],[19,20,'primary']],port:structuredClone(side),starboard:structuredClone(side),aft:[[1,10,'main_thrust'],[11,11,'light_particle_beam'],[12,18,'aft_structure'],[19,20,'primary']],primary:[[1,10,'primary_structure'],[11,13,'sensors'],[14,16,'engine'],[17,17,'hangar'],[18,19,'reactor'],[20,20,'command']]};
 const hitLocationOverrides={forward:{retro_thrust:['forward_port_thrust','forward_starboard_thrust'],mass_driver:['mass_driver_1','mass_driver_2'],light_particle_beam:['light_particle_3','light_particle_4'],forward_structure:['forward_structure']},port:sideOverride('port',1,5),starboard:sideOverride('starboard',2,6),aft:{main_thrust:['aft_port_outer_thrust','aft_port_thrust','aft_starboard_thrust','aft_starboard_outer_thrust'],light_particle_beam:['light_particle_7'],aft_structure:['aft_structure']},primary:{primary_structure:['primary_structure'],sensors:['sensors'],engine:['engine'],hangar:['hangar'],reactor:['reactor'],command:['command']}};
 return {id:TAVOR_ID,name:'Tavor Siege Vessel',faction:'Centauri Republic',class:'capital',schemaVersion:2,dataRevision:1,source:{...TAVOR_SOURCE},serviceYear:2005,combatPoints:700,rammingFactor:250,jumpDelay:null,initiativeBonus:-4,extraPower:0,sensorStrength:6,engineEfficiency:{power:3,thrust:1},accelerationCost:4,pivotCost:[4,4],rollCost:[4,4],turnCost:Array.from({length:12},(_,i)=>i+1),turnDelay:[2,3,4,6,7,8,10,11,12,14,15,16],turnCostRatio:{numerator:1,denominator:1},turnDelayRatio:{numerator:4,denominator:3},turnCostDivisor:1,turnDelayDivisor:0.75,defence:{forward:18,aft:18,port:18,starboard:18},shuttles:1,hangarRate:1,hangar:{fighters:0,shuttles:1,shuttleThrust:3,shuttleArmour:0,shuttleDamageBoxes:10,shuttleDefence:[10,11]},fighterComplement:[],weapons:structuredClone(weapons),weaponMounts,scs:{sections:['forward','port','starboard','aft','primary'],systems},hitCharts,hitLocationOverrides,damageDiagram:{status:'source-vector-geometry-transcribed',verifiedIndividualBoxes:true,verifiedArmour:true,totalBoxes:399,sourceSha256:TAVOR_SOURCE.sha256},massDriverAdjudication:MASS_DRIVER_ADJUDICATION.id,specialNotes:['Mass Drivers: launch at speed zero; eligible targets only. Both firing sectors are simulator conventions, not original SCS wedges.','No jump engine.'],selectable:false,automaticCombatReady:false};
}
