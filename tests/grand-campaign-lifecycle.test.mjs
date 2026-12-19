import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createGrandCampaign} from '../shared/grand-campaign-state.mjs';
import {createCampaign,validateCampaign} from '../shared/campaign-state.mjs';
import {insertGrandCampaign,acceptGrandCampaign,registerGrandCampaignTacticalUnit,
 recordGrandCampaignAdministration,submitGrandTacticalRecordCommand,settleGrandCampaignTacticalRecord,
 adjudicateGrandCampaignBattleExperience,backfillGrandCampaignCrewRoster,loadGrandCampaign,reviewGrandCampaignRestorationRecord} from '../worker/grand-campaign-persistence.mjs';

function database(){
 const sql=new DatabaseSync(':memory:');
 sql.exec("PRAGMA foreign_keys=ON; CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('owner'),('player'),('other'); CREATE TABLE games(id TEXT PRIMARY KEY,status TEXT,revision INTEGER); CREATE TABLE battle_states(game_id TEXT PRIMARY KEY,revision INTEGER,state_json TEXT);");
 for(const f of ['20261218_grand_campaigns.sql','20261214_tactical_campaigns.sql','20261219_grand_campaign_tactical_links.sql'])
  sql.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
 function prepare(q){
  function bound(a=[]){return {bind:(...x)=>bound(x),first:async()=>sql.prepare(q).get(...a)??null,
   all:async()=>({results:sql.prepare(q).all(...a)}),run:async()=>({meta:{changes:Number(sql.prepare(q).run(...a).changes)}})};}
  return bound();
 }
 return {sql,prepare,batch:async ss=>{sql.exec('BEGIN');try{const r=[];for(const s of ss)r.push(await s.run());sql.exec('COMMIT');return r;}catch(e){sql.exec('ROLLBACK');throw e;}},close:()=>sql.close()};
}
function tactical(){
 const c=createCampaign({id:'local',name:'Local',ownerId:'owner',playerIds:['player'],year:2200,seed:1});
 c.status='active';c.systems=[{id:'local-system',name:'Local',hexes:[{id:'hex',q:0,r:0}]}];
 c.taskForces=['owner','player'].map((ownerId,i)=>({id:'force-'+i,ownerId,location:{kind:'system',systemId:'local-system',hexId:'hex'}}));
 c.units=['owner','player'].map((ownerId,i)=>({id:'unit-'+i,ownerId,taskForceId:'force-'+i,catalogId:'opaque',kind:'ship',condition:{initial:true}}));
 return validateCampaign(c);
}
async function setup(){
 const db=database();
 await insertGrandCampaign(db,createGrandCampaign({id:'grand',ownerId:'owner',playerId:'player'}),'hash');
 await acceptGrandCampaign(db,'grand','player',0);
 for(const [i,empireId] of ['alpha','beta'].entries()){
  await registerGrandCampaignTacticalUnit(db,'grand',1+2*i,{id:'strategic-'+i,empireId,systemId:'west',crewId:'crew-'+i});
  await recordGrandCampaignAdministration(db,'grand',2+2*i,{id:'register-'+i,type:'crew',authorityRef:'setup',
   crewId:'crew-'+i,empireId,unitId:'strategic-'+i});
 }
 const c=tactical();
 db.sql.prepare('INSERT INTO tactical_campaigns(id,revision,state_json) VALUES(?,?,?)').run(c.id,c.revision,JSON.stringify(c));
 await submitGrandTacticalRecordCommand(db,'grand','owner',5,{id:'proposal',type:'propose',campaignId:'local',systemId:'west',unitMap:[{unitId:'strategic-0',tacticalUnitId:'unit-0'}]});
 await submitGrandTacticalRecordCommand(db,'grand','player',6,{id:'answer',type:'answer',linkId:'proposal',accept:true,unitMap:[{unitId:'strategic-1',tacticalUnitId:'unit-1'}]});
 c.status='completed';c.pulse=1;c.revision=1;c.definition.maxPulses=1;
 c.definition.objectives=[{slot:'alpha'},{slot:'beta'}];
 c.progression={evaluatedPulse:1,objectives:[{slot:'alpha',held:false,streak:0},{slot:'beta',held:false,streak:0}]};
 c.result={reason:'pulse-limit',winner:null,pulse:1};
 c.battleLinks=[{id:'encounter',encounterId:'encounter',gameId:'game',pulse:1,status:'resolved',
  taskForceIds:['force-0','force-1'],battleRevision:4,winner:'owner',craft:[],
  unitMap:c.units.map((u,i)=>({campaignUnitId:u.id,battleUnitId:'battle-unit-'+i,taskForceId:u.taskForceId,ownerId:u.ownerId})),
  outcomes:c.units.map(u=>({campaignUnitId:u.id,originalOwnerId:u.ownerId,ownerId:u.ownerId,taskForceId:u.taskForceId,disposition:u.id==='unit-0'?'abandoned':'survived'}))}];
 validateCampaign(c);
 db.sql.prepare('UPDATE tactical_campaigns SET revision=?,state_json=? WHERE id=?').run(c.revision,JSON.stringify(c),c.id);
 db.sql.exec("INSERT INTO games VALUES('game','finished',4); INSERT INTO battle_states VALUES('game',4,'{}');");
 await settleGrandCampaignTacticalRecord(db,'grand','owner',7,'proposal');
 return db;
}
import {applyGrandCampaignLifecycle,reviewGrandCampaignConversionRecord,reviewGrandCampaignSalvageRecord,
 applyGrandEconomyOperation} from '../worker/grand-campaign-persistence.mjs';

const base={unitId:'strategic-0',empireId:'alpha',linkId:'proposal',authorityRef:'review'};
const decide={type:'decide',decision:'approved',authorityRef:'decision',eligibilityRef:'eligible'};
const terms={authorityRef:'terms',turns:1,costs:[{resource:'credits',exact100:100}]};
test('certified restoration and disposal reserve assets, charge once and survive replay',async()=>{
 const db=await setup();
 try{
  await reviewGrandCampaignRestorationRecord(db,'grand',8,{...base,id:'ro',type:'open',caseId:'rest'});
  await reviewGrandCampaignRestorationRecord(db,'grand',9,{...decide,id:'rd',caseId:'rest'});
  const start={id:'rs',type:'start',jobId:'job-r',kind:'restoration',caseId:'rest',authorityRef:'start',terms};
  assert.equal(await applyGrandCampaignLifecycle(db,'grand',10,start),11);
  assert.equal(await applyGrandCampaignLifecycle(db,'grand',0,start),11);
  await assert.rejects(applyGrandCampaignLifecycle(db,'grand',11,{...start,id:'duplicate',jobId:'another'}));
  const finish={id:'rf',type:'complete',jobId:'job-r',authorityRef:'certificate'};
  await assert.rejects(applyGrandCampaignLifecycle(db,'grand',11,finish));
  await applyGrandEconomyOperation(db,'grand',11,{type:'upkeep',turn:1});
  assert.equal(await applyGrandCampaignLifecycle(db,'grand',12,finish),13);
  const owner=await loadGrandCampaign(db,'grand','owner'),other=await loadGrandCampaign(db,'grand','player');
  assert.equal(owner.tactical.units[0].status,'available');
  assert.equal(owner.lifecycle.jobs[0].status,'completed');
  assert.deepEqual(other.lifecycle.jobs,[]);
  assert.equal(owner.economy.ledger.filter(x=>x.id==='expense:life_job-r_0').length,1);
 }finally{db.close();}
});
test('reviewed salvage sale disposes once and posts the approved proceeds',async()=>{
 const db=await setup();
 try{
  await reviewGrandCampaignSalvageRecord(db,'grand',8,{...base,id:'so',type:'open',caseId:'sal'});
  await reviewGrandCampaignSalvageRecord(db,'grand',9,{...decide,id:'sd',caseId:'sal',recoveryRef:'recovered'});
  const start={id:'ss',type:'start',jobId:'job-s',kind:'salvage',caseId:'sal',authorityRef:'start',
   terms:{...terms,costs:[],disposition:'sell',proceeds100:250}};
  await applyGrandCampaignLifecycle(db,'grand',10,start);
  await applyGrandEconomyOperation(db,'grand',11,{type:'upkeep',turn:1});
  const finish={id:'sf',type:'complete',jobId:'job-s',authorityRef:'sale-certificate'};
  await applyGrandCampaignLifecycle(db,'grand',12,finish);
  assert.equal(await applyGrandCampaignLifecycle(db,'grand',0,finish),13);
  const v=await loadGrandCampaign(db,'grand','owner');
  assert.equal(v.tactical.units[0].status,'disposed');
  assert.equal(v.economy.ledger.filter(x=>x.id==='disposal:life_job-s').length,1);
  await assert.rejects(applyGrandCampaignLifecycle(db,'grand',13,{...start,id:'again',jobId:'again'}));
 }finally{db.close();}
});
test('conversion reserves availability and records only the approved strategic classification',async()=>{
 const db=await setup();
 try{
  const b={...base,unitId:'strategic-1',empireId:'beta',sourceAssetRef:'source',targetAssetRef:'target'};
  await reviewGrandCampaignConversionRecord(db,'grand',8,{...b,id:'co',type:'open',caseId:'conv'});
  await reviewGrandCampaignConversionRecord(db,'grand',9,{...decide,id:'cd',caseId:'conv'});
  const start={id:'cs',type:'start',jobId:'job-c',kind:'conversion',caseId:'conv',authorityRef:'start',terms};
  await applyGrandCampaignLifecycle(db,'grand',10,start);
  assert.equal((await loadGrandCampaign(db,'grand','player')).tactical.units[0].status,'unavailable');
  await applyGrandEconomyOperation(db,'grand',11,{type:'upkeep',turn:1});
  await applyGrandCampaignLifecycle(db,'grand',12,{id:'cf',type:'complete',jobId:'job-c',authorityRef:'certificate'});
  assert.equal((await loadGrandCampaign(db,'grand','player')).tactical.units[0].assetRef,'target');
 }finally{db.close();}
});
test('failed costs, cancelled jobs and changed evidence cannot partially settle',async()=>{
 const db=await setup();
 try{
  await reviewGrandCampaignRestorationRecord(db,'grand',8,{...base,id:'ro',type:'open',caseId:'rest'});
  await reviewGrandCampaignRestorationRecord(db,'grand',9,{...decide,id:'rd',caseId:'rest'});
  const start={id:'rs',type:'start',jobId:'job-r',kind:'restoration',caseId:'rest',authorityRef:'start',terms};
  await assert.rejects(applyGrandCampaignLifecycle(db,'grand',10,{...start,terms:{...terms,costs:[{resource:'credits',exact100:999999999}]}}));
  assert.equal((await loadGrandCampaign(db,'grand','owner')).revision,10);
  await applyGrandCampaignLifecycle(db,'grand',10,start);
  db.sql.exec("UPDATE battle_states SET revision=3 WHERE game_id='game'");
  await assert.rejects(applyGrandCampaignLifecycle(db,'grand',11,{id:'cancel',type:'cancel',jobId:'job-r',authorityRef:'cancel-cert'}));
  db.sql.exec("UPDATE battle_states SET revision=4 WHERE game_id='game'");
  await applyGrandCampaignLifecycle(db,'grand',11,{id:'cancel',type:'cancel',jobId:'job-r',authorityRef:'cancel-cert'});
  assert.equal((await loadGrandCampaign(db,'grand','owner')).lifecycle.jobs[0].status,'cancelled');
 }finally{db.close();}
});
