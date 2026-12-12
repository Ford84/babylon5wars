import test from 'node:test';import assert from 'node:assert/strict';
import {CENTAURI_STAGE4_CANDIDATES as candidates} from '../shared/centauri-stage4-source.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {createBattle} from '../shared/automated-battle.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {unreliableTurnEffects,offensiveMisfire} from '../shared/unreliable-systems.mjs';
import {criticalChecksForShip} from '../shared/ship-condition.mjs';
const ids=candidates.map(h=>h.id),registered=ids.filter(id=>getBuiltinShip(id)?.selectable);
test('Phase 9E registration is atomic and exact',()=>{
 assert.ok(registered.length===0||registered.length===3);
 if(process.env.PHASE9E_REQUIRE_REGISTERED==='1')assert.equal(registered.length,3);
 for(const h of candidates){if(!registered.includes(h.id))continue;const live=getBuiltinShip(h.id);
  assert.equal(live.automaticCombatReady,true);assert.equal(live.source.sha256,h.source.sha256);assert.equal(live.combatPoints,h.combatPoints);assert.deepEqual(live.traits,h.traitsPrinted);assert.equal(live.serviceYear,h.serviceYear);assert.equal(live.scs.systems.reduce((n,x)=>n+x.boxes,0),h.shipBoxes);assert.equal(live.smallCraftDamageTracks.ordinaryShuttles.flat().length,h.shuttleBoxes);assert.equal(live.hangar.shuttleThrust,4);assert.equal(live.hangar.shuttleDamageBoxes,10);assert.deepEqual(live.hangar.shuttleDefence,[8,10]);assert.equal(live.hangarRate,h.hangarRateCandidate);
  assert.deepEqual(Object.fromEntries(live.weapons.map(x=>[x.id,x.mounts])),h.weaponCounts);
 }
});
test('actual registered upgraded ships apply only their printed malfunction traits on setup',{skip:registered.length===0},()=>{
 for(const [i,h] of candidates.entries()){
  const hull=hullProfile(h.id),opponent='centauri-vorchan-v3-2e-sf',calls=[];
  const row=(id,owner,lib,q,r,facing)=>({id,owner_id:owner,label:hullProfile(lib).name,q,r,facing,speed:0,private_state:{trial:{libraryId:lib,shipDataRevision:hullProfile(lib).dataRevision,fighterFlights:{}}}});
  const state=createBattle([row('a','p1',h.id,5,10,1),row('b','p2',opponent,8,10,4)],[{user_id:'p1'},{user_id:'p2'}],'standard',{initialDie:(n,c)=>{calls.push([n,c.label,c.systemId]);return n===6?6:10;}});
  const t=state.ships[0].private_state.trial,d=t.condition.damage;
  assert.equal(d.ablatedArmourRolls?.length??0,i===0?hull.scs.systems.length:0);
  assert.equal(d.preExistingDamageRolls?.length??0,i===1?hull.scs.systems.filter(x=>!['command','sensor','engine','reactor','hangar'].includes(x.kind)).length:0);
  assert.deepEqual(t.unreliableTurn?.results.map(x=>x.trait)??[],i===0?['communications-problems','sensor-fluctuations']:i===2?['engine-fluctuations']:[]);
  assert.deepEqual(criticalChecksForShip(t,1),[]);
  assert.equal(offensiveMisfire(hull,{role:'offensive',mountId:'weapon_1'},()=>1).misfired,i===1);
  assert.equal(unreliableTurnEffects(t,2).engineLoss,0);
 }
});
