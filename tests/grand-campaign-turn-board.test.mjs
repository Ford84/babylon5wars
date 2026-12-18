import {resolveGrandUpkeep} from '../shared/grand-campaign-economy.mjs';
import {grandTurnBoardView} from '../shared/grand-campaign-turn-board.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createGrandCampaign,acceptGrandInvitation,grandCampaignView} from '../shared/grand-campaign-state.mjs';
import {recordGrandTurnSignal} from '../shared/grand-campaign-turn-board.mjs';
import {insertGrandCampaign,acceptGrandCampaign,loadGrandCampaign} from '../worker/grand-campaign-persistence.mjs';
import {grandCampaignRoute} from '../worker/grand-campaign-routes.mjs';
function database(){
 const sql=new DatabaseSync(':memory:');
 sql.exec("PRAGMA foreign_keys=ON; CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('owner'),('player'),('other');");
 sql.exec(readFileSync(new URL('../migrations/20261218_grand_campaigns.sql',import.meta.url),'utf8'));
 function prepare(q){function bound(a=[]){return {bind:(...x)=>bound(x),first:async()=>sql.prepare(q).get(...a)??null,
  all:async()=>({results:sql.prepare(q).all(...a)}),run:async()=>({meta:{changes:Number(sql.prepare(q).run(...a).changes)}})};}return bound();}
 return {prepare,batch:async ss=>{sql.exec('BEGIN');try{const r=[];for(const s of ss)r.push(await s.run());sql.exec('COMMIT');return r;}catch(e){sql.exec('ROLLBACK');throw e;}},close:()=>sql.close()};
}
test('turn signals are advisory, revision-bound, replay-safe and restricted to members',async()=>{
 const db=database();try{
 await insertGrandCampaign(db,createGrandCampaign({id:'grand',ownerId:'owner',playerId:'player'}),'hash');
 await acceptGrandCampaign(db,'grand','player',0);
 const request=(actor,expectedRevision,command)=>grandCampaignRoute({
  req:new Request('https://example.test/api/grand-campaigns/grand/turn',{method:'POST',
   headers:{'content-type':'application/json'},body:JSON.stringify({expectedRevision,command})}),
  env:{GRAND_CAMPAIGN_ENABLED:true},db,path:'/api/grand-campaigns/grand/turn',user:{id:actor}
 });
 const ready={id:'ready-1',type:'ready',turn:0};
 let r=await request('owner',1,ready);assert.equal(r.status,200);
 let v=await r.json();assert.equal(v.turnBoard.signals[0].ready,true);assert.equal(v.economy.turn,0);
 assert.equal((await request('owner',1,ready)).status,200);
 assert.equal((await request('player',1,{...ready,id:'ready-2'})).status,409);
 assert.equal((await request('other',2,{...ready,id:'other'})).status,404);
 assert.equal((await request('player',2,{...ready,id:'wrong-turn',turn:1})).status,409);
 r=await request('player',2,{...ready,id:'ready-2'});assert.equal(r.status,200);
 r=await request('owner',3,{id:'withdraw',type:'reopen',turn:0});v=await r.json();
 assert.equal(v.turnBoard.signals[0].ready,false);assert.equal(v.turnBoard.signals[1].ready,true);
 assert.equal((await loadGrandCampaign(db,'grand','owner')).revision,4);
 }finally{db.close();}
});
test('signals expire at a strategic boundary without advancing time themselves',()=>{
 let s=acceptGrandInvitation(createGrandCampaign({id:'grand',ownerId:'owner',playerId:'player'}),'player');
 const command={id:'ready',type:'ready',turn:0};
 s=recordGrandTurnSignal(s,'alpha',command);
 assert.equal(recordGrandTurnSignal(s,'alpha',command),s);
 const next=resolveGrandUpkeep(s,1);
 // The view projects only the current turn's signals.
 assert.equal(grandTurnBoardView(next).signals[0].ready,false);
});
