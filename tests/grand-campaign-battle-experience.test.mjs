import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createGrandCampaign} from '../shared/grand-campaign-state.mjs';
import {createCampaign,validateCampaign} from '../shared/campaign-state.mjs';
import {insertGrandCampaign,acceptGrandCampaign,registerGrandCampaignTacticalUnit,
 recordGrandCampaignAdministration,submitGrandTacticalRecordCommand,settleGrandCampaignTacticalRecord,
 adjudicateGrandCampaignBattleExperience,backfillGrandCampaignCrewRoster,loadGrandCampaign} from '../worker/grand-campaign-persistence.mjs';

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
const assessments=[0,1].map(i=>({gameId:'game',crewId:'crew-'+i,authorityRef:'review-'+i,
 enemyOutclassed:false,outclassed:i===1,defendedRefugees:false,valorRoll:0,crippledRoll:0}));
test('verified participation and winner award once with private balances',async()=>{
 const db=await setup();try{
 assert.equal(await adjudicateGrandCampaignBattleExperience(db,'grand','owner',8,'proposal',assessments),9);
 assert.equal(await adjudicateGrandCampaignBattleExperience(db,'grand','player',8,'proposal',assessments),9);
 const a=await loadGrandCampaign(db,'grand','owner'),b=await loadGrandCampaign(db,'grand','player');
 assert.equal(a.administration.crews[0].experience,200);
 assert.equal(b.administration.crews[0].experience,200);
 assert.ok(!JSON.stringify(a.administration).includes('crew-1'));
 await assert.rejects(adjudicateGrandCampaignBattleExperience(db,'grand','other',9,'proposal',assessments));
 await assert.rejects(adjudicateGrandCampaignBattleExperience(db,'grand','owner',9,'proposal',[{...assessments[0],valorRoll:1},assessments[1]]));
 }finally{db.close();}
});
test('missing assessments and mismatched battle revisions fail without posting',async()=>{
 const db=await setup();try{
 await assert.rejects(adjudicateGrandCampaignBattleExperience(db,'grand','owner',8,'proposal',assessments.slice(1)));
 db.sql.exec("UPDATE battle_states SET revision=3 WHERE game_id='game'");
 await assert.rejects(adjudicateGrandCampaignBattleExperience(db,'grand','owner',8,'proposal',assessments));
 const v=await loadGrandCampaign(db,'grand','owner');
 assert.equal(v.revision,8);assert.equal(v.administration.crews[0].experience,0);
 }finally{db.close();}
});
test('legacy links require explicit roster backfill',async()=>{
 const db=await setup();try{
 const row=db.sql.prepare('SELECT state_json FROM grand_campaigns WHERE id=?').get('grand');
 const s=JSON.parse(row.state_json),l=s.tacticalRecords.links[0],roster=l.crewRoster;
 delete l.crewRoster;delete l.crewRosterRef;
 db.sql.prepare('UPDATE grand_campaigns SET state_json=? WHERE id=?').run(JSON.stringify(s),'grand');
 await assert.rejects(adjudicateGrandCampaignBattleExperience(db,'grand','owner',8,'proposal',assessments));
 assert.equal(await backfillGrandCampaignCrewRoster(db,'grand',8,'proposal',roster,'review-legacy'),9);
 assert.equal(await adjudicateGrandCampaignBattleExperience(db,'grand','owner',9,'proposal',assessments),10);
 await assert.rejects(backfillGrandCampaignCrewRoster(db,'grand',10,'proposal',roster,'review-again'));
 }finally{db.close();}
});
test('reviewed modifiers are applied and contradictory assessments rejected',async()=>{
 const db=await setup();try{
 const reviewed=[{...assessments[0],valorRoll:2,crippledRoll:1,defendedRefugees:true},
  {...assessments[1],outclassed:false,enemyOutclassed:true,crippledRoll:2}];
 await assert.rejects(adjudicateGrandCampaignBattleExperience(db,'grand','owner',8,'proposal',
  [reviewed[0],{...reviewed[1],outclassed:true}]));
 await adjudicateGrandCampaignBattleExperience(db,'grand','owner',8,'proposal',reviewed);
 assert.equal((await loadGrandCampaign(db,'grand','owner')).administration.crews[0].experience,700);
 assert.equal((await loadGrandCampaign(db,'grand','player')).administration.crews[0].experience,0);
 db.sql.exec("UPDATE battle_states SET revision=3 WHERE game_id='game'");
 await assert.rejects(adjudicateGrandCampaignBattleExperience(db,'grand','owner',9,'proposal',reviewed));
 }finally{db.close();}
});
