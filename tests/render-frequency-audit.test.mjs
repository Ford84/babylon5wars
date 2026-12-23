import test from 'node:test';
import assert from 'node:assert/strict';
import {createRenderFrequencyAudit} from '../src/render-frequency-audit.mjs';
test('counts render triggers, blocked draws and close submissions',()=>{let now=0;const a=createRenderFrequencyAudit(()=>now);a.configure('performance');a.request('motion');a.draw(2);now=3;a.request('sky');a.draw(1);a.request('camera');a.blocked();now=1000;const s=a.snapshot();assert.equal(s.drawsPerSecond,2);assert.equal(s.nearDuplicate,1);assert.equal(s.blocked,1);assert.equal(s.cpuMs,3);assert.deepEqual(s.requests,{motion:1,sky:1,camera:1});});
