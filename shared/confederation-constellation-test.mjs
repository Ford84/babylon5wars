// Research-only battle fixture. Hit-chart substitutions and projector coverage
// are provisional and are not an accepted SCS or a selectable fleet hull.
import {confederationConstellationCards} from './confederation-weapon-profiles.mjs';
export function constellationTestHull(){
 const id='custom-test:confederation-constellation',cards=confederationConstellationCards();
 const photon={id:'confederation-photon-torpedo',name:'Photon Torpedo Launcher',class:'Ballistic/Antimatter',modes:['Flash'],powerRequired:4,armingTurns:1,firingOptions:[{turns:1,shots:1,accuracyDamage:{multiplier:2,bonus:10,maximumX:10}}],fireControl:[4,2,-3],intercept:null};
 const systems=[],mounts=[];
 const system=(id,kind,section,boxes,armour,extra={})=>{systems.push({id,kind,section,boxes,armour,verified:true,...extra});};
 const arc=(centre,width)=>({verified:true,start:(centre-width/2+360)%360,end:(centre+width/2)%360,coverageDegrees:width,orientation:'source-test'});
 const mount=(id,weapon,section,centre,width,boxes,power)=>{system(id,'weapon',section,boxes,2,{powerRequired:power,weaponCardId:weapon.id});mounts.push({id,weaponId:weapon.id,mountNumber:mounts.length+1,section,armour:2,damageBoxes:boxes,individualGuns:1,firingArcVerified:true,arc:arc(centre,width)});};
 system('forward_structure','structure','forward',60,2);system('aft_structure','structure','aft',60,2);system('primary_structure','structure','primary',96,3);
 system('engine','engine','primary',16,2,{iconValue:14,powerRequired:56});system('reactor','reactor','primary',15,4);system('sensors','sensor','primary',6,3,{sensorStrength:9,powerRequired:6});system('command','command','primary',4,4);system('hangar','hangar','forward',6,3);system('jump_aft_centre','jump-engine','primary',28,5);system('tractor','tractor','primary',4,3);
 for(let i=1;i<=2;i++)system('aft_thrust_'+i,'thruster','aft',20,2,{iconValue:12});
 for(let i=1;i<=4;i++)system('warp_'+i,'warp-engine','aft',45,2);
 system('regen_generator','regenerative-generator','primary',24,4,{capacity:4,powerRequired:36});
 const faces=['forward','starboard','aft','port'];
 for(let i=0;i<4;i++){
  const section=i<2?'forward':'aft';system('regen_'+i,'regenerative-projector',section,7,3,{powerRequired:2});
  // The test chart still needs physical review for the
  // regenerative projectors. The designer confirmed the four hybrid arcs.
  system('hybrid_'+i,'shield',section,12,2,{shieldType:'confederation-em-gravitic',shieldFactor:4,arc:arc(i*90,180)});
 }
 for(let i=0;i<8;i++)mount('phaser_'+i,cards.phaser,i<4?'forward':'aft',i<4?0:180,90,6,9);
 const positions=[[0,0],[0,0],[0,0],[0,0],[180,180],[180,180],[270,270],[270,270],[90,90],[90,90]];
 for(let i=0;i<10;i++){const centre=positions[i][0];mount('interceptor_'+i,cards.interceptor,centre===180?'aft':'forward',centre,180,3,2);}
 for(let i=0;i<4;i++)mount('heavy_interceptor_'+i,cards.heavyInterceptor,i===1?'aft':'forward',i===0?270:i===1?90:0,i>=2?360:180,4,3);
 mount('photon_forward',photon,'forward',0,180,8,4);mount('photon_aft',photon,'aft',180,180,8,4);
 const forwardWeapons=mounts.filter(m=>m.section==='forward'&&!m.id.startsWith('photon')).map(m=>m.id);
 const aftWeapons=mounts.filter(m=>m.section==='aft'&&!m.id.startsWith('photon')).map(m=>m.id);
 const hitCharts={forward:[[1,3,'forward_shields'],[4,5,'forward_torpedo'],[6,9,'forward_weapons'],[10,18,'forward_structure'],[19,20,'primary']],aft:[[1,3,'aft_thrusters'],[4,5,'aft_shields'],[6,7,'aft_torpedo'],[8,8,'aft_weapons'],[9,12,'warp_nacelles'],[13,18,'aft_structure'],[19,20,'primary']],primary:[[1,8,'primary_structure'],[9,9,'auxiliary'],[10,11,'shield_generator'],[12,13,'sensors'],[14,15,'hangar'],[16,17,'engine'],[18,19,'reactor'],[20,20,'command']]};
 const hitLocationOverrides={forward:{forward_shields:['regen_0','regen_1','hybrid_0','hybrid_1'],forward_torpedo:['photon_forward'],forward_weapons:forwardWeapons},aft:{aft_thrusters:['aft_thrust_1','aft_thrust_2'],aft_shields:['regen_2','regen_3','hybrid_2','hybrid_3'],aft_torpedo:['photon_aft'],aft_weapons:aftWeapons,warp_nacelles:['warp_1','warp_2','warp_3','warp_4']},primary:{auxiliary:['tractor','jump_aft_centre'],shield_generator:['regen_generator']}};
 return {id,name:'Confederation Constellation — provisional test',faction:'Confederation',class:'heavy_combat',dataRevision:1,sensorStrength:9,serviceYear:2247,combatPoints:1175,rammingFactor:222,jumpDelay:24,defence:{forward:12,aft:12,port:19,starboard:19},initiativeBonus:7,extraPower:0,engineEfficiency:{power:4,thrust:1},accelerationCost:2,decelerationCost:2,turnCostDivisor:4,turnDelayDivisor:2,pivotCost:[2,2],rollCost:[2,2],turnCost:Array.from({length:12},(_,i)=>Math.ceil((i+1)/4)),turnDelay:Array.from({length:12},(_,i)=>Math.ceil((i+1)/2)),hangar:{fighters:0,shuttles:6},graviticDrive:true,impulseDrive:{verified:true,thrusterIds:['aft_thrust_1','aft_thrust_2']},warpDrive:{verified:true,delay:5,engineIds:['warp_1','warp_2','warp_3','warp_4']},confederationRules:{verified:true,interceptorWebRating:4},regenerativeShields:{verified:true,generatorId:'regen_generator',absorption:10,maxStrength:{forward:36,starboard:36,aft:36,port:36},projectors:faces.map((face,i)=>({id:'regen_'+i,regeneration:4,powerRequired:2,coverage:[face]}))},scs:{systems},weapons:[cards.phaser,cards.interceptor,cards.heavyInterceptor,photon],weaponMounts:mounts,hitCharts,hitLocationOverrides,completeForAutomaticCombat:false,selectable:false};
}
