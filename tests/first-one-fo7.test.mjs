import test from 'node:test';
import assert from 'node:assert/strict';
import {validateSupplementaryCombatSetup,firstOneSupplementaryOptions,automaticBallisticCount,improvedDefensiveFire} from '../shared/first-one-supplementary.mjs';
import {enhancedSensorDefensiveEW} from '../shared/advanced-sensors.mjs';
const advanced={firstOne:{technology:true,capabilities:{advancedSensors:true,advancedDefensiveFire:true}}};
test('FO7 options are independently selected and restricted to the reviewed setup',()=>{
 const c=validateSupplementaryCombatSetup({enhancedShipDefence:true});
 assert.equal(c.enhancedShipDefence,true);
 assert.equal(c.enhancedFighterDefence,false);
 assert.equal(firstOneSupplementaryOptions().enhancedShipDefence,false);
 for(const ctx of [{privateFleets:true},{mode:'solo-test'},{environment:'hyperspace'},{terrainType:'nebula'},{hazards:[{}]},{planetCracker:true}])assert.throws(()=>validateSupplementaryCombatSetup({enhancedShipDefence:true},ctx),/requires public/);
 assert.throws(()=>validateSupplementaryCombatSetup({crossDimensionalSensors:true}),/Invalid/);
 assert.throws(()=>validateSupplementaryCombatSetup({enhancedFighterDefence:1}),/Invalid/);
});
test('FO7 advanced EW has independent ship and fighter policies and drops fractions',()=>{
 const a={attackerProfile:{},targetProfile:advanced,defensiveEW:5,enhancedShipDefence:true,enhancedFighterDefence:true};
 assert.equal(enhancedSensorDefensiveEW(a),7);
 assert.equal(enhancedSensorDefensiveEW({...a,attackerProfile:advanced}),5);
 assert.equal(enhancedSensorDefensiveEW({...a,attackerKind:'fighter-flight'}),5);
 assert.equal(enhancedSensorDefensiveEW({...a,attackerKind:'fighter-flight',attackerProfile:advanced}),0);
 assert.equal(enhancedSensorDefensiveEW({...a,attackerKind:'fighter-flight',enhancedFighterDefence:false}),0);
 assert.equal(enhancedSensorDefensiveEW({...a,targetProfile:{}}),5);
 assert.equal(enhancedSensorDefensiveEW({...a,enhancedShipDefence:false}),5);
});
test('automatic interceptions spend one eligible assignment per incoming projectile',()=>{
 const a={automaticIntercept:true},ordinary={base:-3};
 assert.equal(automaticBallisticCount(4,[a,ordinary]),1);
 assert.equal(automaticBallisticCount(1,[a,a]),1);
 assert.equal(automaticBallisticCount(3,[ordinary]),0);
 assert.throws(()=>automaticBallisticCount(0,[]));
});
test('advanced interception is capability based and explicit weapon origin governs',()=>{
 const options={automaticBallisticInterception:true,doubleYoungerRaceInterception:true};
 const args={defenderProfile:advanced,incomingWeapon:{category:'ballistic',technologyOrigin:'younger-race'},options};
 assert.equal(improvedDefensiveFire(args).automaticIntercept,true);
 assert.equal(improvedDefensiveFire({...args,defenderProfile:{faction:'Vorlon'}}).automaticIntercept,false);
 assert.equal(improvedDefensiveFire({...args,incomingWeapon:{category:'ballistic',technologyOrigin:'first-one'}}).automaticIntercept,false);
 assert.equal(improvedDefensiveFire({...args,incomingWeapon:{category:'particle',technologyOrigin:'younger-race'}}).ratingMultiplier,2);
});

import {hullProfile} from '../shared/hull-registry.mjs';
test('reviewed First One hulls receive optional interception with explicit weapon origin and opt-out',()=>{
 const hull=hullProfile('vorlon-battle-destroyer-v2-2e-sf');assert.ok(hull);
 const args={defenderProfile:hull,incomingWeapon:{category:'ballistic',technologyOrigin:'younger-race'},defensiveWeapon:{technologyOrigin:'first-one'},options:{automaticBallisticInterception:true,doubleYoungerRaceInterception:true}};
 assert.equal(improvedDefensiveFire(args).automaticIntercept,true);
 assert.equal(improvedDefensiveFire({...args,options:{}}).automaticIntercept,false);
 assert.equal(improvedDefensiveFire({...args,defensiveWeapon:{technologyOrigin:'younger-race'}}).automaticIntercept,false);
 assert.equal(improvedDefensiveFire({...args,incomingWeapon:{category:'ballistic',technologyOrigin:'hybrid'}}).automaticIntercept,false);
 assert.equal(improvedDefensiveFire({...args,defenderProfile:{...hull,firstOne:{...hull.firstOne,capabilities:{...hull.firstOne.capabilities,advancedDefensiveFire:false}}}}).automaticIntercept,false);
});
