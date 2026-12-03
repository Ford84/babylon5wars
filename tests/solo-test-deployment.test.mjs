import test from 'node:test';
import assert from 'node:assert/strict';
import {circularTestFleet,testShips,testCentre,inwardFacing,swapTestSides,twoShipTestFleet} from '../shared/solo-test-deployment.mjs';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';
import {validateFleet} from '../shared/fleet-setup.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';
const members=[{user_id:'p1',role:'host'},{user_id:'p2',role:'passive'}];
for(const preset of Object.keys(MAP_PRESETS))test('one of each playable hull in a legal inward-facing circle: '+preset,()=>{
 const entries=circularTestFleet(members,preset),centre=testCentre(preset);
 assert.deepEqual(entries.map(e=>e.catalogId).sort(),testShips().map(h=>h.id).sort());
 assert.equal(new Set(entries.map(x=>x.q+','+x.r)).size,entries.length);
 for(const [i,e] of entries.entries()){
  assert.equal(e.ownerId,members[i%2].user_id);assert.equal(e.speed,0);assert.equal(e.facing,inwardFacing(e,centre));
  const d=({q,r})=>Math.hypot(q-centre.q+(r-centre.r)/2,Math.sqrt(3)*(r-centre.r)/2);
  assert.ok(d(e)>3.8&&d(e)<6.2);assert.ok(d(advanceHex(e,e.facing))<d(e));
 }
 assert.equal(validateFleet(entries,members,preset,'free').length,entries.length);
 const swapped=swapTestSides(entries,members);assert.deepEqual(swapTestSides(swapped,members),entries);
 assert.ok(swapped.every((e,i)=>e.ownerId!==entries[i].ownerId));assert.equal(validateFleet(swapped,members,preset,'free').length,entries.length);
});
test('two ship test remains available',()=>{const entries=twoShipTestFleet(members,'standard');assert.equal(entries.length,2);assert.equal(entries[0].catalogId,entries[1].catalogId);assert.equal(validateFleet(entries,members,'standard','free').length,2);});
