import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createGrandCampaign,acceptGrandInvitation,validateGrandCampaign,grandCampaignView} from '../shared/grand-campaign-state.mjs';
import {registerGrandTacticalUnit} from '../shared/grand-campaign-tactical-records.mjs';
import {recordGrandAdministration,grandCrewGrade} from '../shared/grand-campaign-administration.mjs';
import {insertGrandCampaign,acceptGrandCampaign,registerGrandCampaignTacticalUnit,
 recordGrandCampaignAdministration,initialiseGrandCampaignClock,certifyGrandCampaignTacticalTurn,
 advanceGrandCampaignTurn,loadGrandCampaign} from '../worker/grand-campaign-persistence.mjs';

function database(){
 const sql=new DatabaseSync(':memory:');
 sql.exec("PRAGMA foreign_keys=ON; CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('owner'),('player');");
 sql.exec(readFileSync(new URL('../migrations/20261218_grand_campaigns.sql',import.meta.url),'utf8'));
 function prepare(q){
  function bound(a=[]){return {bind:(...x)=>bound(x),first:async()=>sql.prepare(q).get(...a)??null,
   all:async()=>({results:sql.prepare(q).all(...a)}),run:async()=>({meta:{changes:Number(sql.prepare(q).run(...a).changes)}})};}
  return bound();
 }
 return {prepare,batch:async ss=>{sql.exec('BEGIN');try{const r=[];for(const s of ss)r.push(await s.run());sql.exec('COMMIT');return r;}catch(e){sql.exec('ROLLBACK');throw e;}},close:()=>sql.close()};
}
const fresh=()=>acceptGrandInvitation(createGrandCampaign({id:'grand',ownerId:'owner',playerId:'player'}),'player');
test('crew identity, awards and case receipts are separate and private',()=>{
 let s=registerGrandTacticalUnit(fresh(),{id:'unit',empireId:'alpha',systemId:'west',crewId:'crew'});
 const crew={id:'register',type:'crew',authorityRef:'scenario',crewId:'crew',empireId:'alpha',unitId:'unit'};
 s=recordGrandAdministration(s,crew);
 const award={id:'award',type:'experience',authorityRef:'result-one',crewId:'crew',points:3};
 s=recordGrandAdministration(s,award);
 assert.equal(recordGrandAdministration(s,award),s);
 assert.throws(()=>recordGrandAdministration(s,{...award,points:5}));
 for(const kind of ['restoration','conversion','salvage']){
  s=recordGrandAdministration(s,{id:'open-'+kind,type:'case-open',authorityRef:'review',caseId:kind,unitId:'unit',empireId:'alpha',kind});
  s=recordGrandAdministration(s,{id:'close-'+kind,type:'case-close',authorityRef:'decision',caseId:kind,status:'closed'});
 }
 assert.equal(grandCampaignView(s,'owner').administration.crews[0].experience,3);
 assert.equal(grandCampaignView(s,'owner').administration.cases.length,3);
 assert.deepEqual(grandCampaignView(s,'player').administration,{crews:[],cases:[]});
 assert.throws(()=>recordGrandAdministration(s,{id:'again',type:'case-close',authorityRef:'decision',caseId:'salvage',status:'closed'}));
 validateGrandCampaign(s);
});
test('clock certificates persist and trigger one atomic strategic boundary every four turns',async()=>{
 const db=database();try{
 await insertGrandCampaign(db,createGrandCampaign({id:'grand',ownerId:'owner',playerId:'player'}),'hash');
 await acceptGrandCampaign(db,'grand','player',0);
 await initialiseGrandCampaignClock(db,'grand',1);
 await assert.rejects(advanceGrandCampaignTurn(db,'grand',2,1));
 for(let i=1;i<=4;i++){
  const r={id:'cert-'+i,sourceRef:'turn-'+i,ordinal:i};
  assert.equal(await certifyGrandCampaignTacticalTurn(db,'grand',i+1,r),i+2);
  assert.equal(await certifyGrandCampaignTacticalTurn(db,'grand',0,r),i+2);
 }
 const v=await loadGrandCampaign(db,'grand','owner');
 assert.equal(v.clock.turn,1);assert.equal(v.clock.completedSlots,0);assert.equal(v.economy.turn,1);
 await assert.rejects(certifyGrandCampaignTacticalTurn(db,'grand',6,{id:'cert-6',sourceRef:'turn-6',ordinal:6}));
 await assert.rejects(certifyGrandCampaignTacticalTurn(db,'grand',6,{id:'cert-5',sourceRef:'turn-1',ordinal:5}));
 }finally{db.close();}
});
test('trusted administration persists with revision checks',async()=>{
 const db=database();try{
 await insertGrandCampaign(db,createGrandCampaign({id:'grand',ownerId:'owner',playerId:'player'}),'hash');
 await acceptGrandCampaign(db,'grand','player',0);
 await registerGrandCampaignTacticalUnit(db,'grand',1,{id:'unit',empireId:'alpha',systemId:'west',crewId:'crew'});
 const r={id:'register',type:'crew',authorityRef:'scenario',crewId:'crew',empireId:'alpha',unitId:'unit'};
 await assert.rejects(recordGrandCampaignAdministration(db,'grand',1,r));
 assert.equal(await recordGrandCampaignAdministration(db,'grand',2,r),3);
 assert.equal((await loadGrandCampaign(db,'grand','owner')).administration.crews.length,1);
 assert.equal((await loadGrandCampaign(db,'grand','player')).administration.crews.length,0);
 }finally{db.close();}
});

test('experience thresholds, duplicate sources and exact crew reassignment',()=>{
 let s=registerGrandTacticalUnit(fresh(),{id:'first',empireId:'alpha',systemId:'west',crewId:'crew'});
 s=registerGrandTacticalUnit(s,{id:'second',empireId:'alpha',systemId:'west',crewId:null});
 s=recordGrandAdministration(s,{id:'register',type:'crew',authorityRef:'setup',crewId:'crew',empireId:'alpha',unitId:'first'});
 const award={id:'battle-award',type:'battle-experience',authorityRef:'battle-one',crewId:'crew',
  won:true,enemyOutclassed:false,outclassed:true,defendedRefugees:false,valorRoll:1,crippledRoll:0};
 s=recordGrandAdministration(s,award);
 assert.equal(s.administration.crews[0].experience,600);
 assert.throws(()=>recordGrandAdministration(s,{...award,id:'duplicate'}));
 s=recordGrandAdministration(s,{id:'award',type:'experience',authorityRef:'other-result',crewId:'crew',points:1901});
 assert.equal(grandCrewGrade(s.administration.crews[0]),'elite');
 s=recordGrandAdministration(s,{id:'transfer',type:'crew-transfer',authorityRef:'review',crewId:'crew',unitId:'second',relation:'other'});
 const c=s.administration.crews[0];
 assert.equal(c.experience,2501);assert.equal(c.experienceDenominator,2);
 assert.equal(grandCrewGrade(c),'standard');validateGrandCampaign(s);
});

test('expert entitlements use earned experience and reject duplicate ship rolls',()=>{
 let s=registerGrandTacticalUnit(fresh(),{id:'unit',empireId:'alpha',systemId:'west',crewId:'crew'});
 const apply=r=>{s=recordGrandAdministration(s,{crewId:'crew',...r});};
 apply({id:'register',type:'crew',authorityRef:'setup',empireId:'alpha',unitId:'unit',profile:'ship'});
 apply({id:'award',type:'experience',authorityRef:'result',points:2100});
 apply({id:'roll-one',type:'expert-roll',authorityRef:'chart-one',roll:2});
 assert.throws(()=>apply({id:'duplicate',type:'expert-roll',authorityRef:'chart-two',roll:2}));
 apply({id:'roll-two',type:'expert-roll',authorityRef:'chart-two',roll:4});
 assert.throws(()=>apply({id:'extra',type:'expert-roll',authorityRef:'chart-three',roll:5}));
 assert.equal(s.administration.crews[0].expertAwards.length,2);
});
