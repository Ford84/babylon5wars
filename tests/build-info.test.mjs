import test from 'node:test';
import assert from 'node:assert/strict';
import {buildInfo} from '../scripts/build-info.mjs';
const now=new Date('2026-12-02T19:00:00Z');
test('release metadata uses CI commit and UTC date',()=>{
 assert.deepEqual(buildInfo('0.8.0',{env:{WORKERS_CI_COMMIT_SHA:'abcdef1234567890'},now}),{version:'0.8.0',commit:'abcdef1',date:'2026-12-02'});
});
test('release metadata falls back to git and handles missing checkout',()=>{
 assert.equal(buildInfo('0.8.0',{env:{},now,git:()=> '123456789abcdef'}).commit,'1234567');
 assert.equal(buildInfo('0.8.0',{env:{},now,git:()=>{throw Error('no git')}}).commit,'unknown');
 assert.throws(()=>buildInfo('invalid'));
});
