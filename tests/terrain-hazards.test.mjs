import test from 'node:test';
import assert from 'node:assert/strict';
import {validateTerrainHazards,hexInHazard,terrainEntries,resolveAtmospherePass,resolveAsteroidImpact,resolveDustPass,resolveNebulaEffects,resolveMeteorSwarm,resolveDarkMatterPing} from '../shared/terrain-hazards.mjs';
const firstOne={firstOne:{technology:true,capabilities:{environmentalResistance:true}}};
const ordinary={firstOne:{technology:false,capabilities:{}}};
test('terrain hazard scenarios validate zones and reject malformed definitions',()=>{
 const hazards=validateTerrainHazards([{id:'a',type:'asteroid',hexes:[{q:2,r:3}]},{id:'gas',type:'atmosphere',hexes:[{q:0,r:0}],thickness:2},{id:'g',type:'gravity',hexes:[{q:5,r:5}],source:{q:5,r:5},strength:3}]);
 assert.equal(hazards.length,3);assert.equal(hexInHazard(hazards[0],{q:2,r:3}),true);assert.equal(hexInHazard(hazards[0],{q:3,r:3}),false);
 assert.throws(()=>validateTerrainHazards([{id:'x',type:'unknown',hexes:[{q:0,r:0}]}]),/Invalid terrain hazard/);
 assert.throws(()=>validateTerrainHazards([{id:'x',type:'atmosphere',hexes:[{q:0,r:0}],thickness:0}]),/thickness/);
});
test('movement exposures retain path order and report each entered hazard hex once',()=>{
 const hazards=validateTerrainHazards([{id:'belt',type:'asteroid',hexes:[{q:2,r:3},{q:3,r:3}]},{id:'gas',type:'atmosphere',hexes:[{q:3,r:3}],thickness:2}]);
 assert.deepEqual(terrainEntries(hazards,[{q:1,r:3},{q:2,r:3},{q:3,r:3}]),[
  {hazardId:'belt',hazardType:'asteroid',step:2,q:2,r:3},
  {hazardId:'belt',hazardType:'asteroid',step:3,q:3,r:3},
  {hazardId:'gas',hazardType:'atmosphere',step:3,q:3,r:3}
 ]);
});
test('atmosphere and gravity-source strengths reduce by one for First Ones',()=>{
 assert.deepEqual(resolveAtmospherePass({thickness:2,speed:7,profile:firstOne,atmosphericCapable:false}),{effectiveThickness:1,speedAfter:6,damage:7,armourApplies:false});
 assert.deepEqual(resolveAtmospherePass({thickness:2,speed:7,profile:ordinary,atmosphericCapable:true}),{effectiveThickness:2,speedAfter:5,damage:0,armourApplies:false});
});
test('asteroid and dust exposure calculate source damage before applying armour',()=>{
 assert.deepEqual(resolveAsteroidImpact({speed:8,roll:4,profile:firstOne}),{effectiveSpeed:6,damage:24,armourApplies:true,mode:'raking'});
 assert.equal(resolveDustPass({speed:11,profile:ordinary}).damage,5);assert.equal(resolveDustPass({speed:11,profile:firstOne}).damage,3);
 assert.equal(resolveDustPass({speed:16,profile:firstOne,smallCraft:true}).damage,1);
});
test('nebula applies all published effects; First Ones ignore its thruster and jinking penalties only',()=>{
 const input={thrusterPenalty:1,jinkingPenalty:1,fireControlBonus:3,fireControlPenalty:2,weaponDamageDice:[1,4,6],pulseHits:3,missileRange:25,defensiveIntercept:4,emWeapon:true};
 const result=resolveNebulaEffects(firstOne,{...input,firstOneWeapon:true});
 assert.deepEqual(result,{thrusterPenalty:0,jinkingPenalty:0,fireControlBonus:1,fireControlPenalty:4,weaponDamageDice:[0,3,5],pulseDamageLoss:3,missileRange:12,defensiveIntercept:3,electromagneticWeaponFunctions:true,ewAvailable:false});
 assert.equal(resolveNebulaEffects(ordinary,{...input,firstOneWeapon:false}).electromagneticWeaponFunctions,false);
});
test('meteor swarm charts, speed adjustments and dark-matter pings use First One resistance',()=>{
 assert.deepEqual(resolveMeteorSwarm({roll:16,size:'capital',speed:6,profile:firstOne}),{adjustedRoll:14,hits:1,damagePerHit:7,damageRoll:1,armourApplies:true,mode:'standard'});
 assert.equal(resolveMeteorSwarm({roll:14,size:'capital',speed:4,profile:ordinary}).hits,0);
 assert.deepEqual(resolveDarkMatterPing(firstOne,{sensorRating:2,jammerLikeBenefit:true}),{pingRange:20,revealRange:10,jammerBenefitsRemain:true});
});
