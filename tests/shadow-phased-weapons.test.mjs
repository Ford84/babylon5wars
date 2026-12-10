import test from 'node:test';
import assert from 'node:assert/strict';
import {isPhasingPulse,isMultiphasedCutter,phasingBypassesField,shieldFieldKind,eligiblePhasingShields,sharedShotCount} from '../shared/shadow-phased-weapons.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {independentGunCount,arrayBarrelCritical} from '../shared/independent-guns.mjs';
import {buildPulseDamage} from '../shared/advanced-fire-resolution.mjs';
import {rateReadiness} from '../shared/weapon-rate-of-fire.mjs';
import {conventionalInterception} from '../shared/interception-policy.mjs';
const ids=["heavy-phasing-pulse-cannon","medium-phasing-pulse-cannon","multiphased-cutter","light-multiphased-cutter"],h={"scs":{"systems":[{"id":"g","kind":"shield-generator"},{"id":"s","kind":"shield"},{"id":"em","kind":"shield","shieldTechnology":"electromagnetic"}]}},eq=(a,b)=>assert.deepEqual(a,b);
test("bypass younger gravitic defence",()=>{eq(phasingBypassesField(ids[0],'gravitic'),true);eq(eligiblePhasingShields(ids[0],h,[{id:'s',strength:3},{id:'em',strength:2}]),[{id:'em',strength:2}]);});
test("First One shields retain both effects",()=>eq(eligiblePhasingShields(ids[1],h,[{id:'s',strength:3}],true),[{id:'s',strength:3}]));
test("EM and unknown defences preserved",()=>{eq(phasingBypassesField(ids[0],'electromagnetic'),false);eq(shieldFieldKind(h,'fighter-em-shield'),'electromagnetic');eq(eligiblePhasingShields(ids[1],{},[{id:'unknown',strength:5}]),[{id:'unknown',strength:5}]);});
test("younger energy webs bypassed but not intercept or EW",()=>{for(const type of ['energy-web','particle-impeder','plasma-web']){eq(phasingBypassesField(ids[0],type),true);eq(phasingBypassesField(ids[1],type,true),false);}eq(phasingBypassesField(ids[0],'defensive-fire'),false);eq(phasingBypassesField(ids[0],'ew'),false);});
test("ordinary molecular weapons unaffected",()=>eq(eligiblePhasingShields('molecular-pulsar',h,[{id:'s',strength:3}]),[{id:'s',strength:3}]));
test("cutter shared shots and ordinary arrays",()=>{eq(sharedShotCount({id:ids[2]}),3);eq(sharedShotCount({id:ids[3]}),1);eq(sharedShotCount({id:'twin-array',behaviour:{independentGuns:2}}),2);});
test('source pulse stats, grouping, shields and cap',()=>{for(const [id,damage,turns] of [[ids[0],18,3],[ids[1],13,2]]){const w=weaponRecord(id);assert.equal(w.groupingRange,3);const result=buildPulseDamage({weapon:w,targetNumber:15,attackRoll:6,volleyRoll:4,shield:{id:'em',strength:2}});assert.equal(result.pulseCount,6);assert.equal(result.damage,6*(damage-2));assert.equal(rateReadiness({weapon:w,history:{lastFiredTurn:1,lastActivatedTurn:1},turn:turns}).ready,false);assert.equal(rateReadiness({weapon:w,history:{lastFiredTurn:1,lastActivatedTurn:1},turn:turns+1}).ready,true);}});
test('cutter shot slots do not create barrel criticals; ordinary interception degrades',()=>{const w=weaponRecord(ids[2]);assert.equal(independentGunCount(w),3);assert.equal(arrayBarrelCritical(w,25),false);assert.equal(w.firingOptions[0].shots,3);assert.equal(independentGunCount(weaponRecord(ids[3])),1);assert.equal(conventionalInterception([{gunId:'1',base:-2},{gunId:'2',base:-2},{gunId:'3',base:-2}]).total,-3);});

test('pulse source provenance differs on First One and hybrid platforms',()=>{const weapon=weaponRecord(ids[0]),args={weapon,targetNumber:12,attackRoll:10,volleyRoll:1};assert.equal(buildPulseDamage({...args,sourceProfile:{firstOne:{technology:true}}}).weaponOrigin,'first-one');assert.equal(buildPulseDamage({...args,sourceProfile:{hybridTechnology:true}}).weaponOrigin,'hybrid');assert.equal(buildPulseDamage({...args,sourceProfile:{}}).weaponOrigin,'younger-race');});
