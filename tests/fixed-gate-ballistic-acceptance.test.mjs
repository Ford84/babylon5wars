import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {createBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {tirrithGatePoint} from '../shared/tirrith-system.mjs';
import {neutralFixedGateTargets} from '../shared/fixed-gate-targets.mjs';
import {initialiseBallisticLaunchers,commitShipBallistics} from '../shared/ballistic-battle.mjs';
import {resolveBallisticShipTier,incomingBallisticShips} from '../shared/ballistic-ship-tier.mjs';
import {BALLISTIC_TORPEDO} from '../shared/ballistic-weapons.mjs';
test('neutral gate receives a launched torpedo through the authoritative ballistic tier',()=>{
 const gate=tirrithGatePoint('tirrith_system');
 const q=gate.q-3,r=gate.r;
 const trial=newVorchanTrialState('a','p1',q,r,1);
 const base=hullProfile(trial.libraryId);
 const oldMounts=base.weaponMounts,oldWeapons=base.weapons;
 base.weaponMounts=oldMounts.map(m=>m.id==='plasma_forward'?{...m,weaponId:'ballistic-torpedo',arc:{verified:true,start:0,end:360,coverageDegrees:360}}:m);
 base.weapons=oldWeapons.map(w=>w.id==='plasma-accelerator'?{...BALLISTIC_TORPEDO,modes:['Standard'],firingOptions:[{turns:1,shots:1,damageDice:BALLISTIC_TORPEDO.damageDice}]}:w);
 try{
  trial.ballisticLaunchers=initialiseBallisticLaunchers(base);
  const rows=[{id:'a',owner_id:'p1',label:'A',q,r,facing:1,private_state:{trial}},{id:'b',owner_id:'p2',label:'B',q:q-3,r,facing:1,private_state:{trial:newVorchanTrialState('b','p2',q-3,r,1)}}];
  const s=createBattle(rows,[{user_id:'p1'},{user_id:'p2'}],'standard',{combatFlow:'automatic'});
  s.phase='fire_resolution';s.jumpPoints=[gate];s.declarations=[];s.defences=[];
  const a=s.ships[0];a.private_state.trial.ballisticLaunchers=initialiseBallisticLaunchers(base);
  const target=neutralFixedGateTargets(s)[0],units=[...s.ships,target];
  const launch=commitShipBallistics(a,units,1,[{mountId:'plasma_forward',salvos:[{targetId:gate.id,count:1,mode:'normal'}]}],{hull:base});
  a.private_state.trial=launch.trial;s.ballisticSalvos=launch.salvos;
  assert.equal(incomingBallisticShips(s,units).length,1);
  const rolls=[1,10,10,1];
  assert.equal(resolveBallisticShipTier(s,units,()=>rolls.shift()??1),true);
  assert.equal(s.ballisticPending,null);
  assert.ok(Object.values(gate.condition.damage.tracks).some(t=>t.marked>0));
  assert.ok(s.journal.some(e=>e.type==='ballistic_damage_resolved'));
  assert.equal(s.ballisticSalvos[0].resolved,true);
  assert.equal(s.ships.length,2);
 }finally{base.weaponMounts=oldMounts;base.weapons=oldWeapons;}
});
