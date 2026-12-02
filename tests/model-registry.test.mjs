import test from 'node:test';
import assert from 'node:assert/strict';
import {HULL_PROFILES} from '../shared/vorchar.mjs';
import {hullModel,fighterModel,SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
test('all existing hulls resolve model configurations',()=>{
 for(const h of HULL_PROFILES){const m=hullModel(h.id);assert.ok(m);assert.ok(m.url||m.format==='token');}
 assert.equal(hullModel('unknown'),null);
 assert.equal(new Set(SHOWCASE_MODELS.map(m=>m.id)).size,SHOWCASE_MODELS.length);
});
test('fighter formations preserve six slots and token fallback',()=>{
 const sentri=fighterModel('centauri-sentri-v3-2e-sf');
 assert.equal(sentri.format,'stl');assert.equal(sentri.mapSize,4.8);
 assert.equal(sentri.formation.length,6);
 assert.equal(fighterModel('centauri-razik-v2-2e-sf').format,'token');
 assert.equal(fighterModel('unknown').format,'token');
});
