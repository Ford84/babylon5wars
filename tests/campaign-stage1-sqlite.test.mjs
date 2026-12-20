import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createCampaign,campaignRoll,canonical,encodedState} from '../shared/campaign-state.mjs';
import {insertCampaign,loadCampaign,applyCampaignCommand} from '../worker/campaign-persistence.mjs';
const migration=readFileSync(new URL('../migrations/20261214_tactical_campaigns.sql',import.meta.url),'utf8');
function adapter(db){return {prepare(sql){return {bind(...args){const stmt=db.prepare(sql);return {async first(){return stmt.get(...args)??null},async run(){return {meta:{changes:Number(stmt.run(...args).changes)}}}}}}}}}
const fixture=()=>createCampaign({id:'c1',name:'Fixture',ownerId:'p1',playerIds:['p2'],year:2259,seed:42});
test('real SQLite: additive migration and SQL invariants',()=>{
 const db=new DatabaseSync(':memory:');try{
 db.exec("CREATE TABLE games(id TEXT PRIMARY KEY); INSERT INTO games VALUES('existing');"+migration);
 const insert=db.prepare('INSERT INTO tactical_campaigns(id,revision,state_json) VALUES(?,?,?)');
 const s=fixture();assert.equal(insert.run(s.id,0,JSON.stringify(s)).changes,1);
 assert.throws(()=>insert.run('wrong',0,JSON.stringify(s)));
 assert.throws(()=>insert.run('bad',0,'invalid JSON'));
 assert.throws(()=>insert.run('c2',1,JSON.stringify({...s,id:'c2'})));
 assert.throws(()=>insert.run('c2',0,JSON.stringify({...s,id:'c2',schemaVersion:2})));
 assert.equal(db.prepare('SELECT id FROM games').get().id,'existing');
 }finally{db.close()}
});
test('real SQLite: persistence roundtrip, reopen, CAS and access control',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'b5w-campaign-'));const path=join(dir,'campaign.sqlite');let db;
 try{
 db=new DatabaseSync(path);db.exec("CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('p1'),('p2');"+migration);
 await assert.rejects(insertCampaign(adapter(db),{...fixture(),id:'bad',participants:[{id:'p1',role:'owner'},{id:'missing',role:'player'}],resources:[{id:'p1',ep:0,cp:0},{id:'missing',ep:0,cp:0}]},'p1'),{code:'unknown-participant'});
 await insertCampaign(adapter(db),fixture(),'p1');db.close();db=new DatabaseSync(path);
 const store=adapter(db);assert.equal((await loadCampaign(store,'c1','p2')).revision,0);
 await assert.rejects(loadCampaign(store,'c1','outsider'),{code:'not-found'});
 const args={campaignId:'c1',actorId:'p1',expectedRevision:0,commandId:'cmd1',command:{type:'fixture'}};
 const reduce=s=>{s.resources[0].ep+=2;campaignRoll(s,10)};
 const results=await Promise.allSettled([applyCampaignCommand(store,args,reduce),applyCampaignCommand(store,{...args,commandId:'cmd2'},reduce)]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 assert.equal(results.find(r=>r.status==='rejected').reason.code,'stale-revision');
 const accepted=results[0].status==='fulfilled'?args:{...args,commandId:'cmd2'};
 db.close();db=new DatabaseSync(path);const reopened=adapter(db);
 assert.equal((await applyCampaignCommand(reopened,accepted,reduce)).duplicate,true);
 assert.equal((await loadCampaign(reopened,'c1','p1')).resources[0].ep,2);
 const stored=JSON.parse(db.prepare('SELECT state_json FROM tactical_campaigns WHERE id=?').get('c1').state_json);
 assert.equal(stored.rolls.length,1);assert.equal(stored.receipts.length,1);
 }finally{db?.close();rmSync(dir,{recursive:true,force:true})}
});

 test('real SQLite: compact command receipts retain legacy replay, ownership and payload mismatch checks',async()=>{
 const db=new DatabaseSync(':memory:');try{
 db.exec("CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('p1'),('p2');"+migration);
 const store=adapter(db),s=fixture(),command={type:'fixture',payload:'é'.repeat(5000)},args={campaignId:'c1',actorId:'p1',expectedRevision:0,commandId:'legacy',command};
 await insertCampaign(store,s,'p1');const old={...s,revision:1,receipts:[{actorId:'p1',commandId:'legacy',fingerprint:canonical(command),revision:1}]};
 db.prepare('UPDATE tactical_campaigns SET revision=?,state_json=? WHERE id=?').run(1,encodedState(old),s.id);
 const reduce=x=>{x.resources[0].ep++};
 assert.equal((await applyCampaignCommand(store,args,reduce)).duplicate,true);
 await assert.rejects(applyCampaignCommand(store,{...args,expectedRevision:1,commandId:'too-large'},reduce),/command too large/);
 const fresh={...args,command:{type:'fixture',payload:'x'.repeat(7000)},expectedRevision:1,commandId:'fresh'};await applyCampaignCommand(store,fresh,reduce);
 const saved=JSON.parse(db.prepare('SELECT state_json FROM tactical_campaigns WHERE id=?').get(s.id).state_json);
 assert.equal(saved.receipts.length,2);assert.ok(saved.receipts.every(r=>/^sha256:[a-f0-9]{64}$/.test(r.fingerprint)));assert.equal(saved.receipts[0].revision,1);
 assert.equal((await applyCampaignCommand(store,args,reduce)).duplicate,true);
 assert.equal((await applyCampaignCommand(store,fresh,reduce)).duplicate,true);
 await assert.rejects(applyCampaignCommand(store,{...args,command:{type:'fixture',payload:'changed'}},reduce),{code:'command-id-reused'});
 assert.equal((await loadCampaign(store,s.id,'p1')).resources[0].ep,1);
 }finally{db.close()}
});
 test('snapshot limit counts UTF-8 bytes, not JavaScript code units',()=>{
 const s=fixture();s.journal.push({type:'fixture',audience:['p1'],message:'é'.repeat(225000)});
 assert.ok(JSON.stringify(s).length<450000);assert.throws(()=>encodedState(s),/snapshot limit/);
});
