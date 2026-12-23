import test from 'node:test';
import assert from 'node:assert/strict';
import {createContextAudit} from '../src/webgl-context-audit.mjs';
test('concurrent tactical and preview renderers, duplicate loss and disposal',()=>{let saved;const storage={getItem:()=>saved,setItem:(_,v)=>saved=v};const a=createContextAudit(storage);const map=a.open('tactical'),preview=a.open('preview');assert.equal(a.snapshot().active.length,2);preview.lose('lost');preview.lose('again');preview.close();preview.close();map.close();assert.deepEqual(a.snapshot().totals,{created:2,disposed:2,lost:1,failed:0,peak:2});assert.equal(a.snapshot().active.length,0);assert.equal(createContextAudit(storage).snapshot().totals.lost,1);});
