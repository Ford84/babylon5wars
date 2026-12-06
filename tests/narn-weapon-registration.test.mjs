import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPON_CATALOG,STAGED_WEAPON_CATALOG,weaponRecord,fighterWeapon} from '../shared/weapon-catalog.mjs';
import {prepareAdvancedWeapon} from '../shared/advanced-weapon-profiles.mjs';
import {buildPulseDamage,advancedFireReadiness} from '../shared/advanced-fire-resolution.mjs';
import {shipDamageDice} from '../shared/ship-damage-dice.mjs';
import {weaponDamageRangeModifier} from '../shared/weapon-damage-range.mjs';
import {weaponRangePenalty} from '../shared/weapon-targeting.mjs';
import {rateReadiness} from '../shared/weapon-rate-of-fire.mjs';
import {rollFighterWeaponDamage} from '../shared/fighter-weapons.mjs';
test('Narn pulse profiles use shared count, grouping, damage and cap',()=>{
 for(const [id,damage,turns] of [['light-pulse-cannon',8,1],['medium-pulse-cannon',10,2],['heavy-pulse-cannon',15,3]]){
  const w=weaponRecord(id),p=prepareAdvancedWeapon(w).pulse;
  assert.equal(w.verification.registeredForShipFire,true);
  assert.equal(p.damage,damage);assert.equal(p.maximum,6);assert.equal(p.grouping,4);
  assert.deepEqual(shipDamageDice(w,{mode:'Pulse',rateOfFireTurns:turns},s=>{assert.equal(s,5);return 5;}),{volleyRoll:5,damageDice:[5]});
  const r=buildPulseDamage({weapon:w,rateOfFireTurns:turns,targetNumber:16,attackRoll:4,volleyRoll:5});
  assert.equal(r.pulseCount,6);assert.equal(r.raw,6*damage);
 }
});
test('Narn plasma uses shared half armour, independent range steps and charge',()=>{
 for(const [id,turns] of [['light-plasma-cannon',2],['heavy-plasma-cannon',3]]){
  const w=weaponRecord(id);assert.equal(w.behaviour.armourMode,'half');
  assert.equal(weaponDamageRangeModifier(5,w.firingOptions[0].damageDice),-3);
  assert.equal(rateReadiness({weapon:w,history:{lastFiredTurn:1,lastActivatedTurn:1},turn:1+turns}).ready,true);
 }
 const w=weaponRecord('heavy-plasma-cannon');
 assert.equal(weaponRangePenalty({range:4,penaltyPerStep:w.rangePenaltyPerHex,hexesPerStep:w.rangeHexesPerStep}),-4);
});
test('laser and fighter cards are separate and Mag Gun remains staged',()=>{
 const laser=weaponRecord('heavy-laser-cannon');assert.ok(prepareAdvancedWeapon(laser).sustained);
 assert.equal(laser.behaviour.rakingVolleySize,10);
 assert.equal(weaponRecord('medium-laser-cannon').behaviour.rakingVolleySize,10);
 const frazi=fighterWeapon('paired-particle-gun',2,true),gorith=fighterWeapon('fighter-light-particle-beam',2,true);
 assert.equal(frazi.guns,2);assert.equal(frazi.linked,true);
 assert.equal(rollFighterWeaponDamage(frazi,()=>6),11);assert.equal(rollFighterWeaponDamage(gorith,()=>6),9);
 assert.equal(Object.hasOwn(WEAPON_CATALOG,'mag-gun'),false);
 assert.equal(STAGED_WEAPON_CATALOG['mag-gun'].verification.readyForCombat,false);
});
