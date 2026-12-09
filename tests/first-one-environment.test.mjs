import test from 'node:test';
import assert from 'node:assert/strict';
import {atmosphereThickness,gravitySourceStrength,asteroidDamageSpeed,dustDamage,nebulaPenalties,meteorEffectRoll,electromagneticStormEffects,darkMatterPing} from '../shared/first-one-environment.mjs';
const profile={firstOne:{technology:true,capabilities:{environmentalResistance:true}}};
test('First One atmospheric and gravity resistance each reduce source strength by one',()=>{
 assert.equal(atmosphereThickness(2,profile),1);assert.equal(atmosphereThickness(0,profile),0);
 assert.equal(gravitySourceStrength(3,profile),2);assert.equal(gravitySourceStrength(0,profile),0);
});
test('asteroid, dust, nebula and meteor effects use their printed modifiers',()=>{
 assert.equal(asteroidDamageSpeed(11,profile),9);assert.equal(dustDamage(5.5,profile),4);
 assert.deepEqual(nebulaPenalties({thrusters:2,jinking:1},profile),{thrusters:0,jinking:0});
 assert.equal(meteorEffectRoll(12,profile,{otherModifiers:1}),11);
});
test('electromagnetic storms subtract one and suppress their power loss and generated attacks',()=>{
 assert.deepEqual(electromagneticStormEffects(profile,{effectRoll:9,powerLoss:2,attacks:[{id:'storm-hit'}]}),{effectRoll:8,powerLoss:0,attacks:[],stormImmune:true});
});
test('dark matter doubles ping range but not reveal range or jammer-like protection',()=>{
 assert.deepEqual(darkMatterPing(profile,{sensorRating:2,jammerLikeBenefit:true}),{pingRange:20,revealRange:10,jammerBenefitsRemain:true});
});
