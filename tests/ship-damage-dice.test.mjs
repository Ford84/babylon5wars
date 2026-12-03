import test from 'node:test';
import assert from 'node:assert/strict';
import {STAGED_WEAPON_CATALOG,WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {shipDamageDice,requiresGuidedShipDamage} from '../shared/ship-damage-dice.mjs';
const pulsar=STAGED_WEAPON_CATALOG['molecular-pulsar'],laser=STAGED_WEAPON_CATALOG['improved-neutron-laser'];
test('pulse counts use a single d3 or d5 with a replayable journal',()=>{
 for(const n of [1,2]){const calls=[];const d=shipDamageDice(pulsar,{mode:'Pulse',rateOfFireTurns:n},s=>{calls.push(s);return 2;});assert.deepEqual(calls,[n===1?3:5]);assert.deepEqual(d,{volleyRoll:2,damageDice:[2]});}
});
test('conventional and sustained damage use the printed dice',()=>{
 const calls=[];assert.deepEqual(shipDamageDice(laser,{mode:'Sustained'},s=>{calls.push(s);return 5;}).damageDice,[5,5,5,5]);assert.deepEqual(calls,[10,10,10,10]);
 assert.deepEqual(shipDamageDice(WEAPON_CATALOG['plasma-accelerator'],{mode:'Standard',chargeTurns:2},()=>6).damageDice,[6,6]);
});
test('invalid pulse journal fails closed',()=>{assert.throws(()=>shipDamageDice(pulsar,{mode:'Pulse',rateOfFireTurns:3},()=>1));assert.throws(()=>shipDamageDice(pulsar,{mode:'Pulse',rateOfFireTurns:1},()=>4));});
test('advanced and legacy multi-location fire must use guided journal',()=>{for(const mode of ['Pulse','Sustained','Piercing','Raking'])assert.equal(requiresGuidedShipDamage({mode}),true);assert.equal(requiresGuidedShipDamage({mode:'Standard'}),false);});
