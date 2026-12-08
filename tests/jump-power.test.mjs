import test from 'node:test';
import assert from 'node:assert/strict';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {jumpDeactivationStatus,jumpRechargeAfterShutdown} from '../shared/jump-power.mjs';
test('voluntary jump shutdown remains forbidden at and below half damage, including solo tests',()=>{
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
