import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {damageSystemCandidates} from '../shared/vorchan-damage.mjs';
import {fixedSystemPower,advancedSystemConfig,initialiseAdvancedState} from '../shared/advanced-ship-state.mjs';
import {validateElint,elintAttackEffects} from '../shared/elint.mjs';
import {prepareAdvancedWeapon} from '../shared/advanced-weapon-profiles.mjs';
import {shipDamageDice} from '../shared/ship-damage-dice.mjs';
const ids=['minbari-letann-v2-2e-sf2','minbari-shantavi-v2-2e-sf','minbari-morshin-v2-2e-sf','minbari-leshath-v2-2e-sf','minbari-tigara-v2-2e-sf'];
for(const id of ids)test(id+' imported physical hit charts and shared power/weapon modules resolve',()=>{
 const h=hullProfile(id);assert.ok(h);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);
 const power=fixedSystemPower(h);for(const m of h.weaponMounts)assert.equal(power[m.id],h.weapons.find(w=>w.id===m.weaponId).powerRequired,m.id);
 for(const [section,chart] of Object.entries(h.hitCharts))for(const [a,b,token] of chart){
  if(token==='primary')continue;
  const choices=damageSystemCandidates(token,section,h.id);assert.ok(choices.length,section+' '+token);
  for(const choice of choices)assert.ok(h.scs.systems.some(s=>s.id===choice&&s.section===section),choice);
 }
 assert.ok(initialiseAdvancedState(h));assert.equal(advancedSystemConfig(h).flyerCapacity,2);
});
for(const id of [ids[0],ids[3]])test(id+' provides actual ELINT loans using its registered hull ID',()=>{
 const a={id:'a',owner_id:'p1',q:0,r:0,public_state:{libraryId:'minbari-tinashi-v3-2e-sf'},ewAllocation:{defensive:0,offensive:{b:2}}};
 const b={id:'b',owner_id:'p2',q:3,r:0,public_state:{libraryId:'centauri-vorchan-v3-2e-sf'},ewAllocation:{defensive:0,offensive:{a:2}}};
 const scout={id:'scout',owner_id:'p1',q:1,r:0,public_state:{libraryId:id},ewAllocation:{defensive:0,offensive:{a:1,b:6}}};
 const units=[a,b,scout];assert.equal(hullProfile(id).elint,true);assert.equal(elintAttackEffects({shooter:a,target:b,units,baseDefence:12}).offensive,3);
 const result=validateElint({ship:scout,units,offensive:{b:2},elint:{defensive:{a:2},disruption:{b:3}}});assert.deepEqual(result.defensive,{a:2});assert.deepEqual(result.disruption,{b:3});
 scout.q=40;assert.equal(elintAttackEffects({shooter:a,target:b,units,baseDefence:12}).offensive,0);
});
test('Shantavi uses registered improved laser and variable-rate molecular pulsar cards',()=>{
 const h=hullProfile(ids[1]),laser=h.weapons.find(w=>w.id==='improved-neutron-laser'),pulse=h.weapons.find(w=>w.id==='molecular-pulsar');
 assert.equal(laser.mounts,3);assert.equal(laser.damage,'4d10+18');assert.equal(prepareAdvancedWeapon(laser).sustained.maxTurns,3);
 assert.deepEqual(shipDamageDice(laser,{mode:'Raking'},()=>5),{damageDice:[5,5,5,5]});
 assert.equal(pulse.mounts,2);assert.deepEqual(pulse.firingOptions.map(o=>o.turns),[2,1]);
 assert.deepEqual(shipDamageDice(pulse,{mode:'Pulse',rateOfFireTurns:2},()=>3),{volleyRoll:3,damageDice:[3]});
 assert.deepEqual(shipDamageDice(pulse,{mode:'Pulse',rateOfFireTurns:1},()=>2),{volleyRoll:2,damageDice:[2]});
});

import {fleetDeploymentLimits,fleetEntryPoints} from '../shared/fleet-setup.mjs';
import {NIAL_FLIGHT_DATA} from '../shared/fighter-catalog.mjs';
test('new Minbari hulls enforce original limited and rare deployment rules',()=>{
 const members=[{user_id:'p1'},{user_id:'p2'}],tinashi='minbari-tinashi-v3-2e-sf',sharlin='minbari-sharlin-v3-2e-sf',fleet=list=>[...list.map(catalogId=>({ownerId:'p1',catalogId})),{ownerId:'p2',catalogId:sharlin}];
 assert.equal(fleetDeploymentLimits(fleet([ids[3],...Array(9).fill(sharlin)]),members),true);
 assert.throws(()=>fleetDeploymentLimits(fleet([ids[3],ids[3],...Array(8).fill(sharlin)]),members),/Limited Deployment/);
 assert.equal(fleetDeploymentLimits(fleet([ids[2],sharlin,sharlin]),members),true);
 assert.throws(()=>fleetDeploymentLimits(fleet([ids[2],ids[2],sharlin]),members),/Limited Deployment/);
 assert.equal(fleetDeploymentLimits(fleet([ids[0],...Array(8).fill(tinashi)]),members),true);
 assert.throws(()=>fleetDeploymentLimits(fleet([ids[0],ids[1],...Array(7).fill(tinashi)]),members),/Rare variant/);
 assert.equal(fleetEntryPoints({catalogId:ids[2],fighterFlights:{[NIAL_FLIGHT_DATA.id]:8},combatFlyers:2}),650+48*106+140);
});
