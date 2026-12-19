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

import {applyGrandCampaignOperation} from '../worker/grand-campaign-persistence.mjs';
const operationDefinition={
 facilities:[
  {id:'yard',empireId:'alpha',systemId:'west',kind:'shipyard',classes:['cruiser']},
  {id:'factory',empireId:'alpha',systemId:'west',kind:'factory',classes:[]},
  {id:'base',empireId:'alpha',systemId:'west',kind:'base',classes:['cruiser']}
 ],
 assets:[{unitId:'strategic-0',shipClass:'cruiser',structuralBlocks:5,constructionTurns:5,
  evidenceRef:'condition-review',assetRef:'original',primaryIntact:true,reactorIntact:true,floatingDerelict:true,variants:[{targetRef:'variant',relationshipRef:'variant-review'}]}]
};
test('operational scheduler purchases stock and completes structural work at a strategic boundary',async()=>{
 const db=await setup();
 try{
  await applyGrandCampaignOperation(db,'grand',8,{type:'initialise',definition:operationDefinition});
  await reviewGrandCampaignRestorationRecord(db,'grand',9,{...base,id:'ro',type:'open',caseId:'rest'});
  await reviewGrandCampaignRestorationRecord(db,'grand',10,{...decide,id:'rd',caseId:'rest'});
  const buy={type:'buy-points',id:'buy',authorityRef:'factory-review',empireId:'alpha',facilityId:'factory',points:5};
  await applyGrandCampaignOperation(db,'grand',11,buy);
  assert.equal(await applyGrandCampaignOperation(db,'grand',0,buy),12);
  await assert.rejects(applyGrandCampaignOperation(db,'grand',12,{...buy,points:4}));
  const start={type:'start',id:'start',jobId:'repair',kind:'restoration',caseId:'rest',
   authorityRef:'order',facilityId:'yard'};
  await applyGrandCampaignOperation(db,'grand',12,start);
  await assert.rejects(applyGrandCampaignLifecycle(db,'grand',13,{id:'bypass',type:'complete',jobId:'repair',authorityRef:'x'}));
  await assert.rejects(applyGrandEconomyOperation(db,'grand',13,{type:'upkeep',turn:1}));
  const {advanceGrandCampaignTurn}=await import('../worker/grand-campaign-persistence.mjs');
  await advanceGrandCampaignTurn(db,'grand',13,1);
  const v=await loadGrandCampaign(db,'grand','owner'),other=await loadGrandCampaign(db,'grand','player');
  assert.equal(v.operations.points,0);
  assert.equal(v.operations.jobs[0].status,'completed');
  assert.equal(v.tactical.units[0].status,'available');
  assert.deepEqual(other.operations.jobs,[]);
 }finally{db.close();}
});
test('recovered asset remains unavailable until restoration and cannot be disposed twice',async()=>{
 const db=await setup();
 try{
  await applyGrandCampaignOperation(db,'grand',8,{type:'initialise',definition:operationDefinition});
  await reviewGrandCampaignSalvageRecord(db,'grand',9,{...base,id:'so',type:'open',caseId:'sal'});
  await reviewGrandCampaignSalvageRecord(db,'grand',10,{...decide,id:'sd',caseId:'sal',recoveryRef:'recovery'});
  const start={type:'start',id:'sal-start',jobId:'sal-job',kind:'salvage',caseId:'sal',
   authorityRef:'order',disposition:'recover',proceeds100:0,tugReceipt:'tug-receipt'};
  await applyGrandCampaignOperation(db,'grand',11,start);
  const {advanceGrandCampaignTurn}=await import('../worker/grand-campaign-persistence.mjs');
  await advanceGrandCampaignTurn(db,'grand',12,1);
  const v=await loadGrandCampaign(db,'grand','owner');
  assert.equal(v.tactical.units[0].status,'unavailable');
  assert.equal(v.operations.jobs[0].status,'completed');
  await assert.rejects(applyGrandCampaignOperation(db,'grand',13,{...start,id:'again',jobId:'again'}));
  await reviewGrandCampaignRestorationRecord(db,'grand',13,{...base,id:'ro',type:'open',caseId:'rest'});
  await reviewGrandCampaignRestorationRecord(db,'grand',14,{...decide,id:'rd',caseId:'rest'});
  await applyGrandCampaignOperation(db,'grand',15,{type:'buy-points',id:'buy',authorityRef:'factory-review',
   empireId:'alpha',facilityId:'factory',points:5});
  await applyGrandCampaignOperation(db,'grand',16,{type:'start',id:'restore-start',jobId:'restore-job',
   kind:'restoration',caseId:'rest',authorityRef:'order',facilityId:'yard'});
  await advanceGrandCampaignTurn(db,'grand',17,2);
  assert.equal((await loadGrandCampaign(db,'grand','owner')).tactical.units[0].status,'available');
 }finally{db.close();}
});
test('variant work uses reviewed relationships and rounds half construction time up',async()=>{
 const db=await setup();
 try{
  const def=structuredClone(operationDefinition);
  def.facilities.push({id:'beta-dock',empireId:'beta',systemId:'east',kind:'drydock',classes:['cruiser']});
  def.assets.push({unitId:'strategic-1',shipClass:'cruiser',structuralBlocks:0,constructionTurns:5,
   evidenceRef:'condition-beta',assetRef:'original',primaryIntact:true,reactorIntact:true,floatingDerelict:false,variants:[{targetRef:'variant',relationshipRef:'variant-review'}]});
  await applyGrandCampaignOperation(db,'grand',8,{type:'initialise',definition:def});
  await reviewGrandCampaignConversionRecord(db,'grand',9,{...base,unitId:'strategic-1',empireId:'beta',
   sourceAssetRef:'original',targetAssetRef:'variant',id:'co',type:'open',caseId:'conv'});
  await reviewGrandCampaignConversionRecord(db,'grand',10,{...decide,id:'cd',caseId:'conv'});
  const start={type:'start',id:'start',jobId:'convert',kind:'conversion',caseId:'conv',authorityRef:'order',
   facilityId:'beta-dock',targetRef:'variant',relationshipRef:'variant-review'};
  await assert.rejects(applyGrandCampaignOperation(db,'grand',11,{...start,relationshipRef:'unreviewed'}));
  await applyGrandCampaignOperation(db,'grand',11,start);
  const {advanceGrandCampaignTurn}=await import('../worker/grand-campaign-persistence.mjs');
  for(let turn=1;turn<=3;turn++)await advanceGrandCampaignTurn(db,'grand',11+turn,turn);
  const v=await loadGrandCampaign(db,'grand','player');
  assert.equal(v.operations.jobs[0].status,'completed');
  assert.equal(v.lifecycle.jobs[0].dueTurn,3);
  assert.equal(v.tactical.units[0].assetRef,'variant');
 }finally{db.close();}
});
test('changed battle evidence prevents automatic completion without partial writes',async()=>{
 const db=await setup();
 try{
  await applyGrandCampaignOperation(db,'grand',8,{type:'initialise',definition:operationDefinition});
  await reviewGrandCampaignRestorationRecord(db,'grand',9,{...base,id:'ro',type:'open',caseId:'rest'});
  await reviewGrandCampaignRestorationRecord(db,'grand',10,{...decide,id:'rd',caseId:'rest'});
  await applyGrandCampaignOperation(db,'grand',11,{type:'buy-points',id:'buy',authorityRef:'factory-review',empireId:'alpha',facilityId:'factory',points:5});
  await applyGrandCampaignOperation(db,'grand',12,{type:'start',id:'start',jobId:'repair',kind:'restoration',
   caseId:'rest',authorityRef:'order',facilityId:'yard'});
  db.sql.exec("UPDATE battle_states SET revision=3 WHERE game_id='game'");
  const {advanceGrandCampaignTurn}=await import('../worker/grand-campaign-persistence.mjs');
  await assert.rejects(advanceGrandCampaignTurn(db,'grand',13,1));
  const v=await loadGrandCampaign(db,'grand','owner');
  assert.equal(v.revision,13);
  assert.equal(v.operations.jobs[0].status,'working');
 }finally{db.close();}
});

import {applyGrandCampaignBattlefieldCleanup,advanceGrandCampaignTurn} from '../worker/grand-campaign-persistence.mjs';
test('battlefield cleanup schedules complete reviewed inventory and persists once',async()=>{
 const db=await setup();
 try{
  const order={id:'cleanup-order',jobId:'cleanup-job',authorityRef:'review',
   empireId:'alpha',linkId:'proposal',
   derelicts:[{unitId:'strategic-0',combatPoints:4000,evidenceRef:'catalogue-review'}]};
  await assert.rejects(applyGrandCampaignBattlefieldCleanup(db,'grand',8,{...order,derelicts:[]}));
  await assert.rejects(applyGrandCampaignBattlefieldCleanup(db,'grand',8,{...order,derelicts:[...order.derelicts,...order.derelicts]}));
  assert.equal(await applyGrandCampaignBattlefieldCleanup(db,'grand',8,order),9);
  assert.equal(await applyGrandCampaignBattlefieldCleanup(db,'grand',0,order),9);
  await assert.rejects(applyGrandCampaignBattlefieldCleanup(db,'grand',9,{...order,jobId:'other',id:'other'}));
  await assert.rejects(applyGrandEconomyOperation(db,'grand',9,{type:'upkeep',turn:1}));
  await advanceGrandCampaignTurn(db,'grand',9,1);
  let view=await loadGrandCampaign(db,'grand','owner');
  assert.deepEqual(view.battlefieldCleanup.jobs,[{id:'cleanup-job',status:'working',dueTurn:2}]);
  assert.deepEqual((await loadGrandCampaign(db,'grand','player')).battlefieldCleanup.jobs,[]);
  await advanceGrandCampaignTurn(db,'grand',10,2);
  view=await loadGrandCampaign(db,'grand','owner');
  assert.equal(view.battlefieldCleanup.jobs[0].status,'completed');
  assert.equal(view.tactical.units[0].status,'unavailable');
 }finally{db.close();}
});
test('cleanup completion rejects changed battle evidence atomically',async()=>{
 const db=await setup();
 try{
  await applyGrandCampaignBattlefieldCleanup(db,'grand',8,{id:'order',jobId:'cleanup',
   authorityRef:'review',empireId:'alpha',linkId:'proposal',
   derelicts:[{unitId:'strategic-0',combatPoints:0,evidenceRef:'review'}]});
  db.sql.exec("UPDATE battle_states SET revision=3 WHERE game_id='game'");
  await assert.rejects(advanceGrandCampaignTurn(db,'grand',9,1));
  const view=await loadGrandCampaign(db,'grand','owner');
  assert.equal(view.revision,9);
  assert.equal(view.battlefieldCleanup.jobs[0].status,'working');
 }finally{db.close();}
});
