import test from 'node:test';
import assert from 'node:assert/strict';
import {setClientBattleHulls,hullProfile} from '../shared/hull-registry.mjs';
import {isStarbase} from '../shared/starbase-rules.mjs';
import {piercingSections,beamPlan} from '../shared/beam-damage.mjs';
import {vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {turnChartDivisor,turnCostAtSpeed,vorchanTurnDelayAtSpeed} from '../shared/staged-movement.mjs';
import {enormousUnit,lineOfSight,targetFireControlIndex} from '../shared/weapon-targeting.mjs';
import {collisionRammingFactor,noteEnormousEntry} from '../shared/enormous-collision.mjs';
import {energyMineDamagePlan} from '../shared/narn-mine-rules.mjs';
// Source-derived subset fixture, not a registered hull or fabricated full SCS.
// Garut Survey Ship v3 2E/S8 p1, 1966 and 2006 refit.
const chart=Array.from({length:12},(_,i)=>2*(i+1));
const sections=['forward','port','starboard','aft','primary'];
const structures=[110,120,120,140,112].map((boxes,i)=>({id:sections[i]+'_structure',section:sections[i],kind:'structure',boxes,armour:i===4?5:4,verified:true}));
const source={sha256:'1c8a21f8b49e9ae6f0a640f8f7a961d03a2ef49ff1b1e18e7b319641a113bbd8'};
const hitCharts={
 forward:[[1,5,'retro_thrust'],[6,7,'tactical_assault_laser'],[8,9,'sentinel_point_defence'],[10,11,'hangar'],[12,18,'forward_structure'],[19,20,'primary']],
 port:[[1,5,'side_thrust'],[6,7,'light_particle_beam'],[8,10,'cargo'],[11,18,'side_structure'],[19,20,'primary']],
 starboard:[[1,5,'side_thrust'],[6,7,'light_particle_beam'],[8,10,'cargo'],[11,18,'side_structure'],[19,20,'primary']],
 aft:[[1,5,'main_thrust'],[6,8,'jump_drive'],[9,9,'sentinel_point_defence'],[10,18,'aft_structure'],[19,20,'primary']],
 primary:[[1,8,'primary_structure'],[9,9,'structure_light_particle'],[10,10,'imperial_assault_laser'],[11,13,'sensors'],[14,15,'engine'],[16,17,'hangar'],[18,19,'reactor'],[20,20,'command']]
};
const base={id:'custom-test:garut-1966',name:'Garut',class:'enormous',faction:'Centauri Republic',source,rammingFactor:690,combatPoints:750,turnCost:chart,turnDelay:chart,turnCostRatio:{numerator:2,denominator:1},turnDelayRatio:{numerator:2,denominator:1},accelerationCost:8,pivotCost:[6,6],rollCost:[6,6],scs:{sections,systems:[...structures,{id:'cargo_port',kind:'cargo',section:'port',boxes:64,armour:3,transferRate:2,verified:true},{id:'cargo_starboard',kind:'cargo',section:'starboard',boxes:64,armour:3,transferRate:2,verified:true}]},hitCharts,hitLocationOverrides:{port:{cargo:['cargo_port']},starboard:{cargo:['cargo_starboard']},primary:{structure_light_particle:['primary_structure']}}};
const refit={...base,id:'custom-test:garut-2006',combatPoints:800,scs:{...base.scs,systems:[...base.scs.systems,{id:'weapon_11',kind:'weapon',section:'primary',boxes:2,armour:3,weaponCardId:'light-particle-beam',verified:true}]},hitLocationOverrides:{...base.hitLocationOverrides,primary:{structure_light_particle:['weapon_11']}}};
setClientBattleHulls([base,refit]);
test('mobile enormous four-sided source uses three piercing sections, not HCV two-section side path',()=>{
 for(const h of [base,refit]){
  assert.equal(isStarbase(h),false);assert.equal(targetFireControlIndex(h.class),0);
  assert.deepEqual(piercingSections(h.id,'port'),['port','primary','starboard']);
  assert.deepEqual(piercingSections(h.id,'starboard'),['starboard','primary','port']);
  assert.deepEqual(piercingSections(h.id,'forward'),['forward','primary','aft']);
  assert.deepEqual(beamPlan({damage:32,piercing:true},h.id,'port',null,['port','starboard']),[{chart:'port',damage:11},{chart:'primary',damage:10},{chart:'starboard',damage:11}]);
 }
});
test('Garut source primary roll nine and port/starboard cargo locations stay configuration-specific',()=>{
 assert.deepEqual(vorchanHitToken({libraryId:base.id,incoming:'forward',locationRoll:19,primaryRoll:9}).candidates,['primary_structure']);
 assert.deepEqual(vorchanHitToken({libraryId:refit.id,incoming:'forward',locationRoll:19,primaryRoll:9}).candidates,['weapon_11']);
 assert.deepEqual(vorchanHitToken({libraryId:base.id,incoming:'port',locationRoll:8}).candidates,['cargo_port']);
 assert.deepEqual(vorchanHitToken({libraryId:base.id,incoming:'starboard',locationRoll:10}).candidates,['cargo_starboard']);
});
test('Garut mobile enormous turn cost and delay use printed twice-speed rule above speed 12',()=>{
 for(const speed of [1,4,12,13,20]){
  assert.equal(turnCostAtSpeed(speed,base.turnCost,turnChartDivisor(base,'turnCost',1)),speed*2);
  assert.equal(vorchanTurnDelayAtSpeed(speed,base.turnDelay,turnChartDivisor(base,'turnDelay',1)),speed*2);
 }
});
test('mobile enormous blocks line of sight, retains printed ramming factor and halves proximity damage',()=>{
 const mk=(id,q,r,h)=>({id,q,r,facing:0,speed:2,owner_id:id,public_state:{libraryId:h.id},private_state:{trial:{libraryId:h.id,condition:{damage:{tracks:{}}}}}});
 const unit=mk('garut',1,0,base);
 assert.equal(enormousUnit(unit),true);assert.equal(lineOfSight({shooter:{q:0,r:0},target:{q:2,r:0},units:[unit]}).clear,false);
 assert.equal(lineOfSight({shooter:{q:0,r:0},target:{q:1,r:0},units:[unit]}).clear,true);
 assert.equal(collisionRammingFactor(unit),690);
 const damaged=structuredClone(unit);damaged.private_state.trial.condition.damage.tracks.port_structure={marked:120};
 assert.equal(collisionRammingFactor(damaged),552);
 const mine={stage:'complete',impact:{hex:{q:1,r:0}},origin:{q:0,r:0}};
 const plan=energyMineDamagePlan(mine,[{id:'mobile',q:1,r:0,enormous:true},{id:'ordinary',q:1,r:0}]);
 assert.equal(plan[0].damage,Math.round(plan[1].damage/2));
});
