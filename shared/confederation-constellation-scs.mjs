// Coordinates in the 612 × 792 source viewBox. Each tuple is left, top, columns.
const grids={
 forward_structure:[270,230,12],
 sensors:[195,292,3],
 command:[250,292,2],
 reactor:[290,292,5],
 engine:[348,292,4],
 hangar:[403,292,3],
 primary_structure:[270,345,12],
 tractor:[290,423,4],
 regen_generator:[190,352,6],
 jump_aft_centre:[385,349,4],
 hybrid_0:[166,435,4],
 hybrid_3:[223,435,4],
 hybrid_1:[340,435,4],
 hybrid_2:[397,435,4],
 regen_0:[166,487,4],
 regen_3:[223,487,4],
 regen_1:[340,487,4],
 regen_2:[397,487,4],
 aft_structure:[270,535,12],
 aft_thrust_1:[177,548,4],
 aft_thrust_2:[390,548,4],
 warp_1:[166,635,5],
 warp_2:[222,635,5],
 warp_3:[350,635,5],
 warp_4:[406,635,5],
 phaser_0:[106,275,3],
 phaser_1:[142,275,3],
 phaser_2:[438,275,3],
 phaser_3:[474,275,3],
 interceptor_0:[106,338,3],
 interceptor_1:[142,338,3],
 interceptor_2:[438,338,3],
 interceptor_3:[474,338,3],
 interceptor_6:[106,401,3],
 interceptor_7:[142,401,3],
 interceptor_8:[438,401,3],
 interceptor_9:[474,401,3],
 heavy_interceptor_0:[106,464,3],
 heavy_interceptor_2:[142,464,3],
 heavy_interceptor_3:[438,464,3],
 photon_forward:[474,464,3],
 phaser_4:[106,527,3],
 phaser_5:[142,527,3],
 phaser_6:[438,527,3],
 phaser_7:[474,527,3],
 interceptor_4:[106,590,3],
 interceptor_5:[142,590,3],
 heavy_interceptor_1:[438,590,3],
 photon_aft:[474,590,3],
 projection_forward:[130,190,9],
 projection_port:[220,190,9],
 projection_starboard:[310,190,9],
 projection_aft:[400,190,9],
};
function cells(id,count){
 const [left,top,columns]=grids[id];
 return Array.from({length:count},(_,i)=>{
  const x=left+i%columns*6.75,y=top+Math.floor(i/columns)*6.75;
  return {id:id+':'+(i+1),rect:[x,y,x+6.75,y+6.75]};
 });
}
export function constellationSheet(systems,mounts){
 const sections=['forward','primary','aft'];
 const tracks=systems.map(system=>{
  const columns=grids[system.id][2],mount=mounts.find(m=>m.id===system.id);
  const rows=Array.from({length:Math.ceil(system.boxes/columns)},(_,i)=>Math.min(columns,system.boxes-i*columns));
  return {...system,...(mount?{mountNumber:mount.mountNumber}:{}),rows,damageBoxes:cells(system.id,system.boxes)};
 });
 const projectionTracks=Object.fromEntries(['forward','port','starboard','aft'].map(f=>[f,cells('projection_'+f,36)]));
 return {systems:tracks,sections,projectionTracks};
}

// Keep the source structure and primary-transfer bands. Allocate equipment
// rolls to the installed groups in that section only.
export function constellationCharts(systems){
 const hitCharts={
  forward:[[1,1,'hybrid'],[2,2,'projector'],[3,3,'hangar'],[4,5,'photon'],[6,7,'phaser'],[8,8,'interceptor'],[9,9,'heavy_interceptor'],[10,18,'forward_structure'],[19,20,'primary']],
  aft:[[1,2,'aft_thrusters'],[3,3,'hybrid'],[4,4,'projector'],[5,5,'photon'],[6,6,'phaser'],[7,7,'interceptor'],[8,8,'heavy_interceptor'],[9,12,'warp_nacelles'],[13,18,'aft_structure'],[19,20,'primary']],
  primary:[[1,8,'primary_structure'],[9,9,'tractor'],[10,11,'shield_generator'],[12,13,'sensors'],[14,15,'jump_drive'],[16,17,'engine'],[18,19,'reactor'],[20,20,'command']]
 };
 const hitLocationOverrides={};
 for(const section of ['forward','aft']){
  const ids=prefix=>systems.filter(s=>s.section===section&&s.id.startsWith(prefix)).map(s=>s.id);
  hitLocationOverrides[section]={hybrid:ids('hybrid_'),projector:ids('regen_'),photon:ids('photon_'),phaser:ids('phaser_'),interceptor:ids('interceptor_'),heavy_interceptor:ids('heavy_interceptor_'),
   ...(section==='forward'?{hangar:['hangar']}:{aft_thrusters:ids('aft_thrust_'),warp_nacelles:ids('warp_')})};
 }
 hitLocationOverrides.primary={tractor:['tractor'],shield_generator:['regen_generator'],jump_drive:['jump_aft_centre'],sensors:['sensors'],engine:['engine'],reactor:['reactor'],command:['command']};
 return {hitCharts,hitLocationOverrides};
}
