import {grandCampaignRoute} from '../worker/grand-campaign-routes.mjs';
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
 adjudicateGrandCampaignBattleExperience,backfillGrandCampaignCrewRoster,loadGrandCampaign,
 initialiseGrandCampaignClock,bindGrandCampaignBattleClock,syncGrandCampaignBattleClock,
 reviewGrandCampaignRestorationRecord,reviewGrandCampaignConversionRecord,reviewGrandCampaignSalvageRecord} from '../worker/grand-campaign-persistence.mjs';

function database(path,init=false){
 const sql=new DatabaseSync(path);
 if(init){
 sql.exec("PRAGMA foreign_keys=ON; CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('owner'),('player'),('other'); CREATE TABLE games(id TEXT PRIMARY KEY,status TEXT,revision INTEGER,turn INTEGER); CREATE TABLE campaign_battle_links(campaign_id TEXT,game_id TEXT UNIQUE); CREATE TABLE battle_states(game_id TEXT PRIMARY KEY,revision INTEGER,state_json TEXT);");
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
// Seed the authoritative battle boundary, without simulating battle actions.
test('13J administrative lifecycle survives reopen and rejects replay and stale evidence',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'grand-e2e-')),path=join(dir,'campaign.sqlite');
 let db=database(path,true);
 try{
 await insertGrandCampaign(db,createGrandCampaign({id:'grand',ownerId:'owner',playerId:'player'}),'hash');
 await acceptGrandCampaign(db,'grand','player',0);
 for(const [i,empireId] of ['alpha','beta'].entries()){
  await registerGrandCampaignTacticalUnit(db,'grand',1+2*i,{id:'strategic-'+i,empireId,systemId:'west',crewId:'crew-'+i});
  await recordGrandCampaignAdministration(db,'grand',2+2*i,{id:'register-'+i,type:'crew',authorityRef:'setup',
   crewId:'crew-'+i,empireId,unitId:'strategic-'+i,profile:'ship'});
 }
 const c=tactical();
 db.sql.prepare('INSERT INTO tactical_campaigns(id,revision,state_json) VALUES(?,?,?)').run(c.id,c.revision,JSON.stringify(c));
 await submitGrandTacticalRecordCommand(db,'grand','owner',5,{id:'proposal',type:'propose',campaignId:'local',systemId:'west',unitMap:[{unitId:'strategic-0',tacticalUnitId:'unit-0'}]});
 await submitGrandTacticalRecordCommand(db,'grand','player',6,{id:'answer',type:'answer',linkId:'proposal',accept:true,unitMap:[{unitId:'strategic-1',tacticalUnitId:'unit-1'}]});
 db.sql.prepare('INSERT INTO games VALUES(?,?,?,?)').run('game','active',1,1);
 db.sql.prepare('INSERT INTO battle_states VALUES(?,?,?)').run('game',1,JSON.stringify({status:'active',turn:1}));
 db.sql.prepare('INSERT INTO campaign_battle_links VALUES(?,?)').run('local','game');
 assert.equal(await initialiseGrandCampaignClock(db,'grand',7),8);
 assert.equal(await bindGrandCampaignBattleClock(db,'grand',8,'game'),9);
 db.close();db=database(path);
 assert.equal((await loadGrandCampaign(db,'grand','owner')).clock.completedSlots,0);
 db.sql.exec("UPDATE games SET status='finished',revision=4,turn=5 WHERE id='game'");
 db.sql.prepare('UPDATE battle_states SET revision=?,state_json=? WHERE game_id=?')
  .run(4,JSON.stringify({status:'finished',turn:5}),'game');
 db.sql.exec("UPDATE battle_states SET revision=3 WHERE game_id='game'");
 await assert.rejects(syncGrandCampaignBattleClock(db,'grand'));
 assert.equal((await loadGrandCampaign(db,'grand','owner')).clock.turn,0);
 db.sql.exec("UPDATE battle_states SET revision=4 WHERE game_id='game'");
 assert.equal(await syncGrandCampaignBattleClock(db,'grand'),10);
 assert.equal(await syncGrandCampaignBattleClock(db,'grand'),10);
 c.status='completed';c.pulse=1;c.revision=1;c.definition.maxPulses=1;
 c.definition.objectives=[{slot:'alpha'},{slot:'beta'}];
 c.progression={evaluatedPulse:1,objectives:[{slot:'alpha',held:false,streak:0},{slot:'beta',held:false,streak:0}]};
 c.result={reason:'pulse-limit',winner:null,pulse:1};
 c.battleLinks=[{id:'encounter',encounterId:'encounter',gameId:'game',pulse:1,status:'resolved',
  taskForceIds:['force-0','force-1'],battleRevision:4,winner:'owner',craft:[],
  unitMap:c.units.map((u,i)=>({campaignUnitId:u.id,battleUnitId:'battle-unit-'+i,taskForceId:u.taskForceId,ownerId:u.ownerId})),
  outcomes:c.units.map(u=>({campaignUnitId:u.id,originalOwnerId:u.ownerId,ownerId:u.ownerId,taskForceId:u.taskForceId,disposition:'survived'}))}];
 validateCampaign(c);
 db.sql.prepare('UPDATE tactical_campaigns SET revision=?,state_json=? WHERE id=?').run(1,JSON.stringify(c),'local');
 assert.equal(await settleGrandCampaignTacticalRecord(db,'grand','owner',10,'proposal'),11);
 const assessments=[0,1].map(i=>({gameId:'game',crewId:'crew-'+i,authorityRef:'review-'+i,
  enemyOutclassed:false,outclassed:false,defendedRefugees:false,valorRoll:0,crippledRoll:0}));
 assert.equal(await adjudicateGrandCampaignBattleExperience(db,'grand','owner',11,'proposal',assessments),12);
 const base={caseId:'review',linkId:'proposal',unitId:'strategic-0',empireId:'alpha',authorityRef:'request'};
 const decision={id:'decision',type:'decide',caseId:'review',decision:'approved',authorityRef:'decision-ref',eligibilityRef:'evidence'};
 assert.equal(await reviewGrandCampaignRestorationRecord(db,'grand',12,{...base,id:'open',type:'open'}),13);
 assert.equal(await reviewGrandCampaignRestorationRecord(db,'grand',13,decision),14);
 assert.equal(await reviewGrandCampaignConversionRecord(db,'grand',14,{...base,id:'open-c',caseId:'review-c',type:'open',sourceAssetRef:'source',targetAssetRef:'target'}),15);
 assert.equal(await reviewGrandCampaignConversionRecord(db,'grand',15,{...decision,id:'decision-c',caseId:'review-c'}),16);
 assert.equal(await reviewGrandCampaignSalvageRecord(db,'grand',16,{...base,id:'open-s',caseId:'review-s',type:'open'}),17);
 assert.equal(await reviewGrandCampaignSalvageRecord(db,'grand',17,{...decision,id:'decision-s',caseId:'review-s',recoveryRef:'external-ref'}),18);
 db.close();db=database(path);
 const owner=await loadGrandCampaign(db,'grand','owner'),player=await loadGrandCampaign(db,'grand','player');
 assert.equal(owner.clock.turn,1);assert.equal(owner.economy.turn,1);
 assert.equal(owner.administration.crews[0].experience,200);
 assert.equal(player.administration.crews[0].experience,100);
 for(const k of ['restoration','conversion','salvage']){
  assert.equal(owner[k].cases[0].status,'approved');assert.deepEqual(player[k].cases,[]);
 }
 assert.ok(!JSON.stringify(owner).includes('crew-1'));
 const request=async(id,enabled=true)=>grandCampaignRoute({
  req:new Request('https://example.test/api/grand-campaigns/grand'),
  env:{GRAND_CAMPAIGN_ENABLED:enabled},db,path:'/api/grand-campaigns/grand',user:{id}
 });
 const response=await request('owner');
 assert.equal(response.status,200);
 assert.ok(!JSON.stringify(await response.json()).includes('crew-1'));
 assert.equal((await request('other')).status,404);
 assert.equal((await request('owner',false)).status,404);

 assert.equal(await adjudicateGrandCampaignBattleExperience(db,'grand','player',0,'proposal',assessments),18);
 await assert.rejects(adjudicateGrandCampaignBattleExperience(db,'grand','other',18,'proposal',assessments));
 await assert.rejects(reviewGrandCampaignSalvageRecord(db,'grand',18,{...decision,id:'duplicate',caseId:'review-s',recoveryRef:'external-ref'}));
 db.sql.exec("UPDATE battle_states SET revision=3 WHERE game_id='game'");
 await assert.rejects(adjudicateGrandCampaignBattleExperience(db,'grand','owner',18,'proposal',assessments));
 assert.equal((await loadGrandCampaign(db,'grand','owner')).revision,18);
 }finally{db.close();rmSync(dir,{recursive:true,force:true});}
});
