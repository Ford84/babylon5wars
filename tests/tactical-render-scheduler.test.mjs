import test from 'node:test';
import assert from 'node:assert/strict';
import {createTacticalRenderScheduler} from '../src/tactical-render-scheduler.mjs';
function fixture(){let id=0,draws=0,blocked=0,coalesced=0,allowed=true;const frames=new Map();const s=createTacticalRenderScheduler({draw:()=>draws++,requestFrame:fn=>{frames.set(++id,fn);return id;},cancelFrame:i=>frames.delete(i),canRender:()=>allowed,onBlocked:()=>blocked++,onCoalesced:()=>coalesced++});return {s,frames,flush(){const batch=[...frames.values()];frames.clear();batch.forEach(fn=>fn());},lose(){allowed=false;},stats:()=>({draws,blocked,coalesced})};}
test('multiple requests coalesce and idle map does not schedule another frame',()=>{const f=fixture();f.s.request();f.s.request();f.s.request();assert.equal(f.frames.size,1);f.flush();assert.deepEqual(f.stats(),{draws:1,blocked:0,coalesced:2});assert.equal(f.frames.size,0);f.s.request();f.flush();assert.equal(f.stats().draws,2);});
test('context loss before queued draw blocks it',()=>{const f=fixture();f.s.request();f.lose();f.flush();assert.equal(f.stats().draws,0);assert.equal(f.stats().blocked,1);});
test('disposal cancels queued frame and rejects new requests',()=>{const f=fixture();f.s.request();f.s.dispose();assert.equal(f.frames.size,0);f.s.request();f.flush();assert.equal(f.stats().draws,0);});
