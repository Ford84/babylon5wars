import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENARIOS,runScenario} from '../scripts/battle-scenarios.mjs';
for(const id of SCENARIOS)test('scenario: '+id,()=>{const a=runScenario(id),b=runScenario(id);assert.deepEqual(a.trace,b.trace);assert.equal(a.turn,b.turn);assert.equal(a.phase,b.phase);});
