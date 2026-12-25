import test from 'node:test';
import assert from 'node:assert/strict';
import {circularTestFleet,circularTestBatches,testShips,testCentre,inwardFacing,swapTestSides,twoShipTestFleet} from '../shared/solo-test-deployment.mjs';
import {isAsturiasId,asturiasConfiguration} from '../shared/asturias-deployment.mjs';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';
import {validateFleet,MAX_BATTLE_SHIPS} from '../shared/fleet-setup.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';
import {OUTPOST_ID,isShadowOutpost} from '../shared/shadow-outpost.mjs';
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
const members=[{user_id:'p1',role:'host'},{user_id:'p2',role:'passive'}];
for(const preset of Object.keys(MAP_PRESETS))test('all ordinary solo-test hulls covered by legal inward-facing circular batches: '+preset,()=>{
 const batches=circularTestBatches(members),all=batches.flat().map(e=>e.catalogId);
 assert.deepEqual([...new Set(all)].sort(),testShips().map(h=>h.id).sort());
 assert.ok(batches.length>1);
 for(const [index,batch] of batches.entries()){
 const entries=circularTestFleet(members,preset,index),centre=testCentre(preset);
 assert.ok(entries.length<=MAX_BATTLE_SHIPS);
 assert.deepEqual(entries.map(e=>e.catalogId),batch.map(e=>e.catalogId));
 assert.equal(new Set(entries.map(x=>x.q+','+x.r)).size,entries.length);
 for(const [i,e] of entries.entries()){
  if(isAsturiasId(e.catalogId))assert.equal(asturiasConfiguration(e.asturiasScenarioYear),e.catalogId);else assert.equal(e.asturiasScenarioYear,undefined);
  assert.equal(e.ownerId,members[i%2].user_id);assert.equal(e.speed,0);
  if(preset==='tirrith_system'&&e.catalogId==='civilian-freedom-station-2258'){assert.deepEqual([e.q,e.r,e.facing],[11,103,0]);continue;}
  assert.equal(e.facing,inwardFacing(e,centre));
  const d=({q,r})=>Math.hypot(q-centre.q+(r-centre.r)/2,Math.sqrt(3)*(r-centre.r)/2);
  assert.ok(d(e)>3.8&&d(e)<6.2);assert.ok(d(advanceHex(e,e.facing))<d(e));
 }
 assert.equal(validateFleet(entries,members,preset,'free').length,entries.length);
 const swapped=swapTestSides(entries,members);assert.deepEqual(swapTestSides(swapped,members),entries);
 assert.ok(swapped.every((e,i)=>e.ownerId!==entries[i].ownerId));assert.equal(validateFleet(swapped,members,preset,'free').length,entries.length);
 }
});
test('two ship test remains available',()=>{const entries=twoShipTestFleet(members,'standard');assert.equal(entries.length,2);assert.equal(entries[0].catalogId,entries[1].catalogId);assert.equal(validateFleet(entries,members,'standard','free').length,2);});

test('Dargan remains excluded from solo deployments',()=>{assert.ok(!testShips().some(h=>h.id==='centauri-dargan-v2-2e-sf'));assert.ok(circularTestBatches(members).flat().every(e=>e.catalogId!=='centauri-dargan-v2-2e-sf'));});

test('registered scenario-only Outpost is excluded from ordinary solo test fleets',()=>{
 const h=getBuiltinShip(OUTPOST_ID);assert.ok(h?.selectable&&h.automaticCombatReady&&isShadowOutpost(h));
 assert.ok(listBuiltinShips().some(h=>h.id===OUTPOST_ID&&h.selectable&&h.automaticCombatReady));
 assert.ok(testShips().every(h=>!isShadowOutpost(getBuiltinShip(h.id))));
 assert.ok(!testShips().some(h=>h.id===OUTPOST_ID));
 assert.ok(circularTestBatches(members).flat().every(e=>e.catalogId!==OUTPOST_ID));
 assert.ok(twoShipTestFleet(members,'standard').every(e=>e.catalogId!==OUTPOST_ID));
});
