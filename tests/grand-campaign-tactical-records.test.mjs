import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createGrandCampaign,acceptGrandInvitation,grandCampaignView} from '../shared/grand-campaign-state.mjs';
import {createCampaign,validateCampaign} from '../shared/campaign-state.mjs';
import {insertGrandCampaign,acceptGrandCampaign,registerGrandCampaignTacticalUnit,
 submitGrandTacticalRecordCommand,settleGrandCampaignTacticalRecord,loadGrandCampaign} from '../worker/grand-campaign-persistence.mjs';

function database(){
 const sql=new DatabaseSync(':memory:');
 sql.exec("PRAGMA foreign_keys=ON; CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('owner'),('player'),('other'); CREATE TABLE games(id TEXT PRIMARY KEY,status TEXT,revision INTEGER); CREATE TABLE battle_states(game_id TEXT PRIMARY KEY,revision INTEGER,state_json TEXT);");
 for(const file of ['20261218_grand_campaigns.sql','20261214_tactical_campaigns.sql','20261219_grand_campaign_tactical_links.sql'])
  sql.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
 function prepare(query){
  function bound(args=[]){return {bind:(...a)=>bound(a),
   first:async()=>sql.prepare(query).get(...args)??null,
   all:async()=>({results:sql.prepare(query).all(...args)}),
   run:async()=>({meta:{changes:Number(sql.prepare(query).run(...args).changes)}})};}
  return bound();
 }
 return {sql,prepare,batch:async statements=>{sql.exec('BEGIN');try{
  const r=[];for(const s of statements)r.push(await s.run());sql.exec('COMMIT');return r;
 }catch(e){sql.exec('ROLLBACK');throw e;}},close:()=>sql.close()};
}
function local(){
 const c=createCampaign({id:'local',name:'Local',ownerId:'owner',playerIds:['player'],year:2200,seed:1});
 c.status='active';c.systems=[{id:'local-system',name:'Local',hexes:[{id:'hex',q:0,r:0}]}];
 c.taskForces=['owner','player'].map((ownerId,i)=>({id:'force-'+i,ownerId,location:{kind:'system',systemId:'local-system',hexId:'hex'}}));
 c.units=['owner','player'].map((ownerId,i)=>({id:'unit-'+i,ownerId,taskForceId:'force-'+i,catalogId:'opaque',kind:'ship',condition:{initial:true}}));
 return validateCampaign(c);
}
async function setup(){
 const db=database(),s=createGrandCampaign({id:'grand',ownerId:'owner',playerId:'player'});
 await insertGrandCampaign(db,s,'hash');await acceptGrandCampaign(db,'grand','player',0);
 await registerGrandCampaignTacticalUnit(db,'grand',1,{id:'strategic-a',empireId:'alpha',systemId:'west',crewId:null});
 await registerGrandCampaignTacticalUnit(db,'grand',2,{id:'strategic-b',empireId:'beta',systemId:'west',crewId:null});
 const c=local();db.sql.prepare('INSERT INTO tactical_campaigns(id,revision,state_json) VALUES(?,?,?)').run(c.id,c.revision,JSON.stringify(c));
 return {db,c};
}
const propose={id:'proposal',type:'propose',campaignId:'local',systemId:'west',unitMap:[{unitId:'strategic-a',tacticalUnitId:'unit-0'}]};
const answer={id:'answer',type:'answer',linkId:'proposal',accept:true,unitMap:[{unitId:'strategic-b',tacticalUnitId:'unit-1'}]};
test('bilateral links persist once and projections hide the other mapping',async()=>{
 const {db}=await setup();try{
 const a=await submitGrandTacticalRecordCommand(db,'grand','owner',3,propose);
 assert.equal(a.revision,4);
 await assert.rejects(submitGrandTacticalRecordCommand(db,'grand','owner',4,answer));
 await assert.rejects(submitGrandTacticalRecordCommand(db,'grand','other',4,answer));
 const b=await submitGrandTacticalRecordCommand(db,'grand','player',4,answer);
 assert.equal(b.revision,5);assert.equal(b.tactical.links[0].unitMap[0].unitId,'strategic-b');
 assert.ok(!JSON.stringify(b.tactical).includes('strategic-a'));
 assert.ok(!JSON.stringify(await loadGrandCampaign(db,'grand','owner')).includes('strategic-b'));
 assert.equal((await submitGrandTacticalRecordCommand(db,'grand','player',4,answer)).revision,5);
 assert.equal(db.sql.prepare('SELECT count(*) n FROM grand_campaign_tactical_links').get().n,1);
 }finally{db.close();}
});
test('changed tactical revision rejects consent and leaves no link',async()=>{
 const {db,c}=await setup();try{
 await submitGrandTacticalRecordCommand(db,'grand','owner',3,propose);
 c.revision++;db.sql.prepare('UPDATE tactical_campaigns SET revision=?,state_json=? WHERE id=?').run(c.revision,JSON.stringify(c),c.id);
 await assert.rejects(submitGrandTacticalRecordCommand(db,'grand','player',4,answer));
 assert.equal(db.sql.prepare('SELECT count(*) n FROM grand_campaign_tactical_links').get().n,0);
 await submitGrandTacticalRecordCommand(db,'grand','owner',4,{id:'cancel',type:'answer',linkId:'proposal',accept:false,unitMap:[]});
 }finally{db.close();}
});
test('completed records settle once with guarded revision and no public outcome input',async()=>{
 const {db,c}=await setup();try{
 await submitGrandTacticalRecordCommand(db,'grand','owner',3,propose);
 await submitGrandTacticalRecordCommand(db,'grand','player',4,answer);
 await assert.rejects(settleGrandCampaignTacticalRecord(db,'grand','owner',5,'proposal'));
 c.status='completed';c.pulse=1;c.revision=1;c.definition.maxPulses=1;
 c.definition.objectives=[{slot:'alpha'},{slot:'beta'}];
 c.progression={evaluatedPulse:1,objectives:[{slot:'alpha',held:false,streak:0},{slot:'beta',held:false,streak:0}]};
 c.result={reason:'pulse-limit',winner:null,pulse:1};validateCampaign(c);
 db.sql.prepare('UPDATE tactical_campaigns SET revision=?,state_json=? WHERE id=?').run(c.revision,JSON.stringify(c),c.id);
 await assert.rejects(settleGrandCampaignTacticalRecord(db,'grand','owner',4,'proposal'));
 assert.equal(db.sql.prepare('SELECT status FROM grand_campaign_tactical_links').get().status,'active');
 assert.equal(await settleGrandCampaignTacticalRecord(db,'grand','owner',5,'proposal'),6);
 assert.equal(await settleGrandCampaignTacticalRecord(db,'grand','player',5,'proposal'),6);
 const view=await loadGrandCampaign(db,'grand','owner');
 assert.equal(view.tactical.links[0].status,'settled');
 assert.equal(view.tactical.links[0].result.outcomes.length,1);
 const second=local();second.id='local-two';
 db.sql.prepare('INSERT INTO tactical_campaigns(id,revision,state_json) VALUES(?,?,?)').run(second.id,second.revision,JSON.stringify(second));
 const next=await submitGrandTacticalRecordCommand(db,'grand','owner',6,{...propose,id:'proposal-two',campaignId:'local-two'});
 assert.equal(next.revision,7);

 }finally{db.close();}
});
test('database guard rejects stale finished battle references atomically',async()=>{
 const {db}=await setup();try{
 await submitGrandTacticalRecordCommand(db,'grand','owner',3,propose);
 await submitGrandTacticalRecordCommand(db,'grand','player',4,answer);
 db.sql.exec("INSERT INTO games VALUES('game','finished',2); INSERT INTO battle_states VALUES('game',1,'{}');");
 await assert.rejects(db.batch([db.prepare("UPDATE grand_campaign_tactical_links SET status='settled',final_revision=0,battles_json=?,expected_grand_revision=5 WHERE link_id='proposal'").bind(JSON.stringify([{gameId:'game',revision:2}]))]));
 assert.equal(db.sql.prepare('SELECT status FROM grand_campaign_tactical_links').get().status,'active');
 }finally{db.close();}
});
