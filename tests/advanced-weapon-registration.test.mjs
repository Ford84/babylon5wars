import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponRecord,weaponBehaviour} from '../shared/weapon-catalog.mjs';
import {weaponTypeForRecord} from '../shared/weapon-types.mjs';
import {shipDamageDice} from '../shared/ship-damage-dice.mjs';
import {buildPulseDamage,advancedFireReadiness} from '../shared/advanced-fire-resolution.mjs';
const pulsar=weaponRecord('molecular-pulsar'),laser=weaponRecord('improved-neutron-laser');
test('reviewed molecular type uses normal armour and allows interception',()=>{
 assert.equal(weaponBehaviour(pulsar.id).armourMode,'normal');assert.equal(weaponTypeForRecord(pulsar).interceptable,true);assert.equal(weaponTypeForRecord(laser).interceptable,false);assert.deepEqual(pulsar.modes,['Pulse']);
});
test('registered cards use the common journal and pulse count calculation',()=>{
 for(const n of [1,2]){
  const sizes=[],d=shipDamageDice(pulsar,{mode:'Pulse',rateOfFireTurns:n},s=>{sizes.push(s);return 2;});
  assert.deepEqual(sizes,[n===1?3:5]);assert.deepEqual(d,{volleyRoll:2,damageDice:[2]});
  const r=buildPulseDamage({weapon:pulsar,rateOfFireTurns:n,targetNumber:12,attackRoll:6,volleyRoll:d.volleyRoll});
  assert.equal(r.pulseCount,n===1?2:4);
 }
});
test('normal laser fire cannot bypass active beam, offline state or cooldown',()=>{
 const t={weaponReadiness:{laser:{1:{lastFiredTurn:0,lastActivatedTurn:1}}},advancedSystems:{sustained:{laser:{turn:4,online:false,cooldownTurn:4}}}};
 const args={weapon:laser,trial:t,mountId:'laser',turn:4,order:{mode:'Raking'}};
 assert.equal(advancedFireReadiness(args).ready,false);
 t.advancedSystems.sustained.laser={turn:4,online:true,active:{targetId:'b'}};
 assert.equal(advancedFireReadiness(args).ready,false);
 t.advancedSystems.sustained.laser={turn:4,online:true};
 assert.equal(advancedFireReadiness(args).ready,true);
});
