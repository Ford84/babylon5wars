import {applyGrandCampaignService,bindGrandCampaignCatalogue} from '../worker/grand-campaign-persistence.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createGrandCampaign} from '../shared/grand-campaign-state.mjs';
import {createCampaign,validateCampaign} from '../shared/campaign-state.mjs';
import {insertGrandCampaign,acceptGrandCampaign,registerGrandCampaignTacticalUnit,
 recordGrandCampaignAdministration,submitGrandTacticalRecordCommand,settleGrandCampaignTacticalRecord,
 adjudicateGrandCampaignBattleExperience,backfillGrandCampaignCrewRoster,loadGrandCampaign,reviewGrandCampaignRestorationRecord} from '../worker/grand-campaign-persistence.mjs';

function database(path=':memory:',initialise=true){
 const sql=new DatabaseSync(path);
 sql.exec('PRAGMA foreign_keys=ON');
 if(initialise) {
 sql.exec("PRAGMA foreign_keys=ON; CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('owner'),('player'),('other'); CREATE TABLE games(id TEXT PRIMARY KEY,status TEXT,revision INTEGER); CREATE TABLE battle_states(game_id TEXT PRIMARY KEY,revision INTEGER,state_json TEXT);");
 for(const f of ['20261218_grand_campaigns.sql','20261214_tactical_campaigns.sql','20261219_grand_campaign_tactical_links.sql'])
  sql.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
 }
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
async function setup({structural=false,path=':memory:'}={}){
 const db=database(path);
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
 if(structural){
  const catalogId='centauri-primus-v3-2e-sf',profile=hullProfile(catalogId);
  c.units[0].catalogId=catalogId;c.units[0].dataRevision=profile.dataRevision??null;
  c.units[0].condition={version:1,condition:{damage:{tracks:Object.fromEntries(
   profile.scs.systems.filter(x=>x.kind==='structure').map(x=>[x.id,{marked:x.section==='primary'?3:x.section==='forward'?2:0}])
  )},otherState:'preserve'}};
  c.battleLinks[0].outcomes[0].catalogId=catalogId;
  c.battleLinks[0].outcomes[0].condition={...structuredClone(c.units[0].condition),
   catalogId,dataRevision:c.units[0].dataRevision};
  c.units[0].condition={initial:true};
 }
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
const certifyService=(db,revision,reviewId)=>applyGrandCampaignService(db,'grand',revision,{
 id:'cert-'+reviewId,reviewId,authorityRef:'service-authority',conditionRef:'condition-certified',eligibilityRef:'eligibility-certified',catalogueRef:'catalogue-certified'
});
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
  assert.equal(v.tactical.units[0].status,'unavailable');
  assert.equal(v.service.reviews[0].status,'pending');
  assert.deepEqual(other.operations.jobs,[]);
  assert.deepEqual(other.service.reviews,[]);
  await certifyService(db,14,'service_job_repair');
  assert.equal((await loadGrandCampaign(db,'grand','owner')).tactical.units[0].status,'available');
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
  assert.equal((await loadGrandCampaign(db,'grand','owner')).tactical.units[0].status,'unavailable');
  await certifyService(db,18,'service_job_restore-job');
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
  assert.equal(v.tactical.units[0].status,'unavailable');
  await assert.rejects(certifyService(db,15,'service_job_convert'));
  const catalogId='centauri-primus-v3-2e-sf',profile=hullProfile(catalogId);
  const {assessGrandCatalogueIdentity}=await import('../shared/grand-campaign-service.mjs');
  const evidence={structures:{records:[{unitId:'strategic-1',catalogId:'old-hull',dataRevision:1}]}};
  assert.equal(assessGrandCatalogueIdentity(evidence,'strategic-1',catalogId,profile.dataRevision),'provenance-conflict');
  assert.equal(assessGrandCatalogueIdentity(evidence,'strategic-1','old-hull',1),'identity-compatible');
  assert.equal(assessGrandCatalogueIdentity(evidence,'strategic-1',catalogId,-1),'invalid-identity');
  assert.equal(v.service.reviews[0].catalogueIdentity,'awaiting-attestation');
  const binding={id:'bind-convert',reviewId:'service_job_convert',authorityRef:'authority',
   catalogueRef:'catalogue-certified',catalogId,dataRevision:profile.dataRevision??null};
  await assert.rejects(bindGrandCampaignCatalogue(db,'grand',15,{...binding,dataRevision:99999}));
  await assert.rejects(bindGrandCampaignCatalogue(db,'grand',15,{...binding,catalogId:'missing-hull'}));
  assert.equal(await bindGrandCampaignCatalogue(db,'grand',15,binding),16);
  assert.equal(await bindGrandCampaignCatalogue(db,'grand',0,binding),16);
  await assert.rejects(bindGrandCampaignCatalogue(db,'grand',16,{...binding,authorityRef:'changed'}));
  await assert.rejects(applyGrandCampaignService(db,'grand',16,{id:'wrong-cert',reviewId:'service_job_convert',
   authorityRef:'authority',conditionRef:'condition',eligibilityRef:'eligibility',catalogueRef:'wrong'}));
  const {checkGrandCatalogueMapping}=await import('../shared/grand-campaign-service.mjs');
  const snapshot=JSON.parse(db.sql.prepare('SELECT state_json FROM grand_campaigns WHERE id=?').get('grand').state_json);
  assert.doesNotThrow(()=>checkGrandCatalogueMapping(snapshot,'strategic-1',{catalogId,dataRevision:profile.dataRevision}));
  assert.throws(()=>checkGrandCatalogueMapping(snapshot,'strategic-1',{catalogId:'wrong',dataRevision:profile.dataRevision}));
  await certifyService(db,16,'service_job_convert');
  assert.equal((await loadGrandCampaign(db,'grand','player')).tactical.units[0].status,'available');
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

import {applyGrandCampaignCustody} from '../worker/grand-campaign-persistence.mjs';
async function reviewedForeignWreck(db){
 const definition=structuredClone(operationDefinition);
 definition.facilities.push({id:'beta-yard',empireId:'beta',systemId:'east',kind:'shipyard',classes:['cruiser']},
  {id:'beta-factory',empireId:'beta',systemId:'east',kind:'factory',classes:[]});
 await applyGrandCampaignOperation(db,'grand',8,{type:'initialise',definition});
 await reviewGrandCampaignSalvageRecord(db,'grand',9,{...base,id:'so',type:'open',caseId:'sal'});
 await reviewGrandCampaignSalvageRecord(db,'grand',10,{...decide,id:'sd',caseId:'sal',recoveryRef:'recovery'});
}
const custodyOrder={id:'custody-order',transferId:'transfer',authorityRef:'review',
 caseId:'sal',recipient:'beta',tugReceipt:'tug',disposition:'retain',proceeds100:0,retentionRef:'eligible'};
test('foreign retention transfers strategic custody without transferring the original crew',async()=>{
 const db=await setup();
 try{
  await reviewedForeignWreck(db);
  await assert.rejects(applyGrandCampaignCustody(db,'grand',11,{...custodyOrder,recipient:'alpha'}));
  await assert.rejects(applyGrandCampaignCustody(db,'grand',11,{...custodyOrder,retentionRef:null}));
  await applyGrandCampaignCustody(db,'grand',11,custodyOrder);
  assert.equal(await applyGrandCampaignCustody(db,'grand',0,custodyOrder),12);
  await assert.rejects(applyGrandCampaignCustody(db,'grand',12,{...custodyOrder,id:'again',transferId:'again'}));
  const original=await loadGrandCampaign(db,'grand','owner'),recipient=await loadGrandCampaign(db,'grand','player');
  assert.equal(original.tactical.units.length,0);
  const transferred=recipient.tactical.units.find(u=>u.id==='strategic-0');
  assert.equal(transferred.status,'unavailable');assert.equal(transferred.crewId,null);
  assert.equal(original.administration.crews.find(c=>c.id==='crew-0').unitId,null);
  assert.equal(recipient.custody.transfers[0].role,'recipient');
  assert.equal(original.custody.transfers[0].retentionRef,undefined);
  await reviewGrandCampaignRestorationRecord(db,'grand',12,{...base,empireId:'beta',id:'ro',type:'open',caseId:'rest'});
  await reviewGrandCampaignRestorationRecord(db,'grand',13,{...decide,id:'rd',caseId:'rest'});
  assert.equal((await loadGrandCampaign(db,'grand','player')).restoration.cases[0].empireId,'beta');
  await applyGrandCampaignOperation(db,'grand',14,{type:'buy-points',id:'buy-beta',
   authorityRef:'factory-review',empireId:'beta',facilityId:'beta-factory',points:5});
  await applyGrandCampaignOperation(db,'grand',15,{type:'start',id:'restore-start',jobId:'restore',
   kind:'restoration',caseId:'rest',authorityRef:'order',facilityId:'beta-yard'});
  await advanceGrandCampaignTurn(db,'grand',16,1);
  assert.equal((await loadGrandCampaign(db,'grand','player')).tactical.units.find(u=>u.id==='strategic-0').status,'unavailable');
  await certifyService(db,17,'service_job_restore');
  assert.equal((await loadGrandCampaign(db,'grand','player')).tactical.units.find(u=>u.id==='strategic-0').status,'available');
 }finally{db.close();}
});
test('foreign sale credits only the recipient and prevents later recovery',async()=>{
 const db=await setup();
 try{
  await reviewedForeignWreck(db);
  await applyGrandCampaignCustody(db,'grand',11,{...custodyOrder,disposition:'sell',proceeds100:250,retentionRef:null});
  const recipient=await loadGrandCampaign(db,'grand','player'),original=await loadGrandCampaign(db,'grand','owner');
  assert.equal(recipient.tactical.units.find(u=>u.id==='strategic-0').status,'disposed');
  assert.equal(recipient.economy.ledger.filter(x=>x.id==='disposal:custody_transfer').length,1);
  assert.equal(original.economy.ledger.some(x=>x.id==='disposal:custody_transfer'),false);
  await assert.rejects(reviewGrandCampaignRestorationRecord(db,'grand',12,{...base,empireId:'beta',id:'ro',type:'open',caseId:'rest'}));
 }finally{db.close();}
});
test('custody rejects stale battle evidence without posting proceeds',async()=>{
 const db=await setup();
 try{
  await reviewedForeignWreck(db);
  db.sql.exec("UPDATE battle_states SET revision=3 WHERE game_id='game'");
  await assert.rejects(applyGrandCampaignCustody(db,'grand',11,{...custodyOrder,disposition:'sell',proceeds100:250,retentionRef:null}));
  const original=await loadGrandCampaign(db,'grand','owner');
  assert.equal(original.revision,11);assert.equal(original.custody,null);
 }finally{db.close();}
});
test('tactical structural evidence survives restoration and is prepared for the next campaign',async()=>{
 const db=await setup({structural:true});
 try{
  const snapshot=()=>JSON.parse(db.sql.prepare('SELECT state_json FROM grand_campaigns WHERE id=?').get('grand').state_json);
  let s=snapshot();
  assert.equal(s.structures.records[0].original.reduce((n,t)=>n+t.marked,0),5);
  assert.equal(s.structures.records[0].sourceRevision,1);
  const next=tactical();next.id='next';
  const old=JSON.parse(db.sql.prepare('SELECT state_json FROM tactical_campaigns WHERE id=?').get('local').state_json);
  next.units[0].catalogId=old.units[0].catalogId;next.units[0].dataRevision=old.units[0].dataRevision;
  next.units[0].condition=structuredClone(old.battleLinks[0].outcomes[0].condition);
  for(const t of Object.values(next.units[0].condition.condition.damage.tracks))t.marked=0;
  db.sql.prepare('INSERT INTO tactical_campaigns(id,revision,state_json) VALUES(?,?,?)').run(next.id,next.revision,JSON.stringify(next));
  const mapping=[{unitId:'strategic-0',tacticalUnitId:'unit-0'}];
  await assert.rejects(submitGrandTacticalRecordCommand(db,'grand','owner',8,
   {id:'proposal-next',type:'propose',campaignId:'next',systemId:'west',unitMap:mapping}));
  await submitGrandTacticalRecordCommand(db,'grand','owner',8,
   {id:'prepare',type:'prepare-structure',campaignId:'next',unitMap:mapping});
  let prepared=JSON.parse(db.sql.prepare('SELECT state_json FROM tactical_campaigns WHERE id=?').get('next').state_json);
  assert.equal(prepared.units[0].condition.condition.damage.tracks.primary_structure.marked,3);
  assert.equal(prepared.units[0].condition.condition.otherState,'preserve');
  const definition=structuredClone(operationDefinition);
  await applyGrandCampaignOperation(db,'grand',8,{type:'initialise',definition});
  await reviewGrandCampaignRestorationRecord(db,'grand',9,{...base,id:'ro',type:'open',caseId:'rest'});
  await reviewGrandCampaignRestorationRecord(db,'grand',10,{...decide,id:'rd',caseId:'rest'});
  await applyGrandCampaignOperation(db,'grand',11,{type:'buy-points',id:'buy',authorityRef:'factory',
   empireId:'alpha',facilityId:'factory',points:5});
  await applyGrandCampaignOperation(db,'grand',12,{type:'start',id:'start',jobId:'rest-job',
   kind:'restoration',caseId:'rest',authorityRef:'order',facilityId:'yard'});
  await advanceGrandCampaignTurn(db,'grand',13,1);
  await certifyService(db,14,'service_job_rest-job');
  s=snapshot();
  assert.equal(s.structures.records[0].tracks.reduce((n,t)=>n+t.marked,0),0);
  assert.equal(s.structures.records[0].original.reduce((n,t)=>n+t.marked,0),5);
  await submitGrandTacticalRecordCommand(db,'grand','owner',15,
   {id:'prepare-again',type:'prepare-structure',campaignId:'next',unitMap:mapping});
  prepared=JSON.parse(db.sql.prepare('SELECT state_json FROM tactical_campaigns WHERE id=?').get('next').state_json);
  assert.equal(prepared.units[0].condition.condition.damage.tracks.primary_structure.marked,0);
  assert.equal(prepared.units[0].condition.condition.otherState,'preserve');
  await submitGrandTacticalRecordCommand(db,'grand','owner',15,
   {id:'proposal-next',type:'propose',campaignId:'next',systemId:'west',unitMap:mapping});
 }finally{db.close();}
});

import {applyCampaignStructuralSeed} from '../shared/campaign-structural-seed.mjs';
test('fresh tactical hull seed applies only verified structural marks',()=>{
 const hull=hullProfile('centauri-primus-v3-2e-sf');
 const tracks=hull.scs.systems.filter(x=>x.kind==='structure').map(x=>({
  id:x.id,section:x.section,boxes:x.boxes,marked:x.section==='primary'?3:0
 }));
 const u={catalogId:hull.id,dataRevision:hull.dataRevision,structuralSeed:{
  version:1,catalogId:hull.id,dataRevision:hull.dataRevision,tracks}};
 const ship={private_state:{trial:{condition:{damage:{tracks:Object.fromEntries(
  tracks.map(t=>[t.id,{marked:0}]))},unrelated:'preserve'}}}};
 applyCampaignStructuralSeed(u,ship,hull);
 assert.equal(ship.private_state.trial.condition.damage.tracks.primary_structure.marked,3);
 assert.equal(ship.private_state.trial.condition.unrelated,'preserve');
 assert.throws(()=>applyCampaignStructuralSeed({...u,dataRevision:99},ship,hull));
});

test('service certification rejects incomplete evidence, stale sources and reused decisions',async()=>{
 const db=await setup();
 try{
  await applyGrandCampaignOperation(db,'grand',8,{type:'initialise',definition:operationDefinition});
  await reviewGrandCampaignRestorationRecord(db,'grand',9,{...base,id:'ro',type:'open',caseId:'rest'});
  await reviewGrandCampaignRestorationRecord(db,'grand',10,{...decide,id:'rd',caseId:'rest'});
  await applyGrandCampaignOperation(db,'grand',11,{type:'buy-points',id:'buy',authorityRef:'factory',
   empireId:'alpha',facilityId:'factory',points:5});
  await applyGrandCampaignOperation(db,'grand',12,{type:'start',id:'start',jobId:'repair',
   kind:'restoration',caseId:'rest',authorityRef:'order',facilityId:'yard'});
  await advanceGrandCampaignTurn(db,'grand',13,1);
  const command={id:'cert',reviewId:'service_job_repair',authorityRef:'authority',
   conditionRef:'condition',eligibilityRef:'eligibility',catalogueRef:'catalogue'};
  await assert.rejects(applyGrandCampaignService(db,'grand',14,{...command,conditionRef:null}));
  db.sql.exec("UPDATE battle_states SET revision=3 WHERE game_id='game'");
  await assert.rejects(applyGrandCampaignService(db,'grand',14,command));
  assert.equal((await loadGrandCampaign(db,'grand','owner')).tactical.units[0].status,'unavailable');
  db.sql.exec("UPDATE battle_states SET revision=4 WHERE game_id='game'");
  assert.equal(await applyGrandCampaignService(db,'grand',14,command),15);
  assert.equal(await applyGrandCampaignService(db,'grand',0,command),15);
  await assert.rejects(applyGrandCampaignService(db,'grand',15,{...command,conditionRef:'changed'}));
 }finally{db.close();}
});
test('retained derelict cannot be certified while structural work remains',async()=>{
 const db=await setup();
 try{
  await reviewedForeignWreck(db);
  await applyGrandCampaignCustody(db,'grand',11,custodyOrder);
  await assert.rejects(certifyService(db,12,'service_custody_transfer'));
  assert.equal((await loadGrandCampaign(db,'grand','player')).service.reviews[0].status,'pending');
 }finally{db.close();}
});

import {grandVariantEligibility} from '../shared/grand-campaign-service.mjs';
test('variant relationships are directional and bound to the reviewed source',async()=>{
 const db=await setup();
 try{
  await applyGrandCampaignOperation(db,'grand',8,{type:'initialise',definition:operationDefinition});
  const snapshot=()=>JSON.parse(db.sql.prepare('SELECT state_json FROM grand_campaigns WHERE id=?').get('grand').state_json);
  const s=snapshot();
  assert.equal(grandVariantEligibility(s,'strategic-0','original','variant','variant-review'),true);
  assert.equal(grandVariantEligibility(s,'strategic-0','variant','original','variant-review'),false);
  assert.equal(grandVariantEligibility(s,'strategic-0','original','original','variant-review'),false);
  s.operations.assets[0].assetRef='variant';
  assert.equal(grandVariantEligibility(s,'strategic-0','variant','variant','variant-review'),false);
  assert.equal(grandVariantEligibility(s,'strategic-0','variant','original','variant-review'),false);
 }finally{db.close();}
});
test('legacy conversion pauses until its relationship is reviewed',async()=>{
 const db=await setup();
 try{
  const def=structuredClone(operationDefinition);
  def.facilities.push({id:'beta-dock',empireId:'beta',systemId:'east',kind:'drydock',classes:['cruiser']});
  def.assets.push({...structuredClone(def.assets[0]),unitId:'strategic-1',floatingDerelict:false});
  await applyGrandCampaignOperation(db,'grand',8,{type:'initialise',definition:def});
  await reviewGrandCampaignConversionRecord(db,'grand',9,{...base,unitId:'strategic-1',empireId:'beta',
   sourceAssetRef:'original',targetAssetRef:'variant',id:'co',type:'open',caseId:'conv'});
  await reviewGrandCampaignConversionRecord(db,'grand',10,{...decide,id:'cd',caseId:'conv'});
  await applyGrandCampaignOperation(db,'grand',11,{type:'start',id:'start',jobId:'convert',kind:'conversion',
   caseId:'conv',authorityRef:'order',facilityId:'beta-dock',targetRef:'variant',relationshipRef:'variant-review'});
  const row=db.sql.prepare('SELECT state_json FROM grand_campaigns WHERE id=?').get('grand');
  const state=JSON.parse(row.state_json);delete state.operations.jobs[0].variant;
  db.sql.prepare('UPDATE grand_campaigns SET state_json=? WHERE id=?').run(JSON.stringify(state),'grand');
  await advanceGrandCampaignTurn(db,'grand',12,1);
  await assert.rejects(applyGrandCampaignOperation(db,'grand',13,{type:'review-variant',id:'bad',
   jobId:'convert',authorityRef:'review',relationshipRef:'unknown'}));
  await applyGrandCampaignOperation(db,'grand',13,{type:'review-variant',id:'review',
   jobId:'convert',authorityRef:'review',relationshipRef:'variant-review'});
  for(let turn=2;turn<=4;turn++)await advanceGrandCampaignTurn(db,'grand',12+turn,turn);
  assert.equal((await loadGrandCampaign(db,'grand','player')).operations.jobs[0].status,'completed');
 }finally{db.close();}
});

test('13J.11 file-backed lifecycle survives reopen with private views and one settlement',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'grand-acceptance-')),path=join(dir,'campaign.sqlite');
 let db;
 const reopen=()=>{db.close();db=database(path,false);};
 const state=()=>JSON.parse(db.sql.prepare('SELECT state_json FROM grand_campaigns WHERE id=?').get('grand').state_json);
 const view=async user=>loadGrandCampaign(db,'grand',user);
 try{
  db=await setup({structural:true,path});
  const cleanup={id:'cleanup-order',jobId:'cleanup-job',authorityRef:'review',empireId:'alpha',
   linkId:'proposal',derelicts:[{unitId:'strategic-0',combatPoints:4000,evidenceRef:'catalogue-review'}]};
  await applyGrandCampaignBattlefieldCleanup(db,'grand',8,cleanup);
  reopen();
  assert.equal((await view('owner')).revision,9);
  assert.equal(await applyGrandCampaignBattlefieldCleanup(db,'grand',0,cleanup),9);
  assert.deepEqual((await view('player')).battlefieldCleanup.jobs,[]);
  await advanceGrandCampaignTurn(db,'grand',9,1);
  await advanceGrandCampaignTurn(db,'grand',10,2);
  const definition=structuredClone(operationDefinition);
  definition.facilities.push({id:'beta-yard',empireId:'beta',systemId:'east',kind:'shipyard',classes:['cruiser']},
   {id:'beta-factory',empireId:'beta',systemId:'east',kind:'factory',classes:[]});
  await applyGrandCampaignOperation(db,'grand',11,{type:'initialise',definition});
  await reviewGrandCampaignSalvageRecord(db,'grand',12,{...base,id:'so',type:'open',caseId:'sal'});
  await reviewGrandCampaignSalvageRecord(db,'grand',13,{...decide,id:'sd',caseId:'sal',recoveryRef:'recovery'});
  await applyGrandCampaignCustody(db,'grand',14,custodyOrder);
  reopen();
  assert.equal((await view('owner')).administration.crews.find(c=>c.id==='crew-0').unitId,null);
  assert.equal((await view('player')).tactical.units.find(u=>u.id==='strategic-0').crewId,null);
  assert.equal((await view('owner')).custody.transfers[0].retentionRef,undefined);
  await assert.rejects(certifyService(db,15,'service_custody_transfer'));
  await reviewGrandCampaignRestorationRecord(db,'grand',15,{...base,empireId:'beta',id:'ro',type:'open',caseId:'rest'});
  await reviewGrandCampaignRestorationRecord(db,'grand',16,{...decide,id:'rd',caseId:'rest'});
  await applyGrandCampaignOperation(db,'grand',17,{type:'buy-points',id:'buy-beta',authorityRef:'factory-review',
   empireId:'beta',facilityId:'beta-factory',points:5});
  await applyGrandCampaignOperation(db,'grand',18,{type:'start',id:'restore-start',jobId:'restore',
   kind:'restoration',caseId:'rest',authorityRef:'order',facilityId:'beta-yard'});
  await advanceGrandCampaignTurn(db,'grand',19,3);
  reopen();
  assert.equal(state().structures.records[0].tracks.reduce((n,t)=>n+t.marked,0),0);
  assert.equal(state().structures.records[0].original.reduce((n,t)=>n+t.marked,0),5);
  assert.equal((await view('player')).tactical.units.find(u=>u.id==='strategic-0').status,'unavailable');
  assert.deepEqual((await view('owner')).service.reviews,[]);
  const certificate={id:'cert-restore',reviewId:'service_job_restore',authorityRef:'authority',
   conditionRef:'condition',eligibilityRef:'eligibility',catalogueRef:'catalogue'};
  assert.equal(await applyGrandCampaignService(db,'grand',20,certificate),21);
  reopen();
  assert.equal(await applyGrandCampaignService(db,'grand',0,certificate),21);
  const recipient=await view('player'),original=await view('owner');
  assert.equal(recipient.tactical.units.find(u=>u.id==='strategic-0').status,'available');
  assert.equal(recipient.economy.ledger.filter(x=>x.id==='expense:op_buy-beta').length,0);
  assert.equal(original.tactical.units.some(u=>u.id==='strategic-0'),false);
  assert.equal(state().serviceRecords.reviews.find(r=>r.id==='service_job_restore').status,'approved');
  assert.equal(state().custody.transfers.length,1);
  assert.equal(state().operations.jobs.filter(j=>j.id==='restore'&&j.status==='completed').length,1);
 }finally{if(db)db.close();rmSync(dir,{recursive:true,force:true});}
});

test('portable condition persists during structural work and preparation',async()=>{
 const {captureGrandStructures,applyGrandStructuralWork,prepareGrandStructuralMapping,checkGrandStructuralMapping,validateGrandStructures}=await import('../shared/grand-campaign-structures.mjs');
 const hull=hullProfile('centauri-primus-v3-2e-sf');
 const tracks=Object.fromEntries(hull.scs.systems.map(x=>[x.id,{marked:x.id==='primary_structure'?3:0}]));
 const portable={version:1,initial:false,catalogId:hull.id,dataRevision:hull.dataRevision??null,sourceTurn:1,
  condition:{damage:{tracks,armourLoss:{primary_structure:1}},effects:{}},inventory:{cargo:{ore:2}},advanced:{},jump:null,fighterFlights:[],shuttles:[]};
 const c=tactical();c.units[0].catalogId=hull.id;c.units[0].dataRevision=hull.dataRevision??null;c.units[0].condition=portable;c.revision=1;
 const s={members:[{id:'owner',empireId:'alpha',status:'accepted'}],tacticalRecords:{units:[{id:'ship',empireId:'alpha',status:'available'}],
  links:[{id:'link',status:'settled',finalRevision:1,unitMap:[{unitId:'ship',tacticalUnitId:'unit-0'}]}]}};
 const saved=captureGrandStructures(s,'link',c,id=>id===hull.id?hull:null);
 assert.equal(saved.structures.records[0].portableCondition.condition.damage.armourLoss.primary_structure,1);
 const original=structuredClone(portable);
 assert.deepEqual(saved.structures.records[0].originalPortableCondition,original);
 assert.notEqual(saved.structures.records[0].originalPortableCondition,saved.structures.records[0].portableCondition);
 applyGrandStructuralWork(saved,'ship',2);
 assert.deepEqual(saved.structures.records[0].originalPortableCondition,original);
 assert.deepEqual(portable,original);
 const reopened=JSON.parse(JSON.stringify(saved));
 assert.deepEqual(reopened.structures.records[0].originalPortableCondition,original);
 assert.doesNotThrow(()=>validateGrandStructures(reopened));
 const legacy=structuredClone(reopened);delete legacy.structures.records[0].originalPortableCondition;
 assert.doesNotThrow(()=>validateGrandStructures(legacy));
 const invalid=structuredClone(reopened);invalid.structures.records[0].originalPortableCondition.condition.damage.tracks.primary_structure.marked=0;
 assert.throws(()=>validateGrandStructures(invalid));
 const next=tactical();next.units[0].catalogId=hull.id;next.units[0].dataRevision=hull.dataRevision??null;
 prepareGrandStructuralMapping(saved,'owner',next,[{unitId:'ship',tacticalUnitId:'unit-0'}]);
 assert.equal(next.units[0].condition.condition.damage.tracks.primary_structure.marked,1);
 assert.equal(next.units[0].condition.condition.damage.armourLoss.primary_structure,1);
 assert.equal(next.units[0].condition.inventory.cargo.ore,2);
 assert.doesNotThrow(()=>checkGrandStructuralMapping(saved,'ship',next.units[0]));
 next.units[0].condition.condition.damage.armourLoss.primary_structure=0;
 assert.deepEqual(saved.structures.records[0].originalPortableCondition,original);
 assert.throws(()=>checkGrandStructuralMapping(saved,'ship',next.units[0]));
});
