import test from 'node:test';
import assert from 'node:assert/strict';
import {specialDriveRules,travellerTransition,travellerHyperspaceChoice,beginFullPhasing,phasingDamage,finishFullPhasing,beginHalfPhasing,halfPhasingCombat,finishHalfPhasing,phasingDocking,finishDockedPhasing,abductionRequirement,advanceAbduction} from '../shared/special-dimensional-drives.mjs';
const condition={driveBoxes:16,driveMarked:0,diffusers:[{id:'p',boxes:16,marked:0},{id:'s',boxes:16,marked:0}]};
test('Traveller may depart while firing, ignores damage risk but destroyed drive cancels; EDJD checks risk',()=>{
 assert.equal(specialDriveRules('traveller').departureFire,true);
 const args={boxes:16,marked:8,ready:true,powered:true};
 assert.equal(travellerTransition(args).outcome,'transition');
 assert.equal(travellerTransition({...args,marked:16}).outcome,'cancelled');
 assert.equal(travellerTransition({...args,type:'extra-dimensional',roll:40}).outcome,'destroyed');
 assert.equal(travellerTransition({...args,type:'extra-dimensional',roll:60}).outcome,'transition');
 assert.deepEqual(travellerHyperspaceChoice({singularityOutcome:'escape',allowedOutcomes:['escape','trapped']}),{ignoreEffects:true,singularityOutcome:'escape',damageImmune:true});
 assert.throws(()=>travellerHyperspaceChoice({singularityOutcome:'invented',allowedOutcomes:['escape']}),/published/);
});
test('full phasing deactivates departure weapons and any penetrating drive hit is fatal at adjustment',()=>{
 const args={condition,turn:2,phase:'jump_formation',ready:true,powered:true,direction:'out'};
 const s=beginFullPhasing(args);assert.equal(s.weaponsDeactivated,true);assert.equal(s.canFire,false);
 assert.equal(beginFullPhasing({...args,direction:'in'}).weaponsDeactivated,false);
 assert.equal(finishFullPhasing(phasingDamage(s,{turn:2,driveDamage:0}),{turn:2,phase:'adjust',condition}).outcome,'transition');
 assert.equal(finishFullPhasing(phasingDamage(s,{turn:2,driveDamage:1}),{turn:2,phase:'adjust',condition}).outcome,'destroyed');
 assert.throws(()=>beginFullPhasing({...args,condition:{...condition,diffusers:[{id:'p',boxes:16,marked:16}]}}),/unavailable/);
 assert.equal(beginFullPhasing({...args,condition:{...condition,driveMarked:4},roll:25}).destroyed,true);
 assert.throws(()=>finishFullPhasing(s,{turn:2,phase:'vortex_closure',condition}),/Adjust/);
});
test('half phasing consumes two entire intact bio thrusters and changes physical defence, fire and collision',()=>{
 const thrusters=[{id:'a',bio:true,boxes:8,marked:0,rating:3,spent:0},{id:'b',bio:true,boxes:8,marked:0,rating:3,spent:0}];
 const args={condition,turn:3,phase:'movement',thrusters,selected:['a','b']},s=beginHalfPhasing(args);
 assert.deepEqual(s.reserved,[{id:'a',thrust:3},{id:'b',thrust:3}]);
 assert.deepEqual(halfPhasingCombat(s,{turn:3,ballistic:true}),{defenceBonus:8,fireModifier:-10,ramAllowed:false,vortexDisruptorAllowed:false,hangarAllowed:false,fullTransitionAllowed:false});
 assert.equal(halfPhasingCombat(s,{turn:3,otherHalfPhased:true}).defenceBonus,4);
 assert.equal(halfPhasingCombat(s,{turn:3,otherHalfPhased:true}).ramAllowed,true);
 assert.throws(()=>beginHalfPhasing({...args,thrusters:[{...thrusters[0],spent:1},thrusters[1]]}),/unused/);
 assert.deepEqual(finishHalfPhasing(s,{turn:3,phase:'adjust',solidObject:true,dimension:'normal-space'}),{outcome:'destroyed',forcedDimension:'hyperspace'});
 assert.equal(finishHalfPhasing(phasingDamage(s,{turn:3,driveDamage:1}),{turn:3,phase:'adjust',dimension:'hyperspace'}).outcome,'destroyed');
});
test('docking requires matched movement over consecutive turns; both perish if phasing carrier overloads',()=>{
 const carrier={id:'a',size:3,phasingCapable:true,q:5,r:6,speed:2,facing:1,motionFacing:1},target={...carrier,id:'b',size:2,phasingCapable:false};
 const args={turn:1,phase:'movement',carrier,target},first=phasingDocking(args);
 assert.equal(first.ready,false);const next=phasingDocking({...args,turn:2,previous:first});assert.equal(next.ready,true);
 assert.equal(next.canFire,false);assert.equal(finishDockedPhasing(next,{outcome:'destroyed'}).damageBoth,true);
 assert.throws(()=>phasingDocking({...args,turn:3,previous:first}),/consecutive/);
 assert.throws(()=>phasingDocking({...args,target:{...target,speed:1}}),/match/);
});
test('EDJD abduction requires connected field, OEW superiority, paid consecutive progress, with Traveller assistance capped',()=>{
 const targets=[{id:'x',rammingFactor:80,advancedArmour:true}];assert.equal(abductionRequirement({targets}),16);
 const a={id:'a',type:'extra-dimensional',powerMultiples:2,connected:true,offensiveEW:5,defensiveEW:3,operational:true,destroyed:false},b={...a,id:'b',type:'traveller',powerMultiples:9};
 const args={turn:1,targets,contributors:[a,b],dimension:'hyperspace'},one=advanceAbduction(null,args);assert.equal(one.progress,5);
 assert.equal(advanceAbduction(null,{...args,contributors:[b]}).outcome,'cancelled');
 assert.equal(advanceAbduction(null,{...args,contributors:[{...a,offensiveEW:3}]}).outcome,'cancelled');
 const two=advanceAbduction(one,{...args,turn:2});assert.equal(two.progress,10);
 const gap=advanceAbduction(two,{...args,turn:4});assert.equal(gap.progress,5);
 const three=advanceAbduction(two,{...args,turn:3});const four=advanceAbduction(three,{...args,turn:4});assert.equal(four.outcome,'abducted');assert.equal(four.targetDamage,0);
});
