import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createGrandCampaign,validateGrandCampaign,grandCampaignView,acceptGrandInvitation,applyTerritoryDecision,grandCampaignEnabled} from '../shared/grand-campaign-state.mjs';
import {insertGrandCampaign,loadGrandCampaign,listGrandCampaigns,acceptGrandCampaign,recordGrandTerritoryDecision} from '../worker/grand-campaign-persistence.mjs';
import {grandCampaignRoute} from '../worker/grand-campaign-routes.mjs';

function database(){
 const sql=new DatabaseSync(':memory:');
 sql.exec("PRAGMA foreign_keys=ON; CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('owner'),('player'),('other');");
 sql.exec(readFileSync(new URL('../migrations/20261218_grand_campaigns.sql',import.meta.url),'utf8'));
 function prepare(query){
  function bound(args=[]){
   return {bind:(...a)=>bound(a),
    first:async()=>sql.prepare(query).get(...args)??null,
    all:async()=>({results:sql.prepare(query).all(...args)}),
    run:async()=>({meta:{changes:Number(sql.prepare(query).run(...args).changes)}})};
  }
  return bound();
 }
 return {prepare,batch:async statements=>{
  sql.exec('BEGIN');
  try {const result=[];for(const s of statements)result.push(await s.run());sql.exec('COMMIT');return result;}
  catch(e){sql.exec('ROLLBACK');throw e;}
 },close:()=>sql.close()};
}
const fresh=()=>createGrandCampaign({id:'grand-test',ownerId:'owner',playerId:'player'});
test('feature flag defaults off and state validates ownership and unique identities',()=>{
 assert.equal(grandCampaignEnabled({}),false);
 assert.equal(grandCampaignEnabled({GRAND_CAMPAIGN_ENABLED:'1'}),true);
 const s=fresh();validateGrandCampaign(s);
 s.systems[0].ownerEmpireId='missing';assert.throws(()=>validateGrandCampaign(s));
 const d=fresh();d.systems[1].bodies[0].id=d.systems[0].bodies[0].id;
 assert.throws(()=>validateGrandCampaign(d));
});
test('invitation and territory decisions preserve identities and replay safely',()=>{
 const s=fresh();assert.equal(grandCampaignView(s,'other'),null);
 assert.equal(grandCampaignView(s,'player').invitation,true);
 assert.throws(()=>applyTerritoryDecision(s,{id:'d1',systemId:'frontier',toEmpireId:'alpha',reason:'Scenario'}));
 assert.throws(()=>acceptGrandInvitation(s,'owner'));
 const accepted=acceptGrandInvitation(s,'player');
 assert.equal(accepted.revision,1);
 assert.equal(acceptGrandInvitation(accepted,'player'),accepted);
 const d={id:'d1',systemId:'frontier',toEmpireId:'alpha',reason:'Scenario ruling'};
 const next=applyTerritoryDecision(accepted,d);
 assert.equal(next.revision,2);assert.equal(next.systems[2].ownerEmpireId,'alpha');
 assert.equal(accepted.systems[2].ownerEmpireId,null);
 assert.equal(applyTerritoryDecision(next,d),next);
 assert.throws(()=>applyTerritoryDecision(next,{...d,toEmpireId:'beta'}));
 assert.throws(()=>applyTerritoryDecision(next,{...d,id:'d2',toEmpireId:'missing'}));
});
test('SQLite persistence, membership, duplicate creation and revision guards',async()=>{
 const db=database();
 try{
  await insertGrandCampaign(db,fresh(),'fingerprint');
  await insertGrandCampaign(db,fresh(),'fingerprint');
  await assert.rejects(insertGrandCampaign(db,fresh(),'different'),/command-id-reused/);
  await assert.rejects(loadGrandCampaign(db,'grand-test','other'),/not-found/);
  assert.equal((await listGrandCampaigns(db,'player'))[0].invitation,true);
  await assert.rejects(acceptGrandCampaign(db,'grand-test','player',3),/stale-revision/);
  assert.equal((await acceptGrandCampaign(db,'grand-test','player',0)).revision,1);
  assert.equal((await acceptGrandCampaign(db,'grand-test','player',0)).revision,1);
  assert.equal((await loadGrandCampaign(db,'grand-test','owner')).revision,1);
 }finally{db.close();}
});
test('route requires flag and authenticated membership',async()=>{
 const db=database();
 try{
  const req=new Request('https://example.test/api/grand-campaigns',{method:'POST',body:JSON.stringify({commandId:'c1',playerId:'player'})});
  const ctx={req,db,path:'/api/grand-campaigns',user:{id:'owner'},env:{}};
  assert.equal((await grandCampaignRoute(ctx)).status,404);
  const response=await grandCampaignRoute({...ctx,env:{GRAND_CAMPAIGN_ENABLED:'1'}});
  assert.equal(response.status,201);
  const {id}=await response.json();
  const denied=await grandCampaignRoute({...ctx,req:new Request('https://example.test/'),path:'/api/grand-campaigns/'+id,user:{id:'other'},env:{GRAND_CAMPAIGN_ENABLED:'1'}});
  assert.equal(denied.status,404);
 }finally{db.close();}
});
test('adjudicated ownership persists and cannot be applied twice',async()=>{
 const db=database();
 try{
  await insertGrandCampaign(db,fresh(),'hash');
  await acceptGrandCampaign(db,'grand-test','player',0);
  const ruling={id:'ruling-1',systemId:'frontier',toEmpireId:'beta',reason:'Scenario adjudication'};
  await assert.rejects(recordGrandTerritoryDecision(db,'grand-test',0,ruling),/stale-revision/);
  assert.equal(await recordGrandTerritoryDecision(db,'grand-test',1,ruling),2);
  assert.equal(await recordGrandTerritoryDecision(db,'grand-test',1,ruling),2);
  assert.equal((await loadGrandCampaign(db,'grand-test','player')).systems[2].ownerEmpireId,'beta');
 }finally{db.close();}
});
test('economic operations persist with revision and replay protection',async()=>{
 const {applyGrandEconomyOperation}=await import('../worker/grand-campaign-persistence.mjs');
 const db=database();
 try{
  await insertGrandCampaign(db,fresh(),'hash');
  await acceptGrandCampaign(db,'grand-test','player',0);
  assert.equal(await applyGrandEconomyOperation(db,'grand-test',1,{type:'upkeep',turn:1}),2);
  assert.equal(await applyGrandEconomyOperation(db,'grand-test',1,{type:'upkeep',turn:1}),2);
  await assert.rejects(applyGrandEconomyOperation(db,'grand-test',1,{type:'upkeep',turn:2}),/stale-revision/);
  const view=await loadGrandCampaign(db,'grand-test','owner');
  assert.equal(view.economy.turn,1);
  assert.equal(view.economy.account.balance.credits,2300);
  assert.ok(view.economy.ledger.every(l=>l.empireId==='alpha'));
 }finally{db.close();}
});
test('production routes enforce membership, revision, persistence and atomic turn advance',async()=>{
 const {advanceGrandCampaignTurn}=await import('../worker/grand-campaign-persistence.mjs');
 const db=database();
 try{
  await insertGrandCampaign(db,fresh(),'hash');
  await acceptGrandCampaign(db,'grand-test','player',0);
  const route=async(actor,body)=>grandCampaignRoute({
   req:new Request('https://example.test/',{method:'POST',body:JSON.stringify(body)}),
   path:'/api/grand-campaigns/grand-test/production',user:{id:actor},env:{GRAND_CAMPAIGN_ENABLED:'1'},db
  });
  const command={expectedRevision:1,type:'build',order:{id:'build1',facilityId:'west-large',outputId:'new-medium',size:'medium',systemId:'west'}};
  assert.equal((await route('other',command)).status,404);
  assert.equal((await route('player',command)).status,400);
  assert.equal((await route('owner',command)).status,200);
  assert.equal((await route('owner',command)).status,200);
  const stale={...command,order:{...command.order,id:'build2',outputId:'newer-medium'}};
  assert.equal((await route('owner',stale)).status,409);
  assert.equal(await advanceGrandCampaignTurn(db,'grand-test',2,1),3);
  assert.equal(await advanceGrandCampaignTurn(db,'grand-test',2,1),3);
  const view=await loadGrandCampaign(db,'grand-test','owner');
  assert.equal(view.economy.turn,1);assert.equal(view.industry.turn,1);
  assert.equal(view.industry.jobs[0].remaining,1);
  assert.equal((await loadGrandCampaign(db,'grand-test','player')).industry.jobs.length,0);
 }finally{db.close();}
});
