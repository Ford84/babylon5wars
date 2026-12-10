import assert from 'node:assert/strict';

// Read the authenticated journal in newest-first order using the Worker
// route's exclusive before cursor. Fail on bad responses or stalled cursors.
export async function readAIJournal(api,gameId,{maxPages=100}={}){
 assert.ok(Number.isSafeInteger(maxPages)&&maxPages>0,'Invalid journal page budget');
 const path='/games/'+encodeURIComponent(gameId)+'/events',events=[],seen=new Set();
 let before=null;
 for(let page=0;page<maxPages;page++){
  const response=await api(path+(before===null?'':'?before='+encodeURIComponent(before)));
  assert.equal(response.status,200,'Journal page request failed');
  assert.ok(Array.isArray(response.data),'Invalid journal page');
  if(!response.data.length)return events;
  for(const event of response.data){
   assert.ok(typeof event.id==='string'&&event.id.length>0,'Missing event ID');
   assert.ok(!seen.has(event.id),'Journal cursor did not advance or page overlaps: '+event.id);
   seen.add(event.id);events.push(event);
  }
  before=response.data.at(-1).id;
 }
 throw Error('Journal page budget exhausted before reaching beginning of battle');
}
