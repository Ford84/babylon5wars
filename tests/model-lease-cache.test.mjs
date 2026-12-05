import test from 'node:test';
import assert from 'node:assert/strict';
import {createAssetLeaseCache,disposeModelResources} from '../src/model-lease-cache.mjs';
test('concurrent scene leases share source; last release disposes exactly once',async()=>{
 let calls=0;const disposed=[],asset={};const c=createAssetLeaseCache(async()=>{calls++;return asset;},v=>disposed.push(v));
 const a=c.acquire('ship'),b=c.acquire('ship');assert.equal(await a.ready,await b.ready);assert.equal(calls,1);
 a.release();a.release();assert.equal(disposed.length,0);assert.equal(c.stats().references,1);
 b.release();assert.deepEqual(disposed,[asset]);assert.equal(c.stats().entries,0);
});
test('pending release and reacquire does not create duplicate network work or dispose active data',async()=>{
 let resolve,calls=0,disposed=0;const c=createAssetLeaseCache(()=>{calls++;return new Promise(r=>resolve=r);},()=>disposed++);
 const a=c.acquire('ship');a.release();const b=c.acquire('ship');await Promise.resolve();resolve({});
 await b.ready;assert.equal(calls,1);assert.equal(disposed,0);b.release();assert.equal(disposed,1);
});
test('abandoned pending load disposes at completion; failed load permits retry',async()=>{
 let resolve,disposed=0;const c=createAssetLeaseCache(()=>new Promise(r=>resolve=r),()=>disposed++);
 const a=c.acquire('ship');a.release();await Promise.resolve();resolve({});await a.ready;assert.equal(disposed,1);assert.equal(c.stats().entries,0);
 let count=0;const d=createAssetLeaseCache(async()=>{if(++count===1)throw Error('network');return {};},()=>{});
 const f=d.acquire('x');await assert.rejects(f.ready);f.release();const g=d.acquire('x');await g.ready;g.release();assert.equal(count,2);assert.equal(d.stats().entries,0);
});
test('repeated inspections do not accumulate idle entries',async()=>{
 let disposed=0;const c=createAssetLeaseCache(async x=>x,()=>disposed++);
 for(let i=0;i<100;i++){const a=c.acquire(String(i),{});await a.ready;a.release();}
 assert.equal(disposed,100);assert.deepEqual(c.stats(),{entries:0,active:0,pending:0,references:0,idleReady:0});
});
test('shared geometry, material and textures inside a model disposed once each',()=>{
 const disposed=[];const g={dispose:()=>disposed.push('geometry')},t={isTexture:true,dispose:()=>disposed.push('texture')},m={map:t,normalMap:t,dispose:()=>disposed.push('material')};
 disposeModelResources({traverse:f=>{f({geometry:g,material:m});f({geometry:g,material:[m]});}});
 assert.deepEqual(disposed.sort(),['geometry','material','texture']);
});
