import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createGrandCampaign} from '../shared/grand-campaign-state.mjs';
import {createCampaign,validateCampaign} from '../shared/campaign-state.mjs';
import {insertGrandCampaign,acceptGrandCampaign,registerGrandCampaignTacticalUnit,
 recordGrandCampaignAdministration,submitGrandTacticalRecordCommand,settleGrandCampaignTacticalRecord,
 adjudicateGrandCampaignBattleExperience,backfillGrandCampaignCrewRoster,loadGrandCampaign,reviewGrandCampaignSalvageRecord} from '../worker/grand-campaign-persistence.mjs';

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
  outcomes:c.units.map(u=>({campaignUnitId:u.id,originalOwnerId:u.ownerId,ownerId:u.ownerId,taskForceId:u.taskForceId,disposition:'survived'}))}];
 validateCampaign(c);
 db.sql.prepare('UPDATE tactical_campaigns SET revision=?,state_json=? WHERE id=?').run(c.revision,JSON.stringify(c),c.id);
 db.sql.exec("INSERT INTO games VALUES('game','finished',4); INSERT INTO battle_states VALUES('game',4,'{}');");
 await settleGrandCampaignTacticalRecord(db,'grand','owner',7,'proposal');
 return db;
}

const open={id:'sal-open',type:'open',caseId:'sal-case',linkId:'proposal',
 unitId:'strategic-0',empireId:'alpha',authorityRef:'review-request'};
const decide={id:'sal-decision',type:'decide',caseId:'sal-case',decision:'approved',
 authorityRef:'review-decision',eligibilityRef:'review-evidence',recoveryRef:'external-recovery'};
test('salvage attribution preserves provenance and never creates an asset',async()=>{
 const db=await setup();try{
 await reviewGrandCampaignSalvageRecord(db,'grand',8,open);
 assert.equal(await reviewGrandCampaignSalvageRecord(db,'grand',9,decide),10);
 assert.equal(await reviewGrandCampaignSalvageRecord(db,'grand',0,decide),10);
 const a=await loadGrandCampaign(db,'grand','owner'),b=await loadGrandCampaign(db,'grand','player');
 assert.equal(a.salvage.cases[0].recoveryRef,'external-recovery');
 assert.equal(a.tactical.units.length,1);
 assert.deepEqual(b.salvage.cases,[]);
 await assert.rejects(recordGrandCampaignAdministration(db,'grand',10,
  {id:'bypass',type:'case-close',caseId:'sal-case',authorityRef:'bypass-ref',status:'closed'}));
 }finally{db.close();}
});
test('duplicate attribution, stale revisions and missing evidence fail closed',async()=>{
 const db=await setup();try{
 await assert.rejects(reviewGrandCampaignSalvageRecord(db,'grand',7,open));
 await reviewGrandCampaignSalvageRecord(db,'grand',8,open);
 await assert.rejects(reviewGrandCampaignSalvageRecord(db,'grand',9,{...open,id:'duplicate',caseId:'other-case'}));
 await assert.rejects(reviewGrandCampaignSalvageRecord(db,'grand',9,{...decide,recoveryRef:undefined}));
 await reviewGrandCampaignSalvageRecord(db,'grand',9,{...open,id:'other-open',caseId:'other-case',unitId:'strategic-1',empireId:'beta'});
 await reviewGrandCampaignSalvageRecord(db,'grand',10,decide);
 await assert.rejects(reviewGrandCampaignSalvageRecord(db,'grand',11,{...decide,id:'other-decision',caseId:'other-case'}));
 db.sql.exec("UPDATE battle_states SET revision=3 WHERE game_id='game'");
 await assert.rejects(reviewGrandCampaignSalvageRecord(db,'grand',11,{...decide,id:'reject',caseId:'other-case',decision:'rejected',recoveryRef:null}));
 const v=await loadGrandCampaign(db,'grand','player');
 assert.equal(v.salvage.cases[0].status,'pending');
 }finally{db.close();}
});
test('rejected review cannot record an attribution',async()=>{
 const db=await setup();try{
 await reviewGrandCampaignSalvageRecord(db,'grand',8,open);
 await assert.rejects(reviewGrandCampaignSalvageRecord(db,'grand',9,{...decide,decision:'rejected'}));
 await reviewGrandCampaignSalvageRecord(db,'grand',9,{...decide,decision:'rejected',recoveryRef:null});
 const v=await loadGrandCampaign(db,'grand','owner');
 assert.equal(v.salvage.cases[0].status,'rejected');
 assert.equal(v.salvage.cases[0].recoveryRef,null);
 }finally{db.close();}
});
