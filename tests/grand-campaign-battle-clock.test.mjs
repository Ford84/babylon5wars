import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createGrandCampaign} from '../shared/grand-campaign-state.mjs';
import {insertGrandCampaign,acceptGrandCampaign,initialiseGrandCampaignClock,
 bindGrandCampaignBattleClock,syncGrandCampaignBattleClock,syncGrandBattleClockForGame,
 certifyGrandCampaignTacticalTurn,loadGrandCampaign} from '../worker/grand-campaign-persistence.mjs';

function database(){
 const sql=new DatabaseSync(':memory:');
 sql.exec(`PRAGMA foreign_keys=ON;
 CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('owner'),('player'),('other');
 CREATE TABLE games(id TEXT PRIMARY KEY,turn INTEGER,status TEXT,revision INTEGER);
 CREATE TABLE battle_states(game_id TEXT PRIMARY KEY,revision INTEGER,state_json TEXT);
 CREATE TABLE campaign_battle_links(campaign_id TEXT,game_id TEXT UNIQUE);
 CREATE TABLE grand_campaign_tactical_links(grand_campaign_id TEXT,tactical_campaign_id TEXT);
 `);
 sql.exec(readFileSync(new URL('../migrations/20261218_grand_campaigns.sql',import.meta.url),'utf8'));
 function prepare(q){
  function bound(a=[]){return {bind:(...x)=>bound(x),first:async()=>sql.prepare(q).get(...a)??null,
   all:async()=>({results:sql.prepare(q).all(...a)}),run:async()=>({meta:{changes:Number(sql.prepare(q).run(...a).changes)}})};}
  return bound();
 }
 return {sql,prepare,batch:async ss=>{sql.exec('BEGIN');try{const r=[];for(const s of ss)r.push(await s.run());sql.exec('COMMIT');return r;}catch(e){sql.exec('ROLLBACK');throw e;}},close:()=>sql.close()};
}
function game(db,id,turn,revision,status='active'){
 const s=db.sql;
 s.prepare('INSERT OR REPLACE INTO games VALUES(?,?,?,?)').run(id,turn,status,revision);
 s.prepare('INSERT OR REPLACE INTO battle_states VALUES(?,?,?)').run(id,revision,JSON.stringify({turn,status}));
}
function link(db,id){
 db.sql.prepare('INSERT INTO campaign_battle_links VALUES(?,?)').run('local',id);
 db.sql.prepare('INSERT INTO grand_campaign_tactical_links VALUES(?,?)').run('grand','local');
}
async function setup(){
 const db=database();
 await insertGrandCampaign(db,createGrandCampaign({id:'grand',ownerId:'owner',playerId:'player'}),'hash');
 await acceptGrandCampaign(db,'grand','player',0);
 await initialiseGrandCampaignClock(db,'grand',1);
 return db;
}
test('persisted turn transitions certify once and advance the strategic boundary',async()=>{
 const db=await setup();try{
 game(db,'game',1,1);link(db,'game');
 assert.equal(await bindGrandCampaignBattleClock(db,'grand',2,'game'),3);
 await assert.rejects(certifyGrandCampaignTacticalTurn(db,'grand',3,{id:'manual',sourceRef:'manual',ordinal:1}));
 game(db,'game',5,9);
 await syncGrandBattleClockForGame(db,'game','other');
 assert.equal((await loadGrandCampaign(db,'grand','owner')).clock.turn,0);
 await syncGrandBattleClockForGame(db,'game','owner');
 const v=await loadGrandCampaign(db,'grand','owner');
 assert.equal(v.clock.turn,1);assert.equal(v.economy.turn,1);assert.equal(v.revision,4);
 assert.equal(await syncGrandCampaignBattleClock(db,'grand'),4);
 }finally{db.close();}
});
test('inconsistent snapshots fail closed and handover requires a finished source',async()=>{
 const db=await setup();try{
 game(db,'game',1,1);link(db,'game');
 await bindGrandCampaignBattleClock(db,'grand',2,'game');
 game(db,'next',1,1);link(db,'next');
 await assert.rejects(bindGrandCampaignBattleClock(db,'grand',3,'next'));
 game(db,'game',3,5,'finished');
 db.sql.exec("UPDATE battle_states SET revision=4 WHERE game_id='game'");
 await assert.rejects(syncGrandCampaignBattleClock(db,'grand'));
 assert.equal((await loadGrandCampaign(db,'grand','owner')).clock.completedSlots,0);
 game(db,'game',3,5,'finished');
 assert.equal(await syncGrandCampaignBattleClock(db,'grand'),4);
 assert.equal(await bindGrandCampaignBattleClock(db,'grand',4,'next'),5);
 game(db,'next',3,4);
 assert.equal(await syncGrandCampaignBattleClock(db,'grand'),6);
 assert.equal((await loadGrandCampaign(db,'grand','owner')).clock.turn,1);
 }finally{db.close();}
});
test('binding mid-turn excludes the partial turn and unrelated games cannot bind',async()=>{
 const db=await setup();try{
 game(db,'game',2,3);link(db,'game');
 game(db,'unrelated',1,1);
 await assert.rejects(bindGrandCampaignBattleClock(db,'grand',2,'unrelated'));
 await bindGrandCampaignBattleClock(db,'grand',2,'game');
 game(db,'game',3,4);
 assert.equal(await syncGrandCampaignBattleClock(db,'grand'),3);
 game(db,'game',4,5);
 assert.equal(await syncGrandCampaignBattleClock(db,'grand'),4);
 assert.equal((await loadGrandCampaign(db,'grand','owner')).clock.completedSlots,1);
 }finally{db.close();}
});
