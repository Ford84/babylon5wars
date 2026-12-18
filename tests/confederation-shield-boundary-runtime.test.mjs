import test from 'node:test';
import assert from 'node:assert/strict';
import {setHullScopeResolver,hullProfile} from '../shared/hull-registry.mjs';
import {VORCHAN_LIBRARY_RECORD as base} from '../shared/vorchan-trial-library.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {regenerativeGeometryChoices} from '../shared/regenerative-combat.mjs';
import {applyFighterShipVolley} from '../shared/fighter-ship-combat.mjs';
import {advanceBallisticShipAttack} from '../shared/ballistic-ship-impact.mjs';

test('shield-facing choice pauses fighter damage without mutating the checkpoint',()=>{
 const id='custom-test:shield-facing-boundary',hull=structuredClone(hullProfile(base.id));
 hull.id=id;
 hull.scs.systems.push(
  {id:'regen_gen',kind:'regenerative-generator',section:'primary',verified:true,boxes:10,armour:0,powerRequired:2,capacity:1},
  {id:'regen_projector',kind:'regenerative-projector',section:'forward',verified:true,boxes:7,armour:0,powerRequired:2}
 );
 hull.regenerativeShields={verified:true,generatorId:'regen_gen',absorption:3,maxStrength:{forward:12,starboard:12,port:0,aft:0},projectors:[{id:'regen_projector',regeneration:2,powerRequired:2,coverage:['forward','starboard']}]};
 setHullScopeResolver(()=>new Map([[id,hull]]));
 try{
  const state=newCondition(id).damage;
  // Integer coordinates approximating a 45-degree bearing within the shared
  // angular tolerance. Large values are confined to this geometry fixture.
  const attacker={id:'flight',q:366025404,r:1000000000},target={id:'target',q:0,r:0,facing:1};
  const options={hull,attacker,target,attackerKind:'fighter-flight'};
  assert.deepEqual(regenerativeGeometryChoices(options),['forward','starboard']);
  const preview={hitGeometry:{attacker,target},direction:'forward',turn:1};
  const result=applyFighterShipVolley(state,preview,{damage:8,locationRoll:4,primaryRoll:1});
  assert.equal(result.requiresChoice,true);
  assert.equal(result.choiceType,'regenerative');
  assert.deepEqual(result.choices,['forward','starboard']);
  assert.equal(state.regenerativeShields.strength.forward,12);
  const attack={salvo:{id:'salvo',sourceId:'flight',targetId:'target',ownerId:'p2'},preview:{origin:attacker,targetGeometry:target,direction:'forward',incoming:{relative:45},defenderId:'p1'},result:{hits:1},volleys:[{damage:8,locationRoll:4,primaryRoll:1}]};
  const pending=advanceBallisticShipAttack(attack,state,{standardDamageOrigin:'ordinary'});
  assert.equal(pending.pending.choiceType,'regenerative');
  assert.equal(pending.pending.actorId,'p1');
  assert.deepEqual(pending.pending.choices,['forward','starboard']);
  const replay=advanceBallisticShipAttack(pending.attack,state,{choices:{0:{regenerativeFacing:'starboard'}},standardDamageOrigin:'ordinary'});
  assert.equal(replay.complete,true);
  assert.equal(replay.state.regenerativeShields.strength.starboard,7);

  assert.equal(regenerativeGeometryChoices({...options,choice:'starboard'}),null);
  const resumed=applyFighterShipVolley(state,preview,{damage:8,locationRoll:4,primaryRoll:1},{regenerativeFacing:'starboard'});
  assert.notEqual(resumed.choiceType,'regenerative');
  assert.ok(resumed.state,JSON.stringify(resumed));
  assert.equal(resumed.state.regenerativeShields.strength.forward,12);
  assert.equal(resumed.state.regenerativeShields.strength.starboard,7);
  assert.throws(()=>regenerativeGeometryChoices({...options,choice:'aft'}),/Invalid regenerative facing/);
 }finally{setHullScopeResolver(()=>null);}
});
