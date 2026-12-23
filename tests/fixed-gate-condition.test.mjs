import test from 'node:test';
import assert from 'node:assert/strict';
import {tirrithGatePoint} from '../shared/tirrith-system.mjs';
import {hullProfile,hullSystems,HULL_PROFILES} from '../shared/hull-registry.mjs';
import {vorchanHitToken} from '../shared/vorchan-damage.mjs';
test('fixed gate uses original component condition and remains outside fleet registry',()=>{
 const gate=tirrithGatePoint('tirrith_system'),h=hullProfile(gate.libraryId);
 assert.equal(hullSystems(h.id).reduce((n,s)=>n+s.boxes,0),1115);
 assert.equal(HULL_PROFILES.some(s=>s.id===h.id),false);
 for(const s of h.scs.systems)assert.equal(gate.condition.damage.tracks[s.id].marked,0,s.id);
 assert.deepEqual(h.hitCharts.primary,[[1,10,'primary_structure'],[11,13,'sensors'],[14,17,'reactor'],[18,18,'hangar'],[19,19,'jump_engine'],[20,20,'command']]);
});
