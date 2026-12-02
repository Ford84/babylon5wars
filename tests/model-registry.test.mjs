import test from 'node:test';
import assert from 'node:assert/strict';
import {HULL_PROFILES} from '../shared/vorchar.mjs';
import {hullModel,fighterModel,activeFighterSlots,SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
test('all existing hulls resolve model configurations',()=>{
 for(const h of HULL_PROFILES){const m=hullModel(h.id);assert.ok(m);assert.ok(m.url||m.format==='token');}
 assert.equal(hullModel('unknown'),null);
 assert.equal(new Set(SHOWCASE_MODELS.map(m=>m.id)).size,SHOWCASE_MODELS.length);
});
test('fighter formations preserve six slots and token fallback',()=>{
 const sentri=fighterModel('centauri-sentri-v3-2e-sf');
 assert.equal(sentri.format,'glb-gzip');assert.equal(sentri.mapSize,4.8);
 assert.equal(sentri.formation.length,6);
 assert.equal(fighterModel('centauri-razik-v2-2e-sf').format,'glb-gzip');
 assert.equal(fighterModel('unknown').format,'token');
});

test('formation retains original slots at every surviving fighter count',()=>{
 for(let count=0;count<=6;count++){
  const fighters=Array.from({length:6},(_,i)=>({slot:i+1,destroyed:i>=count&&i%2===0,droppedOut:i>=count&&i%2===1}));
  assert.deepEqual(activeFighterSlots({fighters}),Array.from({length:count},(_,i)=>i+1));
 }
 assert.deepEqual(activeFighterSlots({fighters:[{slot:1,destroyed:true},{slot:2},{slot:4,droppedOut:true},{slot:6},{slot:7}]}),[2,6]);
});
