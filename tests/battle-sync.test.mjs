import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchBattleSync} from '../src/battle-sync.mjs';
const cached={automated:true,game:{revision:7,status:'active'}};
test('unchanged active revision uses one request and never replaces the view',async()=>{
 const calls=[],result=await fetchBattleSync(async path=>{calls.push(path);return {unchanged:true,revision:7};},{gameId:'g',cached});
 assert.deepEqual(calls,['/games/g?knownRevision=7']);assert.deepEqual(result,{unchanged:true});
});
test('changed active revision fetches a fresh view and journal but no lobby or account',async()=>{
 const calls=[],detail={...cached,game:{revision:8,status:'active'}},events=[{id:'event'}];
 const result=await fetchBattleSync(async path=>{calls.push(path);return path.endsWith('/events')?events:detail;},{gameId:'g',cached});
 assert.deepEqual(calls,['/games/g?knownRevision=7','/games/g/events']);assert.deepEqual(result,{detail,events});
});
test('setup, explicit refresh and initial loads retain legacy full requests',async()=>{
 for(const options of [{cached:{...cached,game:{revision:7,status:'setup'}}},{cached,force:true},{}]){
  const calls=[];await fetchBattleSync(async p=>{calls.push(p);return null;},{gameId:'g',...options});
  assert.deepEqual(calls,['/me','/games','/games/g','/games/g/events']);
 }
});
test('preview does not fetch journal; mismatched unchanged revision fails closed',async()=>{
 const calls=[];await fetchBattleSync(async p=>{calls.push(p);return cached;},{gameId:'g',cached,previewOnly:true});assert.deepEqual(calls,['/games/g?knownRevision=7']);
 await assert.rejects(fetchBattleSync(async()=>({unchanged:true,revision:8}),{gameId:'g',cached}),/Unexpected battle revision/);
});
