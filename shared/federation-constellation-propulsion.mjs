// Federation Constellation Patrol Cruiser, Tyrel Lohr, Version 4: 2E/ST, p.1.
// Staged propulsion fixture only; not a selectable hull or a complete SCS.
export function federationConstellationPropulsionHull(){
 const system=(id,kind,section,boxes,armour,extra={})=>({id,kind,section,boxes,armour,verified:true,...extra});
 const thrusterIds=Array.from({length:3},(_,i)=>'aft_thrust_'+(i+1));
 const engineIds=Array.from({length:4},(_,i)=>'warp_'+(i+1));
 const faces=['forward','starboard','aft','port'];
 const chart=[1,2,2,3,4,4,5,6,6,7,7,8];
 return {id:'custom-test:federation-constellation',name:'Federation Constellation Patrol Cruiser',faction:'Confederation',class:'heavy_combat',serviceYear:2285,combatPoints:500,rammingFactor:130,sensorStrength:7,initiativeBonus:6,extraPower:0,defence:{forward:14,aft:14,port:16,starboard:16},engineEfficiency:{power:3,thrust:1},accelerationCost:3,decelerationCost:3,turnCostRatio:{numerator:2,denominator:3},turnDelayRatio:{numerator:2,denominator:3},turnCost:[...chart],turnDelay:[...chart],pivotCost:[2,2],rollCost:[3,3],graviticDrive:true,impulseDrive:{verified:true,thrusterIds},warpDrive:{verified:true,delay:5,engineIds},regenerativeShields:{verified:true,generatorId:'regen_generator',absorption:10,maxStrength:Object.fromEntries(faces.map(f=>[f,40])),projectors:faces.map((face,i)=>({id:'regen_'+i,regeneration:4,powerRequired:2,coverage:[face]}))},scs:{systems:[
 system('engine','engine','primary',12,4,{iconValue:9,powerRequired:27}),
 // Converted shield systems: original physical tracks, Confederation generator operating load.
 system('regen_generator','regenerative-generator','primary',12,4,{capacity:4,powerRequired:36}),
 ...faces.map((face,i)=>system('regen_'+i,'regenerative-projector',i===0||i===3?'forward':'aft',6,4,{powerRequired:2})),
 system('reactor','reactor','primary',15,4),
 ...thrusterIds.map(id=>system(id,'thruster','aft',9,3,{iconValue:3})),
 ...engineIds.map(id=>system(id,'warp-engine','aft',26,3))
 ]},selectable:false,completeForAutomaticCombat:false};
}
