import test from 'node:test';
import assert from 'node:assert/strict';
import {newCondition} from '../shared/ship-condition.mjs';
import {jumpAvailability} from '../shared/jump-operations.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {jumpDeactivationStatus,jumpRechargeAfterShutdown} from '../shared/jump-power.mjs';
test('voluntary jump shutdown requires more than half damage unless a source-specific exception applies',()=>{
 for(const hull of HULL_PROFILES){
  const engine=hull.scs.systems.find(s=>s.kind==='jump-engine');
  const t={condition:{damage:{tracks:{}}},jump:{maintaining:false}};
  if(!engine){assert.equal(jumpDeactivationStatus(hull,t).allowed,false);continue;}
  for(let i=0;i<=engine.boxes;i++){
   t.condition.damage.tracks[engine.id]={marked:i};
   assert.equal(jumpDeactivationStatus(hull,t).allowed,(hull.voluntaryJumpShutdown===true||i>engine.boxes/2)&&i<engine.boxes,hull.id+' '+i);
  }
  t.condition.damage.tracks[engine.id].marked=engine.boxes-1;t.jump.maintaining=true;
  assert.equal(jumpDeactivationStatus(hull,t).allowed,false);
  const expectedDelay=hull.id==='centauri-primus-varla-prido'?13:hull.id==='centauri-mograth-churio'?16:hull.jumpDelay;
  assert.equal(jumpRechargeAfterShutdown(hull,2),2+10*expectedDelay,hull.id);
 }
});
test('Pillum jump availability follows its actual primary jump engine track',()=>{
 const hull=HULL_PROFILES.find(h=>h.id==='centauri-privateer-pillum-v1-2e-v6');
 const engine=hull.scs.systems.find(x=>x.kind==='jump-engine');assert.equal(engine.id,'jump_engine');
 const t={libraryId:hull.id,condition:newCondition(hull.id),jump:{readyTurn:1},powerAllocation:{turn:1,deactivated:[]}};
 const s={turn:1,jumpPoints:[]},ship={id:'pillum',private_state:{trial:t}};
 assert.equal(jumpAvailability(s,ship).ready,true);
 t.condition.damage.tracks[engine.id].marked=1;
 assert.equal(jumpAvailability(s,ship).risk,Math.floor(100/engine.boxes));
 t.powerAllocation.deactivated=[engine.id];assert.ok(jumpAvailability(s,ship).reasons.includes('Jump Engine Unpowered'));
 t.powerAllocation.deactivated=[];t.condition.damage.tracks[engine.id].marked=engine.boxes;
 assert.ok(jumpAvailability(s,ship).reasons.includes('Jump Engine Destroyed'));
});
