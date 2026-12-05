import test from 'node:test';
import assert from 'node:assert/strict';
import * as legacy from '../shared/vorchan-operations.mjs';
import * as state from '../shared/small-craft-state.mjs';
import * as init from '../shared/operations-initialisation.mjs';
import * as jump from '../shared/jump-operations.mjs';
import * as carrier from '../shared/carrier-operations.mjs';
import * as movement from '../shared/small-craft-movement.mjs';
test('legacy operations exports are exact aliases of faction-neutral modules',()=>{
 const all={...state,...init,...jump,...carrier,...movement};
 assert.deepEqual(Object.keys(legacy).sort(),Object.keys(all).sort());
 for(const [name,value] of Object.entries(all))assert.equal(legacy[name],value,name);
});
