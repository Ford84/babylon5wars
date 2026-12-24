import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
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
  const a={id:'a',owner_id:'p1',label:'A',q,r,facing:1,speed:0,public_state:{libraryId:base.id},private_state:{trial}};
  const s={turn:1,phase:'fire_resolution',ships:[a],jumpPoints:[gate],journal:[],declarations:[],defences:[]};
  const target=neutralFixedGateTargets(s)[0],units=[a,target];
  const launch=commitShipBallistics(a,units,1,[{mountId:'plasma_forward',salvos:[{targetId:gate.id,count:1,mode:'normal'}]}],{hull:base});
  a.private_state.trial=launch.trial;s.ballisticSalvos=launch.salvos;
  assert.equal(incomingBallisticShips(s,units).length,1);
  const rolls=[1,10,10,1];
  assert.equal(resolveBallisticShipTier(s,units,()=>rolls.shift()??1),true);
  assert.equal(s.ballisticPending,null);
  assert.ok(Object.values(gate.condition.damage.tracks).some(t=>t.marked>0));
  assert.ok(s.journal.some(e=>e.type==='ballistic_damage_resolved'));
  assert.equal(s.ballisticSalvos[0].resolved,true);
  assert.equal(s.ships.length,1);
 }finally{base.weaponMounts=oldMounts;base.weapons=oldWeapons;}
});
