import test from 'node:test';
import assert from 'node:assert/strict';
import {createAssetLeaseCache} from '../src/model-lease-cache.mjs';
test('shared asset survives until last owner releases',async()=>{let disposed=0;const c=createAssetLeaseCache(async()=>({}),()=>disposed++);const a=c.acquire('ship'),b=c.acquire('ship');await a.ready;await b.ready;assert.equal(c.audit().totals.loads,1);assert.equal(c.audit().totals.reuses,1);a.release();assert.equal(disposed,0);b.release();assert.equal(disposed,1);assert.equal(c.audit().entries,0);});
test('pending abandoned asset is disposed when ready',async()=>{let disposed=0;const c=createAssetLeaseCache(async()=>({}),()=>disposed++);const a=c.acquire('ship');a.release();await a.ready;assert.equal(disposed,1);assert.equal(c.audit().entries,0);});
