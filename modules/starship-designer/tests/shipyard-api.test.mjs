import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
import worker from '../../../worker/index.mjs';
import {newDraft} from '../design/ship-designer.mjs';
import {sha} from '../../../worker/auth.mjs';
import {SHIPYARD_LIMITS} from '../catalogue/shipyard-snapshot.mjs';
async function fixture(t){
 const sqlite=new DatabaseSync(':memory:');t.after(()=>sqlite.close());
 for(const file of readdirSync(new URL('../../../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL('../../../migrations/'+file,import.meta.url),'utf8'));
 const env={DB:{prepare(sql){const q=sqlite.prepare(sql);let args=[];return {bind(...values){args=values;return this},async first(){return q.get(...args)??null},async all(){return {results:q.all(...args)}},async run(){return {meta:{changes:Number(q.run(...args).changes)}}}}}},ASSETS:{fetch:()=>new Response('asset')}};
 for(const user of ['owner','other']){sqlite.prepare('INSERT INTO users(id,display_name,password_hash) VALUES(?,?,?)').run(user,user,'fixture');sqlite.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+1 day'))").run(await sha(user),user);}
 async function call(path,method='GET',body,who='owner',origin){
  const response=await worker.fetch(new Request('https://test.local/api'+path,{method,headers:{...(who?{authorization:'Bearer '+who}:{}),...(origin?{origin}:{}),'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);
  return {status:response.status,body:await response.json()};
 }
 return {call,sqlite};
}
const draft=()=>newDraft('centauri-primus-v3-2e-sf');
test('persistent snapshot recomputes cost, geometry, engineering and stores only owner catalogue',async t=>{
 const {call,sqlite}=await fixture(t),d=draft();
 const models=await call('/shipyard/models');assert.equal(models.status,200);assert.ok(models.body.length>0);
 const modelId=models.body.find(m=>m.id===d.baseId)?.id??models.body[0].id;
 const a=await call('/shipyard','POST',{draft:d,modelId});assert.equal(a.status,201,JSON.stringify(a.body));
 const {record,snapshot}=a.body;assert.equal(record.revision,1);assert.equal(record.modelId,modelId);assert.equal(snapshot.valuation.totalCP,830);
 assert.equal(snapshot.approved,false);assert.equal(snapshot.selectable,false);assert.equal(snapshot.automaticCombatReady,false);assert.equal(snapshot.geometry.approved,false);assert.equal(snapshot.engineering.approved,false);assert.equal(snapshot.combat.approved,false);
 assert.ok(snapshot.geometry.systems.length>0);assert.equal(snapshot.reference.id,d.baseId);
 assert.deepEqual((await call('/shipyard')).body.map(r=>r.id),[record.id]);
 assert.deepEqual((await call('/shipyard','GET',undefined,'other')).body,[]);
 assert.equal((await call('/shipyard/'+record.id,'GET',undefined,'other')).status,404);
 assert.equal((await call('/shipyard/'+record.id+'/revisions','GET',undefined,'other')).status,404);
 assert.equal((await call('/shipyard/'+record.id+'/revisions/1','GET',undefined,'other')).status,404);
 assert.equal((await call('/shipyard/'+record.id+'/revisions','POST',{draft:d,expectedRevision:1},'other')).status,404);
 assert.equal((await call('/ships/catalog/'+record.id)).status,404);
 assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM shipyard_revisions').get().n,1);
 assert.equal((await call('/shipyard/'+record.id)).body.snapshot.valuation.totalCP,830);
});
test('immutable revisions, historical recovery and atomic stale edit rejection',async t=>{
 const {call}=await fixture(t),d=draft(),a=await call('/shipyard','POST',{draft:d});assert.equal(a.status,201);
 const id=a.body.record.id,path='/shipyard/'+id+'/revisions';
 d.name='Refitted Primus';d.operations.push({type:'edit-system',id:'sensors',field:'boxes',value:15});
 const requests=await Promise.all([call(path,'POST',{draft:d,expectedRevision:1}),call(path,'POST',{draft:{...d,name:'Concurrent Edit'},expectedRevision:1})]);
 assert.deepEqual(requests.map(r=>r.status).sort(),[201,409]);
 const latest=(await call('/shipyard/'+id)).body;assert.equal(latest.record.revision,2);assert.equal(latest.snapshot.valuation.totalCP,null);
 const old=(await call(path+'/1')).body;assert.equal(old.snapshot.draft.name,'Primus Battlecruiser Custom Design');assert.equal(old.snapshot.valuation.totalCP,830);assert.equal(old.latestRevision,2);
 const history=(await call(path)).body;assert.deepEqual(history.revisions.map(r=>r.revision),[2,1]);
 assert.equal((await call(path,'POST',{draft:old.snapshot.draft,expectedRevision:1})).status,409);
 const restored=await call(path,'POST',{draft:old.snapshot.draft,expectedRevision:2});assert.equal(restored.status,201);assert.equal(restored.body.record.revision,3);assert.equal(restored.body.snapshot.valuation.totalCP,830);
 assert.equal((await call(path+'/2')).body.snapshot.valuation.totalCP,null);
});
test('authentication, cross origin, forged fields, malformed and oversized payloads rejected',async t=>{
 const {call,sqlite}=await fixture(t),d=draft();
 assert.equal((await call('/shipyard','GET',undefined,null)).status,401);
 assert.equal((await call('/shipyard','POST',{draft:d},'owner','https://evil.test')).status,403);
 for(const b of [{draft:d,approved:true},{draft:{...d,combatPoints:1}},{draft:d,modelId:'https://evil.test/model.glb'},{draft:{...d,operations:[{type:'remove-system',id:'reactor'}]}},{draft:{...d,name:'a'.repeat(SHIPYARD_LIMITS.requestBytes)}}]){
  assert.equal((await call('/shipyard','POST',b)).status,400);
 }
 assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM shipyard_revisions').get().n,0);
});
test('design limits enforced without deleting earlier revisions',async t=>{
 const {call,sqlite}=await fixture(t),d=draft(),a=await call('/shipyard','POST',{draft:d});assert.equal(a.status,201);const id=a.body.record.id;
 const insert=sqlite.prepare('INSERT INTO shipyard_revisions(owner_id,design_id,revision,name,reference_id,review_state,snapshot_json) VALUES(?,?,?,?,?,?,?)');
 for(let i=2;i<=SHIPYARD_LIMITS.revisions;i++)insert.run('owner',id,i,'Test',d.baseId,'review-required','{}');
 assert.equal((await call('/shipyard/'+id+'/revisions','POST',{draft:d,expectedRevision:50})).status,409);
 for(let i=1;i<SHIPYARD_LIMITS.designs;i++)insert.run('owner',crypto.randomUUID(),1,'Test',d.baseId,'review-required','{}');
 assert.equal((await call('/shipyard','POST',{draft:d})).status,409);
 assert.equal((await call('/shipyard','POST',{draft:d},'other')).status,201);
});

test('Minbari catalogue model selection and saved drafts cannot become combat approvals',async t=>{
 const {call}=await fixture(t),d=newDraft('minbari-sharlin-v3-2e-sf');
 const models=await call('/shipyard/models?race=minbari');assert.equal(models.status,200);assert.ok(models.body.length);assert.ok(models.body.every(m=>m.id.startsWith('minbari-')));
 assert.equal((await call('/shipyard/models?race=unknown')).status,400);
 const saved=await call('/shipyard','POST',{draft:d,modelId:models.body[0].id});assert.equal(saved.status,201,JSON.stringify(saved.body));
 const {snapshot,record}=saved.body;assert.equal(snapshot.draft.raceId,'minbari');assert.equal(snapshot.valuation.totalCP,1825);assert.equal(snapshot.approved,false);assert.equal(snapshot.automaticCombatReady,false);
 const modified={...d,operations:[{type:'edit-system',id:'sensors',field:'iconValue',value:13}]};
 const rev=await call('/shipyard/'+record.id+'/revisions','POST',{draft:modified,expectedRevision:1});assert.equal(rev.status,201,JSON.stringify(rev.body));assert.equal(rev.body.snapshot.valuation.totalCP,null);
 assert.equal((await call('/shipyard','POST',{draft:d,modelId:'centauri-primus-v3-2e-sf'})).status,400);
 const approval=await call('/shipyard/'+record.id+'/revisions/1/approval','POST',{confirmed:true,combatPoints:1825,reviewNote:'Attempting an unapproved Minbari activation'});assert.ok(approval.status>=400);
});

test('Narn catalogue preserves race-specific models, immutable drafts and activation gate',async t=>{
 const {call}=await fixture(t),d=newDraft('narn-gquan-v3-2e-sf');
 const models=await call('/shipyard/models?race=narn');assert.equal(models.status,200);assert.ok(models.body.every(m=>m.id.startsWith('narn-')));
 const saved=await call('/shipyard','POST',{draft:d,modelId:models.body[0]?.id??null});assert.equal(saved.status,201,JSON.stringify(saved.body));
 const {snapshot,record}=saved.body;assert.equal(snapshot.draft.raceId,'narn');assert.equal(snapshot.valuation.totalCP,625);assert.equal(snapshot.approved,false);assert.equal(snapshot.automaticCombatReady,false);
 const modified={...d,operations:[{type:'edit-system',id:'sensors',field:'iconValue',value:9}]};
 const rev=await call('/shipyard/'+record.id+'/revisions','POST',{draft:modified,expectedRevision:1});assert.equal(rev.status,201,JSON.stringify(rev.body));assert.equal(rev.body.snapshot.valuation.totalCP,null);
 assert.equal((await call('/shipyard','POST',{draft:d,modelId:'centauri-primus-v3-2e-sf'})).status,400);
 assert.equal((await call('/shipyard/'+record.id+'/revisions/1')).body.snapshot.valuation.totalCP,625);
 const approval=await call('/shipyard/'+record.id+'/revisions/1/approval','POST',{confirmed:true,combatPoints:625,reviewNote:'Attempting an unapproved Narn activation'});assert.ok(approval.status>=400);
});
