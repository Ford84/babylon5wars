// Coordinates in the 612 × 792 source viewBox. Each tuple is left, top, columns.
const grids={
 projection_forward:[124.625,154.5,9],
 projection_aft:[435.625,158.5,9],
 projection_port:[118.625,566.5,9],
 projection_starboard:[446.625,566.5,9],
 forward_structure:[262.375,290.5,15],
 primary_structure:[259,450.75,16],
 aft_structure:[262.375,506.5,15],
 hangar:[302.875,257.25,3],
 sensors:[228.875,368.25,3],
 command:[304.25,363.25,2],
 regen_generator:[372.75,360.5,6],
 engine:[217.5,405.5,4],
 jump_aft_centre:[289.375,408.5,7],
 reactor:[378.125,410.875,5],
 tractor:[393.25,464.25,2],
 warp_1:[184.125,568.625,5],
 warp_2:[224.125,568.625,5],
 warp_3:[368.125,568.625,5],
 warp_4:[408.125,568.625,5],
 aft_thrust_1:[265.5,569.125,4],
 aft_thrust_2:[333.5,569.125,4],
 hybrid_0:[206.5,293.875,4],
 regen_0:[177.5,341.25,4],
 hybrid_3:[392.5,293.875,4],
 regen_3:[421.5,341.25,4],
 hybrid_1:[167.5,454.875,4],
 regen_1:[167.5,500.25,4],
 hybrid_2:[436.5,454.875,4],
 regen_2:[436.5,500.25,4],
 phaser_0:[214.25,233.875,2],
 phaser_1:[254.25,233.875,2],
 phaser_2:[358.25,233.875,2],
 phaser_3:[398.25,233.875,2],
 phaser_4:[205.25,677.875,2],
 phaser_5:[248.25,677.875,2],
 phaser_6:[364.25,677.875,2],
 phaser_7:[407.25,677.875,2],
 interceptor_0:[132.875,216.625,3],
 interceptor_1:[170.875,216.625,3],
 interceptor_2:[434.875,216.625,3],
 interceptor_3:[470.875,216.625,3],
 interceptor_4:[145.875,691.625,3],
 interceptor_5:[459.875,691.625,3],
 interceptor_6:[133.875,281.625,3],
 interceptor_7:[134.875,399.625,3],
 interceptor_8:[471.875,281.625,3],
 interceptor_9:[470.875,399.625,3],
 heavy_interceptor_0:[134.25,339.25,2],
 heavy_interceptor_1:[476.25,484.25,2],
 heavy_interceptor_2:[177.25,271.25,2],
 heavy_interceptor_3:[435.25,271.25,2],
 photon_forward:[306.25,205.5,2],
 photon_aft:[306.25,650.5,2],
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
