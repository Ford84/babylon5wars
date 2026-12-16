import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createCampaign,copy,campaignRoll,encodedState} from '../shared/campaign-state.mjs';
import {insertCampaign,readCampaign,loadCampaign,applyCampaignCommand} from '../worker/campaign-persistence.mjs';
import {PAGE_BYTES,MAX_SNAPSHOT_BYTES,encodeCampaignStorage,writeCampaignSnapshot,campaignSnapshotStatements} from '../worker/campaign-snapshot-storage.mjs';
const migrations=['20261214_tactical_campaigns.sql','20261215_campaign_battle_links.sql','20261216_campaign_snapshot_pages.sql'].map(f=>readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8')).join('\n');
const schema="PRAGMA foreign_keys=ON; CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('p1'),('p2'); CREATE TABLE games(id TEXT PRIMARY KEY,status TEXT,revision INTEGER); CREATE TABLE battle_states(game_id TEXT PRIMARY KEY,revision INTEGER);";
const fixture=()=>createCampaign({id:'long-save',name:'Long campaign',ownerId:'p1',playerIds:['p2'],year:2259,seed:42});
function adapter(raw,{failAt=-1,beforePages=null}={}){
 return {prepare(sql){return {bind(...args){return {sql,args,async first(){return raw.prepare(sql).get(...args)??null;},async all(){if(beforePages&&sql.includes('FROM campaign_snapshot_pages'))await beforePages();return {results:raw.prepare(sql).all(...args)};},async run(){return {meta:{changes:Number(raw.prepare(sql).run(...args).changes)}};}};}};},
  async batch(statements){raw.exec('BEGIN');try{const r=statements.map((s,i)=>{if(i===failAt)throw Error('Injected page write failure');return {meta:{changes:Number(raw.prepare(s.sql).run(...s.args).changes)}};});raw.exec('COMMIT');return r;}catch(e){raw.exec('ROLLBACK');throw e;}}};
}
const row=db=>db.prepare('SELECT revision,state_json FROM tactical_campaigns WHERE id=?').get('long-save');
const pageCount=db=>db.prepare('SELECT count(*) AS n FROM campaign_snapshot_pages').get().n;
const args=(revision,commandId,actorId='p1')=>({campaignId:'long-save',actorId,expectedRevision:revision,commandId,command:{type:'fixture'}});
const step=s=>{s.resources[0].ep++;campaignRoll(s,20);};
test('real SQLite: legacy migration, multi-megabyte Unicode history, reopen, private views and exact command replay',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'b5w-paged-')),path=join(dir,'campaign.sqlite');let raw;
 try{
  raw=new DatabaseSync(path);raw.exec(schema+migrations);
  await insertCampaign(adapter(raw),fixture(),'p1');
  await applyCampaignCommand(adapter(raw),args(0,'old-command'),step);
  assert.equal(pageCount(raw),0);assert.ok(JSON.parse(row(raw).state_json).receipts);
  const original=await readCampaign(adapter(raw),'long-save','p1');
  const grow=s=>{for(let i=0;i<1000;i++){s.journal.push({type:'public',audience:['p1','p2'],message:'pulse '+i+' — '+('🛰️é\uFEFF'.repeat(200))});s.journal.push({type:'secret',audience:['p2'],message:'Hidden '+i});campaignRoll(s,10);}step(s);};
  await applyCampaignCommand(adapter(raw),args(1,'grow'),grow);
  const manifest=JSON.parse(row(raw).state_json),count=pageCount(raw);
  assert.ok(manifest._storage.byteCount>1500000);assert.ok(count>3);
  assert.equal(manifest._storage.pageCount,count);assert.equal(manifest.name,'Long campaign');assert.equal(manifest.journal,undefined);
  assert.ok(raw.prepare('SELECT max(length(CAST(payload AS BLOB))) AS n FROM campaign_snapshot_pages').get().n<=PAGE_BYTES);
  raw.close();raw=new DatabaseSync(path);
  const store=adapter(raw),s=await readCampaign(store,'long-save','p1');
  assert.equal(s.journal.length,2000);assert.equal(s.rolls.length,1002);assert.equal(s.receipts.length,2);assert.deepEqual(s.rolls[0],original.rolls[0]);assert.equal(s.journal[0].message,'pulse 0 — '+('🛰️é\uFEFF'.repeat(200)));
  assert.equal((await loadCampaign(store,'long-save','p1')).journal.length,1000);assert.equal((await loadCampaign(store,'long-save','p2')).journal.length,2000);
  await assert.rejects(loadCampaign(store,'long-save','outsider'),{code:'not-found'});
  assert.equal((await applyCampaignCommand(store,args(0,'old-command'),step)).duplicate,true);
  await assert.rejects(applyCampaignCommand(store,{...args(0,'old-command'),command:{type:'changed'}},step),{code:'command-id-reused'});
  const race=await Promise.allSettled([applyCampaignCommand(store,args(2,'race-a'),step),applyCampaignCommand(store,args(2,'race-b'),step)]);
  assert.equal(race.filter(x=>x.status==='fulfilled').length,1);assert.equal(race.find(x=>x.status==='rejected').reason.code,'stale-revision');assert.equal(row(raw).revision,3);
  assert.equal(raw.prepare('SELECT count(DISTINCT revision) AS n FROM campaign_snapshot_pages').get().n,1);
  const before=await readCampaign(store,'long-save','p1');const saved=copy(row(raw));
  await assert.rejects(applyCampaignCommand(adapter(raw,{failAt:1}),args(3,'failed'),step),/Injected page write failure/);
  assert.deepEqual(copy(row(raw)),saved);assert.deepEqual(await readCampaign(store,'long-save','p1'),before);
  // Logical history is never discarded by the storage layer. A trusted
  // fixture can deliberately replace it to exercise the inline return path.
  await applyCampaignCommand(store,args(3,'fixture-shrink'),s=>{s.journal=[];});
  assert.equal(pageCount(raw),0);assert.equal((await readCampaign(store,'long-save','p1')).receipts.length,4);
 }finally{raw?.close();rmSync(dir,{recursive:true,force:true});}
});
test('real SQLite: missing/corrupt pages fail closed and a concurrent manifest read retries',async()=>{
 const raw=new DatabaseSync(':memory:');try{
  raw.exec(schema+migrations);await insertCampaign(adapter(raw),fixture(),'p1');
  await applyCampaignCommand(adapter(raw),args(0,'grow'),s=>{s.journal.push({type:'fixture',audience:['p1'],message:'é'.repeat(350000)});});
  const old=await readCampaign(adapter(raw),'long-save','p1');let advanced=false;
  const race=adapter(raw,{beforePages:async()=>{if(advanced)return;advanced=true;const next=copy(old);next.revision++;next.resources[0].ep=5;await writeCampaignSnapshot(adapter(raw),next,old.revision,await encodeCampaignStorage(next));}});
  assert.equal((await readCampaign(race,'long-save','p1')).revision,2);
  const data=raw.prepare('SELECT payload FROM campaign_snapshot_pages WHERE campaign_id=? AND revision=2 AND page_no=0').get('long-save').payload;
  raw.prepare('UPDATE campaign_snapshot_pages SET payload=? WHERE campaign_id=? AND revision=2 AND page_no=0').run(data.replace('Long campaign','Wrong campaig'),'long-save');
  await assert.rejects(readCampaign(adapter(raw),'long-save','p1'),{code:'corrupt-state'});
  raw.prepare('DELETE FROM campaign_snapshot_pages WHERE campaign_id=? AND revision=2 AND page_no=0').run('long-save');
  await assert.rejects(readCampaign(adapter(raw),'long-save','p1'),{code:'corrupt-state'});
 }finally{raw.close();}
});
test('real SQLite: paged encounter manifest preserves SQL battle link guard and finished-revision atomicity',async()=>{
 const raw=new DatabaseSync(':memory:');try{
  raw.exec(schema+migrations);const s=fixture();s.revision=3;s.pulse=1;s.status='awaiting-battle';
  const location={kind:'system',systemId:'sys',hexId:'hex'};s.systems=[{id:'sys',name:'System',hexes:[{id:'hex',q:0,r:0}]}];s.taskForces=['a','b'].map((id,i)=>({id,ownerId:'p'+(i+1),location,mission:'combat'}));s.units=s.taskForces.map((f,i)=>({id:'unit-'+i,ownerId:f.ownerId,taskForceId:f.id,catalogId:'fixture',kind:'ship',condition:{initial:true}}));
  s.movement={locked:[],encounters:[{id:'encounter',pulse:1,status:'battle-requested',location,taskForceIds:['a','b'],decisions:[{ownerId:'p1',choice:'fight'},{ownerId:'p2',choice:null}]}]};
  raw.prepare('INSERT INTO tactical_campaigns(id,revision,state_json) VALUES(?,?,?)').run(s.id,s.revision,encodedState(s));
  const next=copy(s);next.revision++;next.journal.push({type:'fixture',audience:['p2'],message:'x'.repeat(900000)});const encoded=await encodeCampaignStorage(next);
  const statements=campaignSnapshotStatements(adapter(raw),next,s.revision,encoded);
  await assert.rejects(adapter(raw).batch(statements.slice(1)),/snapshot incomplete/);assert.equal(pageCount(raw),0);assert.equal(row(raw).revision,3);
  assert.equal((await writeCampaignSnapshot(adapter(raw),next,s.revision,encoded)).meta.changes,1);
  raw.exec("INSERT INTO games VALUES('game','active',1); INSERT INTO battle_states VALUES('game',1);");
  const link=raw.prepare('INSERT INTO campaign_battle_links VALUES(?,?,?,?)');
  assert.throws(()=>link.run(s.id,'encounter','game',3),/revision conflict/);assert.throws(()=>link.run(s.id,'missing','game',4),/revision conflict/);link.run(s.id,'encounter','game',4);
  const after=copy(next);after.revision++;const afterEncoded=await encodeCampaignStorage(after),oldCount=pageCount(raw);
  assert.equal((await writeCampaignSnapshot(adapter(raw),after,4,afterEncoded,{gameId:'game',battleRevision:1})).meta.changes,0);assert.equal(pageCount(raw),oldCount);assert.equal(row(raw).revision,4);
  raw.exec("UPDATE games SET status='finished',revision=2; UPDATE battle_states SET revision=2;");
  assert.equal((await writeCampaignSnapshot(adapter(raw),after,4,afterEncoded,{gameId:'game',battleRevision:1})).meta.changes,0);
  assert.equal((await writeCampaignSnapshot(adapter(raw),after,4,afterEncoded,{gameId:'game',battleRevision:2})).meta.changes,1);assert.equal(row(raw).revision,5);assert.deepEqual(await readCampaign(adapter(raw),s.id,'p1'),after);
  const oversized=copy(s);oversized.journal.push({type:'fixture',audience:['p1'],message:'x'.repeat(MAX_SNAPSHOT_BYTES)});await assert.rejects(encodeCampaignStorage(oversized),/storage safety limit/);
  const near=copy(after);near.revision++;near.journal=[{type:'fixture',audience:['p1'],message:'x'.repeat(11998000)}];const nearEncoded=await encodeCampaignStorage(near);assert.ok(nearEncoded.pages.length>=30);assert.equal((await writeCampaignSnapshot(adapter(raw),near,5,nearEncoded)).meta.changes,1);assert.deepEqual(await readCampaign(adapter(raw),near.id,'p1'),near);
 }finally{raw.close();}
});
