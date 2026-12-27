// Federation Constellation Patrol Cruiser, Tyrel Lohr, Version 4: 2E/ST, p.1.
// Staged propulsion fixture only; not a selectable hull or a complete SCS.
export function federationConstellationPropulsionHull(){
 const system=(id,kind,section,boxes,armour,extra={})=>({id,kind,section,boxes,armour,verified:true,...extra});
 const thrusterIds=Array.from({length:3},(_,i)=>'aft_thrust_'+(i+1));
 const engineIds=Array.from({length:4},(_,i)=>'warp_'+(i+1));
 const faces=['forward','starboard','aft','port'];
 const emArcs=[[330,150],[30,210],[150,330],[210,30]];
 const chart=[1,2,2,3,4,4,5,6,6,7,7,8];
 return {id:'custom-test:federation-constellation',name:'Federation Constellation Patrol Cruiser',faction:'Confederation',class:'heavy_combat',serviceYear:2285,combatPoints:500,rammingFactor:130,sensorStrength:7,initiativeBonus:6,extraPower:0,defence:{forward:14,aft:14,port:16,starboard:16},engineEfficiency:{power:3,thrust:1},accelerationCost:3,decelerationCost:3,turnCostRatio:{numerator:2,denominator:3},turnDelayRatio:{numerator:2,denominator:3},turnCost:[...chart],turnDelay:[...chart],pivotCost:[2,2],rollCost:[3,3],graviticDrive:true,impulseDrive:{verified:true,thrusterIds},warpDrive:{verified:true,delay:5,engineIds},regenerativeShields:{verified:true,generatorId:'regen_generator',absorption:10,maxStrength:Object.fromEntries(faces.map(f=>[f,40])),projectors:faces.map((face,i)=>({id:'regen_'+i,regeneration:4,powerRequired:2,coverage:[face]}))},hitCharts:{"forward":[[1,3,"projector"],[4,5,"photon"],[6,9,"medium_phaser"],[10,18,"forward_structure"],[19,20,"primary"]],"aft":[[1,3,"aft_thrusters"],[4,5,"projector"],[6,7,"photon"],[8,8,"light_phaser"],[9,12,"warp_nacelles"],[13,18,"aft_structure"],[19,20,"primary"]],"primary":[[1,8,"primary_structure"],[9,9,"tractor"],[10,11,"shield_generator"],[12,13,"sensors"],[14,15,"hangar"],[16,17,"engine"],[18,19,"reactor"],[20,20,"command"]]},hitLocationOverrides:{"forward":{"projector":["regen_0","regen_3"],"photon":["photon_5","photon_6"],"medium_phaser":["phaser_1","phaser_2","phaser_3","phaser_4"]},"aft":{"aft_thrusters":["aft_thrust_1","aft_thrust_2","aft_thrust_3"],"projector":["regen_1","regen_2"],"photon":["photon_7","photon_8"],"light_phaser":["phaser_9","phaser_10"],"warp_nacelles":["warp_1","warp_2","warp_3","warp_4"]},"primary":{"tractor":["tractor"],"shield_generator":["regen_generator"],"sensors":["sensors"],"hangar":["hangar"],"engine":["engine"],"reactor":["reactor"],"command":["command"]}},scs:{systems:[
 system('forward_structure','structure','forward',40,4),
 system('primary_structure','structure','primary',36,4),
 system('aft_structure','structure','aft',30,4),
 system('command','command','primary',16,4),
 system('sensors','sensor','primary',12,4,{iconValue:7}),
 system('hangar','hangar','primary',6,4),
 system('tractor','tractor','primary',4,3),
 ...[1,2,3,4].map(n=>system('phaser_'+n,'weapon','forward',6,3,{mountNumber:n,powerRequired:3})),
 ...[5,6,7,8].map(n=>system('photon_'+n,'weapon',n<7?'forward':'aft',8,2,{mountNumber:n,powerRequired:4})),
 ...[9,10].map(n=>system('phaser_'+n,'weapon','aft',4,3,{mountNumber:n,powerRequired:2})),
 system('engine','engine','primary',12,4,{iconValue:9,powerRequired:27}),
 // Converted shield systems: original physical tracks, Confederation generator operating load.
 system('regen_generator','regenerative-generator','primary',12,4,{capacity:4,powerRequired:36}),
 ...faces.map((face,i)=>system('regen_'+i,'regenerative-projector',i===0||i===3?'forward':'aft',6,4,{powerRequired:2,shieldType:'confederation-em-gravitic',shieldFactor:4,arc:{verified:true,start:emArcs[i][0],end:emArcs[i][1],coverageDegrees:180,orientation:'ship-relative'}})),
 system('reactor','reactor','primary',15,4),
 ...thrusterIds.map(id=>system(id,'thruster','aft',9,3,{iconValue:3})),
 ...engineIds.map(id=>system(id,'warp-engine','aft',26,3))
 ]},selectable:false,completeForAutomaticCombat:false};
}
