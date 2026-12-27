import test from 'node:test';
import assert from 'node:assert/strict';
import {tirrithGatePoint} from '../shared/tirrith-system.mjs';
import {vorchanHitToken,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {neutralFixedGateTargets,commitFixedGateDamage} from '../shared/fixed-gate-targets.mjs';
test('all four directional charts and primary systems resolve to original gate tracks',()=>{
 const gate=tirrithGatePoint('tirrith_system'),libraryId=gate.libraryId;
 for(const incoming of ['forward','aft','port','starboard']){
  for(const locationRoll of [1,18]){
   const hit=vorchanHitToken({incoming,locationRoll,libraryId});
   assert.deepEqual(hit.candidates,[incoming]);
  }
  for(const [primaryRoll,id] of [[1,'primary'],[11,'sensors'],[14,'reactor'],[18,'hangar'],[19,'jump-engine'],[20,'command']]){
   const hit=vorchanHitToken({incoming,locationRoll:20,primaryRoll,libraryId});
   assert.deepEqual(hit.candidates,[id]);
  }
 }
});
test('real standard volley marks gate structure and commits without adding a fleet vessel',()=>{
 const gate=tirrithGatePoint('tirrith_system'),battle={turn:1,ships:[],jumpPoints:[gate],journal:[]};
 const target=neutralFixedGateTargets(battle)[0];
 const state=target.private_state.trial.condition.damage;
 const result=applyVorchanStandardVolley({state,damage:10,incoming:'forward',locationRoll:1,turn:1});
 assert.equal(result.requiresChoice,false);
 assert.ok(result.state.tracks.forward.marked>0);
 assert.equal(gate.condition.damage.tracks.forward.marked,0);
 commitFixedGateDamage(battle,{[gate.id]:result.state});
 assert.equal(gate.condition.damage.tracks.forward.marked,result.state.tracks.forward.marked);
 assert.equal(battle.ships.length,0);
});
