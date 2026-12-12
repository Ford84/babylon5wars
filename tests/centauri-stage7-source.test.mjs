import test from 'node:test';
import assert from 'node:assert/strict';
import {CENTAURI_STAGE7_CANDIDATES as c,SELTAT_ID,LEEVAN_ID,stage7Candidate,STAGED_MASS_DRIVER} from '../shared/centauri-stage7-source.mjs';
import {shipMineDetectionPulse,craftMineDetectionPulse,effectiveMineSignature,mineDetectionContact,mineAttackLock,mineBaseDefence} from '../shared/minesweeping-rules.mjs';
import {massDriverTargetStatus,massDriverStructureDamage} from '../shared/mass-driver-rules.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {validateVariantCounts} from '../shared/variant-deployment.mjs';
test('three disabled source candidates preserve dates, points, cell totals, weapons and unknown arcs',()=>{
 assert.deepEqual(c.map(h=>[h.serviceYear,h.combatPoints,h.shipBoxes,h.ordinaryShuttleBoxes,h.minesweepingShuttleBoxes,h.weaponMounts.length]),[[2134,550,320,0,20,7],[1970,340,296,18,27,7],[2005,700,399,9,0,7]]);
 assert.equal(c.reduce((n,h)=>n+h.shipBoxes+h.ordinaryShuttleBoxes+h.minesweepingShuttleBoxes,0),1089);
 for(const h of c){assert.equal(h.registrationAllowed,false);assert.equal(h.automaticCombatReady,false);assert.equal(h.selectable,false);assert.equal(getBuiltinShip(h.id),null);assert.equal(h.source.sha256.length,64);
  for(const m of h.weaponMounts){if(m.weaponId==='mass-driver')assert.equal(m.arc,null);else{assert.ok(weaponRecord(m.weaponId));assert.ok(m.arc.coverageDegrees>0);assert.equal(m.arc.verified,false);}}
 }
 assert.deepEqual(c[2].forwardMassDriverHitCandidates,['weapon_1','weapon_2']);
 assert.deepEqual([STAGED_MASS_DRIVER.powerRequired,STAGED_MASS_DRIVER.damage,STAGED_MASS_DRIVER.armingTurns,STAGED_MASS_DRIVER.rangeHexesPerStep,STAGED_MASS_DRIVER.fireControl,STAGED_MASS_DRIVER.structureOnly,STAGED_MASS_DRIVER.interceptedWithoutDegradation],[9,'8d10+60',4,6,[2,null,null],true,true]);
});
test('both minesweepers count in the existing uncommon family including historical Navask refits',()=>{
 for(const id of [SELTAT_ID,LEEVAN_ID]){
  const h=stage7Candidate(id),parent=getBuiltinShip(h.variantOf);assert.ok(parent);
  assert.throws(()=>validateVariantCounts([{record:parent,count:1},{record:h,count:2}]),/Uncommon/);
  assert.equal(validateVariantCounts([{record:parent,count:2},{record:h,count:1}]),true);
 }
 const h=stage7Candidate(LEEVAN_ID),refit=getBuiltinShip(h.variantOf+'-2002');assert.ok(refit);
 assert.equal(validateVariantCounts([{record:refit,count:2},{record:h,count:1}]),true);
});
test('free detection EW cannot be spent on normal sensors; ordinary craft halve allocated offence and enhanced craft do not',()=>{
 for(const h of c.slice(0,2)){
  assert.deepEqual(shipMineDetectionPulse({allocatedEW:2,availableEW:h.sensorStrength,bonus:h.minesweeperBonus}),{pulse:2+h.minesweeperBonus,spentEW:2,remainingEW:h.sensorStrength-2});
  assert.equal(shipMineDetectionPulse({allocatedEW:0,availableEW:0,bonus:h.minesweeperBonus}).pulse,h.minesweeperBonus);
  assert.deepEqual(craftMineDetectionPulse({offensiveBonus:h.minesweepingShuttleProfile.offensiveBonus,allocatedOffence:3,enhanced:true}),{pulse:3,remainingOffence:1});
 }
 assert.equal(craftMineDetectionPulse({offensiveBonus:3,allocatedOffence:3}).pulse,1);
 assert.equal(craftMineDetectionPulse({offensiveBonus:7,allocatedOffence:7}).pulse,3);
 assert.throws(()=>shipMineDetectionPulse({allocatedEW:9,availableEW:8,bonus:4}));
 assert.throws(()=>craftMineDetectionPulse({offensiveBonus:3,allocatedOffence:3,enhanced:true}));
});
test('mine detection signature, terrain, visibility and specific lock',()=>{
 assert.equal(effectiveMineSignature({signature:3,obscuringTerrain:true}),5);
 assert.equal(effectiveMineSignature({signature:3,activeDEWSignature:1,active:true}),1);
 assert.equal(mineDetectionContact({pulse:6,range:5,signature:1}).detected,true);
 assert.equal(mineDetectionContact({pulse:6,range:5,signature:2}).detected,false);
 assert.equal(mineDetectionContact({pulse:10,range:3,signature:1}).generalLockBonus,6);
 assert.equal(mineBaseDefence(1),11);
 assert.deepEqual(mineAttackLock({visible:true,firstRevealedThisTurn:true,generalLockBonus:6}),{rangePenaltyMultiplier:2,hitBonus:6,identifyType:false});
 assert.throws(()=>mineAttackLock({visible:false}));
 assert.throws(()=>mineAttackLock({visible:true,firstRevealedThisTurn:true,specificEW:1}));
 assert.throws(()=>mineAttackLock({visible:true,specificEW:1,ship:false}));
 assert.deepEqual(mineAttackLock({visible:true,generalLockBonus:2,specificEW:1}),{rangePenaltyMultiplier:1,hitBonus:3,identifyType:true});
});
test('Mass Driver rejects mobile platforms, ordinary ships and unimplemented planetary targets',()=>{
 const eligible=opts=>massDriverTargetStatus({shooterSpeed:0,targetSpeed:0,targetHull:{class:'enormous'},...opts});
 assert.equal(eligible({}).allowed,true);assert.equal(eligible({shooterSpeed:1}).allowed,false);assert.equal(eligible({targetSpeed:1}).allowed,false);
 assert.equal(eligible({targetHull:{class:'capital'}}).allowed,false);assert.equal(eligible({targetHull:{class:'capital'},totalDerelict:true}).allowed,true);
 assert.equal(eligible({targetIsPlanet:true}).allowed,false);
});
test('Mass Driver damage is structure-only, armour ignored, overkill discarded, base megaboxes weighted',()=>{
 const hull={class:'enormous',scs:{systems:[{id:'forward_structure',kind:'structure',section:'forward',armour:8,boxes:5,verified:true},{id:'engine',kind:'engine',section:'primary',boxes:10,verified:true}]},sourceMechanics:[{id:'base-section-arcs',printedData:{sections:{forward:{},primary:{}}}},{id:'base-megabox-damage',printedData:{megaboxIdsBySystem:{forward_structure:['a','b','c','d','e']}}}]};
 assert.deepEqual(massDriverStructureDamage({hull,section:'forward',marked:10,damage:100}),{systemId:'forward_structure',marked:50,applied:40,armourPaid:0,discarded:60,destroyed:true});
 assert.throws(()=>massDriverStructureDamage({hull,section:'primary',marked:0,damage:100}));
});
