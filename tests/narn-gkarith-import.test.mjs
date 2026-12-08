import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
import {queuePulsarAttack,advancePulsarAttack} from '../shared/pulsar-mine-battle.mjs';
import {pulsarOpportunity,resolvePulsarOpportunity} from '../shared/narn-mine-rules.mjs';
const ids=['narn-gkarith-v2-2e-sf','narn-gsten-v2-2e-sf'];
test('GKarith and GSten retain original systems, weapon mounts, fighter complements and variant hit tables',()=>{
 const hs=ids.map(hullProfile);assert.ok(hs.every(Boolean));assert.deepEqual(hs.map(h=>h.combatPoints),[500,575]);assert.deepEqual(hs.map(h=>h.damageDiagram.totalBoxes),[502,500]);assert.deepEqual(hs.map(h=>h.extraPower),[0,2]);
 for(const h of hs){
  assert.ok(h.selectable&&h.automaticCombatReady);assert.equal(h.activationEvidence.approvalMode,'source-reviewed');assert.ok(validateShipRecord(h).valid);
  assert.equal(h.class,'capital');assert.equal(h.rammingFactor,270);assert.equal(h.jumpDelay,20);assert.equal(h.initiativeBonus,1);
  assert.equal(h.scs.systems.length,28);assert.equal(h.weaponMounts.length,10);assert.equal(h.hangar.fighters,6);assert.equal(h.hangarRate,6);assert.deepEqual(fighterOptionsForCarrier(h).map(f=>f.id),['narn-gorith-v2-2e-sf','narn-frazi-v3-2e-sf','narn-tarza-v2-2e-sf']);
  assert.equal(h.scs.systems.find(s=>s.id==='forward_structure').boxes,54);
  assert.equal(h.scs.systems.find(s=>s.id==='port_structure').boxes,56);
  assert.ok(h.smallCraftDamageTracks.ordinaryShuttles.every(t=>t.length===8));
 }
 assert.equal(hs[1].variantOf,ids[0]);assert.equal(hs[1].deployment,'Rare');
 assert.deepEqual(hs[0].weaponMounts.map(m=>m.weaponId),[...Array(2).fill('pulsar-mine'),...Array(4).fill('medium-pulse-cannon'),...Array(4).fill('light-pulse-cannon')]);
 assert.deepEqual(hs[1].weaponMounts.map(m=>m.weaponId),['heavy-pulse-cannon',...Array(4).fill('medium-pulse-cannon'),...Array(5).fill('light-pulse-cannon')]);
 const w=weaponRecord('pulsar-mine');assert.equal(w.verification.registeredForShipFire,false);assert.equal(w.verification.registeredForCraftMovement,true);
 assert.equal(w.powerRequired,4);assert.equal(w.maximumRange,2);assert.equal(w.maxTargetsPerTurn,18);
});
test('actual imported GKarith independently fires both powered Pulsar Mines in enemy craft movement only',()=>{
 const ship={id:'s',owner_id:'a',q:0,r:0,facing:1,private_state:{trial:{libraryId:ids[0],condition:newCondition(ids[0]),powerAllocation:{turn:1,deactivated:[],reactorShutdown:false}}}};
 const f={...newSentriFlight(),id:'f',owner_id:'b',kind:'fighter-flight',status:'deployed',q:1,r:0,facing:4};
 const s={phase:'movement',turn:1,ships:[ship],fighterFlights:[f],journal:[]};
 assert.ok(queuePulsarAttack(s,f));
 for(let i=0;s.pulsarPending&&i<30;i++){
  const p=s.pulsarPending;
  advancePulsarAttack(s,p.actorId,{type:'pulsar-action',id:p.id,stage:p.stage,...(p.choices.length?{value:p.choices[0]}:{})},()=>20);
 }
 assert.equal(s.pulsarPending,null);assert.equal(Object.keys(s.pulsarLedgers).length,2);
 assert.ok(Object.values(s.pulsarLedgers).every(x=>x.engaged===6));
 assert.equal(queuePulsarAttack(s,f),false);assert.ok(f.fighters.every(x=>x.damage===0));
 s.turn=2;ship.private_state.trial.powerAllocation.deactivated=['w_01','w_02'];assert.equal(queuePulsarAttack(s,f),false);
});
test('Pulsar Mine flight fractions match the printed official fighter chart',()=>{
 const o=pulsarOpportunity({source:{id:'s',owner_id:'a',q:0,r:0},target:{id:'f',owner_id:'b',kind:'fighter-flight',status:'deployed',q:1,r:0},mountId:'w_01',turn:1,activeSlots:[1,2,3,4,5,6],stage:'craft-movement',powered:true});
 for(const [roll,hits] of [[4,6],[5,5],[7,4],[9,3],[11,3],[12,2],[14,1],[16,0]])assert.equal(resolvePulsarOpportunity({opportunity:o,selectedSlots:o.slots,defence:7,die:()=>roll}).hits,hits);
});
