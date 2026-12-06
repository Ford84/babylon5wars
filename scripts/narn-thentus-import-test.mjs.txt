import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {vorchanHitToken,initialVorchanDamage,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {replayBurstBeamHit} from '../shared/burst-beam-resolution.mjs';
import {advancedTurnPlan} from '../shared/advanced-movement.mjs';
const ids=['narn-thentus-v2-2e-sf','narn-heavy-thentus-v2-2e-sf2'];
test('Thentus family source records preserve agility and shared primary structure',()=>{
 const hs=ids.map(hullProfile);assert.ok(hs.every(Boolean));assert.deepEqual(hs.map(h=>h.combatPoints),[425,500]);
 for(const h of hs){
  assert.ok(h.selectable&&h.automaticCombatReady);assert.equal(h.activationEvidence.approvalMode,'source-reviewed');assert.ok(validateShipRecord(h).valid);
  assert.equal(h.class,'medium');assert.equal(h.agile,true);assert.equal(h.initiativeBonus,13);assert.equal(h.rammingFactor,70);assert.equal(h.hangar.fighters,0);assert.equal(h.hangarRate,2);
  assert.equal(h.damageDiagram.totalBoxes,222);assert.equal(h.scs.systems.length,18);assert.equal(h.weaponMounts.length,8);
  assert.equal(h.scs.systems.filter(s=>s.kind==='structure').length,1);assert.equal(h.scs.systems.find(s=>s.id==='primary_structure').boxes,60);
  for(const incoming of ['forward','aft']){
   assert.deepEqual(vorchanHitToken({incoming,locationRoll:15,libraryId:h.id}).candidates,['primary_structure']);
   const r=applyVorchanStandardVolley({state:initialVorchanDamage(h.id),damage:10,incoming,locationRoll:15});assert.equal(r.state.tracks.primary_structure.marked,6);
  }
  assert.equal(h.turnCost[11],6);assert.equal(h.turnDelay[11],4);assert.ok(h.smallCraftDamageTracks.ordinaryShuttles.every(t=>t.length===8));
  assert.deepEqual(h.weaponMounts.map(m=>m.weaponId),['medium-laser-cannon','medium-laser-cannon',...Array(2).fill(h.id===ids[0]?'burst-beam':'medium-pulse-cannon'),...Array(4).fill('twin-array')]);
 }
 assert.equal(hs[1].variantOf,ids[0]);assert.equal(hs[1].deployment,'Uncommon');
 assert.equal(weaponRecord('burst-beam').verification.registeredForShipFire,true);
 assert.deepEqual(weaponRecord('burst-beam').modes,['Special']);
});
test('Burst Beam can replay an actual imported Thentus structure hit without physical damage',()=>{
 const id=ids[0],source={id:'a',owner_id:'p1',q:1,r:-1,facing:3},target={id:'b',owner_id:'p2',q:0,r:0,facing:0,public_state:{libraryId:id},private_state:{trial:{libraryId:id,condition:newCondition(id),powerAllocation:{turn:1,deactivated:[],reactorShutdown:false}}}};
 const state=target.private_state.trial.condition.damage,args={source,target,state,attack:{id:'burst',hit:true},turn:1,incoming:'forward'};
 const first=replayBurstBeamHit(args);assert.ok(first.pending);
 const journal=[];let r=first;
 while(!r.complete){const p=r.pending;journal.push({kind:p.kind,value:['location','primary'].includes(p.kind)?15:p.choices[0]});r=replayBurstBeamHit({...args,journal});}
 assert.equal(r.result.kind,'permanent-power-loss');assert.equal(r.state.burstBeam.permanentLoss,1);assert.deepEqual(r.state.tracks,state.tracks);
});
