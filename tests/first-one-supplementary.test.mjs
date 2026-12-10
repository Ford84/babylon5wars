import test from 'node:test';
import assert from 'node:assert/strict';
import {FIRST_ONE_SUPPLEMENTARY_OPTIONS,firstOneSupplementaryOptions,improvedDefensiveFire,canScanDimension,jumpPointOriginVisible,driveAvoidsScatter,canFightAcrossDimensions,mayStartInHyperspaceReserve,mayDisengageToDimension} from '../shared/first-one-supplementary.mjs';
const profile={firstOne:{technology:true,capabilities:{advancedDefensiveFire:true,dimensionalCombat:true,advancedSensors:true}}};
const options={automaticBallisticInterception:true,doubleYoungerRaceInterception:true,crossDimensionalSensors:true,concealJumpPointOrigins:true,simultaneousDimensions:true,hyperspaceReserves:true,dimensionalDisengagement:true,advancedDriveNoScatter:true};
test('supplementary rule switches are independent, false by default and validated',()=>{
 assert.ok(FIRST_ONE_SUPPLEMENTARY_OPTIONS.length>=8);assert.equal(firstOneSupplementaryOptions().automaticBallisticInterception,false);
 assert.throws(()=>firstOneSupplementaryOptions({unknown:true}),RangeError);assert.throws(()=>firstOneSupplementaryOptions({hyperspaceReserves:1}),RangeError);
});
test('improved defensive fire applies only against non-First-One weapons and requires an eligible shot',()=>{
 assert.deepEqual(improvedDefensiveFire({defenderProfile:profile,incomingWeapon:{category:'ballistic'},options}),{origin:'younger-race',automaticIntercept:true,ratingMultiplier:2});
 assert.equal(improvedDefensiveFire({defenderProfile:profile,incomingWeapon:{technologyOrigin:'first-one',category:'ballistic'},options}).automaticIntercept,false);
 assert.equal(improvedDefensiveFire({defenderProfile:profile,incomingWeapon:{category:'ballistic'},eligibleShots:0,options}).automaticIntercept,false);
});
test('cross-dimensional scans require the option, capability and an established local',()=>{
 const args={sourceProfile:profile,options,targetDimension:'hyperspace',sourceDimension:'normal-space'};
 assert.equal(canScanDimension(args),false);assert.equal(canScanDimension({...args,friendlyPresent:true}),true);
});
test('jump origin concealment and advanced drive exceptions are configurable',()=>{
 assert.equal(jumpPointOriginVisible({observerProfile:{},creatorProfile:profile,options}),false);
 assert.equal(jumpPointOriginVisible({observerProfile:{advancedSensors:true},creatorProfile:profile,options}),true);
 assert.equal(driveAvoidsScatter('traveller',options),true);assert.equal(driveAvoidsScatter('standard',options),false);
});
test('dimensional combat, reserves and distant disengagement are separate switches',()=>{
 assert.equal(canFightAcrossDimensions(options),true);assert.equal(mayStartInHyperspaceReserve(options),true);
 assert.equal(mayDisengageToDimension({options,driveType:'extra-dimensional',sourceDimension:'normal-space',targetDimension:'pocket'}),true);
 assert.equal(mayDisengageToDimension({options,driveType:'standard',sourceDimension:'normal-space',targetDimension:'pocket'}),false);
});

test('normal/hyperspace scanning uses advanced sensors; additional dimensions require explicit capability',()=>{
 const sourceProfile={firstOne:{technology:true,capabilities:{advancedSensors:true}}},args={sourceProfile,options,sourceDimension:'normal-space',targetDimension:'hyperspace',friendlyPresent:true};
 assert.equal(canScanDimension(args),true);assert.equal(canScanDimension({...args,targetDimension:'pocket'}),false);
 assert.equal(jumpPointOriginVisible({observerProfile:sourceProfile,creatorProfile:sourceProfile,driveType:'advanced',options}),false);
});
