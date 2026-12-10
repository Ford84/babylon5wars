import test from 'node:test';
import assert from 'node:assert/strict';
import {readAIJournal} from '../scripts/ai-journal-pagination.mjs';

test('AI journal pagination finds reveal and movement beyond newest 100 events',async()=>{
 const journal=Array.from({length:235},(_,i)=>({id:'event '+i,turn:1,event_type:i===27?'fire_revealed':i===10?'ship_moved':i===9?'ai_decision':'dice_rolled',public:i===27?{declarations:[{playerId:'bot',fire:{shots:[{role:'offensive',shipId:'enemy',targetId:'own'}]}}]}:{}})).reverse();
 const requests=[];
 const api=async path=>{
  const url=new URL(path,'http://local.test');assert.equal(url.pathname,'/games/test%20battle/events');
  const before=url.searchParams.get('before');requests.push(before);
  const start=before===null?0:journal.findIndex(e=>e.id===before)+1;
  assert.ok(before===null||start>0);
  return {status:200,data:journal.slice(start,start+100)};
 };
 const result=await readAIJournal(api,'test battle');
 assert.deepEqual(result,journal);
 assert.deepEqual(requests,[null,'event 135','event 35','event 0']);
 const reveal=result.find(e=>e.event_type==='fire_revealed'&&e.turn===1);
 assert.ok(reveal.public.declarations[0].fire.shots.some(s=>s.role==='offensive'&&s.shipId==='enemy'&&s.targetId==='own'));
 assert.ok(result.some(e=>e.event_type==='ship_moved'));
 assert.ok(result.some(e=>e.event_type==='ai_decision'));
});
test('empty journal and short final page terminate without inventing events',async()=>{
 assert.deepEqual(await readAIJournal(async()=>({status:200,data:[]}),'g'),[]);
 let n=0;assert.deepEqual(await readAIJournal(async()=>({status:200,data:n++===0?[{id:'a'}]:[]}),'g'),[{id:'a'}]);
 assert.equal(n,2);
});
test('journal pagination rejects API errors, overlapping pages and exhausted page budget',async()=>{
 await assert.rejects(readAIJournal(async()=>({status:403,data:[] }),'g'),/Journal page request failed/);
 await assert.rejects(readAIJournal(async()=>({status:200,data:[{id:'a'}]}),'g'),/cursor did not advance/);
 await assert.rejects(readAIJournal(async()=>({status:200,data:[{}]}),'g'),/Missing event ID/);
 await assert.rejects(readAIJournal(async()=>({status:200,data:[{id:'a'}]}),'g',{maxPages:1}),/budget exhausted/);
});
