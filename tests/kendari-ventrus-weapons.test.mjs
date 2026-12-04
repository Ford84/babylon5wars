import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPON_CATALOG,STAGED_WEAPON_CATALOG,weaponRecord,shipWeapon} from '../shared/weapon-catalog.mjs';
import {weaponTypeForRecord} from '../shared/weapon-types.mjs';
import {shipDamageDice} from '../shared/ship-damage-dice.mjs';
import {rateReadiness} from '../shared/weapon-rate-of-fire.mjs';
import {weaponRangePenalty} from '../shared/weapon-targeting.mjs';
const fixtures=[['particle-projector',1,2,1,4,-1,1,[2,2,1],-2,'Standard'],['light-particle-beam',1,1,1,4,-2,1,[3,3,3],-2,'Standard'],['tactical-laser',4,2,2,8,-1,2,[2,1,-5],null,'Raking'],['assault-laser',4,2,3,4,-1,3,[3,3,-4],null,'Raking']];
for(const [id,power,turns,count,bonus,penalty,step,fc,intercept,mode] of fixtures)test(id+' matches printed SCS and common firing primitives',()=>{
 const w=weaponRecord(id);assert.equal(w.powerRequired,power);assert.equal(w.armingTurns,turns);assert.equal(w.rangePenaltyPerHex,penalty);assert.equal(w.rangeHexesPerStep,step);assert.deepEqual(w.fireControl,fc);assert.equal(w.intercept,intercept);assert.deepEqual(w.modes,[mode]);assert.deepEqual(w.firingOptions,[{turns,shots:1,damageDice:{count,sides:10,bonus,perHex:0}}]);
 assert.equal(weaponRangePenalty({range:step+1,penaltyPerStep:penalty,hexesPerStep:step}),penalty*2);
 assert.deepEqual(shipDamageDice(w,{mode},()=>5).damageDice,Array(count).fill(5));
 assert.equal(rateReadiness({weapon:w,history:{lastFiredTurn:1,lastActivatedTurn:1},turn:1+turns}).ready,true);
 if(turns>1)assert.equal(rateReadiness({weapon:w,history:{lastFiredTurn:1,lastActivatedTurn:1},turn:turns}).ready,false);
 assert.equal(weaponTypeForRecord(w).interceptable,mode!=='Raking');if(mode==='Raking')assert.equal(w.behaviour.rakingVolleySize,10);
 assert.equal(shipWeapon(id,2).mounts,2);assert.equal(w.verification.sourceReviewed,true);assert.equal(w.verification.readyForCombat,false);
});
test('Medium Plasma Cannon and Sentinel registered',()=>{
 const s=STAGED_WEAPON_CATALOG['sentinel-point-defence'],p=weaponRecord('medium-plasma-cannon');
 assert.equal(s.intercept,-3);assert.equal(s.powerRequired,1);assert.equal(s.specialRules.offensiveFire,false);assert.equal(s.specialRules.combineWithOtherSentinels,false);assert.equal(s.specialRules.protectFriendlyUnits,true);assert.equal(s.damage,null);
 assert.equal(Object.hasOwn(WEAPON_CATALOG,s.id),true);assert.equal(shipWeapon(s.id,1).mounts,1);assert.equal(weaponRecord(s.id).verification.mechanicsImplemented,true);assert.throws(()=>shipDamageDice(s,{mode:'Defensive'},()=>5),/Missing conventional damage/);
 assert.equal(p.powerRequired,3);assert.equal(p.armingTurns,3);assert.deepEqual(p.fireControl,[3,1,-5]);assert.deepEqual(p.firingOptions[0].damageDice,{count:3,sides:10,bonus:4,perHex:-1,rangeHexesPerStep:2,rangeRounding:'ceil'});assert.equal(p.verification.mechanicsImplemented,true);assert.equal(shipWeapon(p.id,1).mounts,1);
});
