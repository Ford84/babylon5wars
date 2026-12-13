import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponRecord,shipWeapon,STAGED_WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {weaponTypeForRecord} from '../shared/weapon-types.mjs';
import {prepareWeapon} from '../shared/weapon-validation.mjs';
import {shipDamageDice} from '../shared/ship-damage-dice.mjs';
import {weaponRangePenalty,targetFireControlIndex} from '../shared/weapon-targeting.mjs';
import {rateReadiness} from '../shared/weapon-rate-of-fire.mjs';
import {applyWeaponCriticalEffects} from '../shared/vorchan-criticals.mjs';
// Independent fixtures transcribed from the printed source cards and power diamonds.
const cases=[
 ['imperial-laser','Laser','Raking',5,4,4,8,3,[3,2,-5],null],
 ['heavy-particle-beam','Particle','Standard',2,1,2,6,1,[4,3,2],-2],
 // Phase 9F independent rereading of Cestus, Dux and Liuli power diamonds: 5, not the earlier 2.
 ['light-particle-cannon','Particle','Raking',5,2,2,8,1,[4,2,0],-2]
];
for(const [id,type,mode,power,turns,count,bonus,step,fc,intercept] of cases)test(id+' printed card and executable shared mechanics',()=>{
 const w=weaponRecord(id),d={count,sides:10,bonus,perHex:0};
 assert.equal(w.class,type);assert.deepEqual(w.modes,[mode]);assert.equal(w.powerRequired,power);assert.equal(w.armingTurns,turns);
 assert.equal(w.maximumRange,null);assert.equal(w.rangePenaltyPerHex,-1);assert.equal(w.rangeHexesPerStep,step);
 assert.deepEqual(w.fireControl,fc);assert.equal(w.intercept,intercept);assert.equal(w.behaviour.armourMode,'normal');
 assert.deepEqual(w.firingOptions,[{turns,shots:1,damageDice:d}]);
 assert.equal(w.verification.sourceReviewed,true);assert.equal(w.verification.registeredForShipFire,true);
 assert.match(w.source.sha256,/^[a-f0-9]{64}$/);assert.equal(w.source.page,1);
 assert.deepEqual(STAGED_WEAPON_CATALOG[id].firingOptions,w.firingOptions);
 assert.equal(weaponTypeForRecord(w).interceptable,type==='Particle');
 if(mode==='Raking')assert.equal(w.behaviour.rakingVolleySize,10);
 assert.equal(shipWeapon(id,2).mounts,2);
 for(const [range,expected] of [[0,0],[1,-1],[step,-1],[step+1,-2],[2*step,-2],[2*step+1,-3]])assert.equal(weaponRangePenalty({range,penaltyPerStep:w.rangePenaltyPerHex,hexesPerStep:step}),expected);
 assert.deepEqual(['capital','medium','fighter'].map(c=>w.fireControl[targetFireControlIndex(c)]),fc);
 const dice=shipDamageDice(w,{mode},s=>{assert.equal(s,10);return 5;}).damageDice;
 assert.deepEqual(dice,Array(count).fill(5));assert.equal(dice.reduce((a,b)=>a+b,0)+bonus,5*count+bonus);
 const history={lastFiredTurn:1,lastActivatedTurn:1};
 assert.equal(rateReadiness({weapon:w,history,turn:turns}).ready,false);
 assert.equal(rateReadiness({weapon:w,history,turn:1+turns}).ready,true);
 assert.equal(rateReadiness({weapon:w,history:{lastFiredTurn:1,lastActivatedTurn:2+turns},turn:1+turns}).ready,false);
 assert.deepEqual(applyWeaponCriticalEffects({rangePenaltyPerHex:-1,damageDice:dice,criticalEffects:['range_penalty_worsened','damage_minus_2_per_die_minimum_1']}),{rangePenaltyPerHex:-2,damageDice:Array(count).fill(3)});
 const input={id:'test-'+id,name:w.name,class:type,modes:[mode],powerRequired:power,maximumRange:null,rangePenaltyPerHex:-1,rangeHexesPerStep:step,fireControl:fc,intercept,armingTurns:turns,firingOptions:w.firingOptions,behaviours:[],source:{publication:w.source.publication,reference:w.source.reference}};
 const validated=prepareWeapon(input);assert.deepEqual(validated.firingOptions,w.firingOptions);
 assert.equal(validated.verification.readyForCombat,false);
});
