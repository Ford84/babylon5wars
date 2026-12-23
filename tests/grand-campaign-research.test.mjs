import test from 'node:test';
import assert from 'node:assert/strict';
import {createGrandCampaign,acceptGrandInvitation,grandCampaignView,validateGrandCampaign,applyTerritoryDecision} from '../shared/grand-campaign-state.mjs';
import {resolveGrandUpkeep} from '../shared/grand-campaign-economy.mjs';
import {advanceGrandIndustry} from '../shared/grand-campaign-industry.mjs';
import {advanceGrandGeography} from '../shared/grand-campaign-geography.mjs';
import {advanceGrandDiplomacy,resolveGrandFirstContact,grandDiplomacyCommand} from '../shared/grand-campaign-diplomacy.mjs';
import {grandResearchCommand,grandResearchAvailable,advanceGrandResearch,validateGrandResearch,ratifyGrandResearch} from '../shared/grand-campaign-research.mjs';
function fresh(){
 const s=acceptGrandInvitation(createGrandCampaign({id:'campaign',ownerId:'owner',playerId:'player'}),'player');
 for(const a of s.economy.accounts)Object.assign(a.balance,{credits:50000,ore:50000,maintenance:5000});
 return s;
}
function tick(s,t){
 let n=resolveGrandUpkeep(s,t);
 n=advanceGrandIndustry(n,t);n=advanceGrandGeography(n,t);n=advanceGrandDiplomacy(n,t);
 return advanceGrandResearch(n,t);
}
const command=(s,empireId,cmd)=>grandResearchCommand(s,empireId,cmd);
test('purchases advance years, retain remainder and charge exactly once',()=>{
 let s=fresh();
 const before=s.economy.accounts[0].balance.credits;
 const buy={id:'buy1',type:'buy',points:99};
 s=command(s,'alpha',buy);
 assert.equal(s.research.empires[0].year,2200);assert.equal(s.research.empires[0].points,99);
 assert.equal(grandResearchAvailable(s,'alpha','example-alpha-entry'),false);
 assert.equal(command(s,'alpha',buy),s);
 assert.throws(()=>command(s,'alpha',{...buy,points:1}),/reused/);
 s=command(s,'alpha',{id:'buy2',type:'buy',points:2});
 assert.equal(s.research.empires[0].year,2201);assert.equal(s.research.empires[0].points,1);
 assert.equal(s.economy.accounts[0].balance.credits,before-3030);
 assert.equal(grandResearchAvailable(s,'alpha','example-alpha-entry'),true);
 assert.equal(grandResearchAvailable(s,'beta','example-alpha-entry'),false);
 assert.throws(()=>command(s,'alpha',{id:'bad',type:'buy',points:0}));
 assert.throws(()=>command(s,'alpha',{id:'expensive',type:'buy',points:1000000}),/Insufficient/);
});
test('centres complete after four turns and produce independently when funded',()=>{
 let s=fresh();
 s=command(s,'alpha',{id:'build1',type:'build-center',centerId:'lab-a',systemId:'west'});
 s=command(s,'alpha',{id:'build2',type:'build-center',centerId:'lab-b',systemId:'west'});
 assert.throws(()=>command(s,'beta',{id:'bad',type:'build-center',centerId:'lab-c',systemId:'west'}));
 for(let t=1;t<=3;t++)s=tick(s,t);
 assert.equal(s.research.ledger.length,0);
 s=tick(s,4);
 assert.ok(s.research.centers.every(c=>c.status==='active'));
 assert.equal(s.research.ledger.length,2);
 assert.ok(s.research.ledger.every(l=>l.kind==='center'&&l.points>=1&&l.points<=6));
 assert.equal(advanceGrandResearch(s,4),s);
 const copy=structuredClone(s);
 assert.deepEqual(tick(s,5),tick(copy,5));
 s=resolveGrandUpkeep(s,5);s.economy.accounts[0].balance.maintenance=0;
 s=advanceGrandResearch(s,5);assert.equal(s.research.ledger.length,2);
});
test('joint research requires consent and stops while at war or after withdrawal',()=>{
 let s=fresh();
 s=resolveGrandFirstContact(s,{id:'contact',empires:['alpha','beta'],roll:1,communicationsProblem:false,bothExploring:false});
 const dc=(who,c)=>{s=grandDiplomacyCommand(s,who,c);};
 dc('alpha',{id:'meeting',type:'meeting',other:'beta',systemId:'frontier'});
 dc('beta',{id:'agree',type:'accept-meeting',meetingId:'meeting'});
 dc('alpha',{id:'travel-a',type:'travel',to:'frontier'});
 dc('beta',{id:'travel-b',type:'travel',to:'frontier'});
 s=tick(s,1);
 dc('alpha',{id:'joint',type:'offer',meetingId:'meeting',kind:'research',treatyKey:'joint'});
 assert.equal(s.research.joints.length,0);
 dc('beta',{id:'accept',type:'answer',offerId:'joint',accept:true});
 assert.equal(s.research.joints.length,1);
 s=tick(s,2);
 assert.equal(s.research.ledger.length,2);
 assert.ok(s.research.ledger.every(l=>l.kind==='joint'&&l.points>=1&&l.points<=3));
 dc('alpha',{id:'war',type:'war',other:'beta'});
 s=tick(s,3);assert.equal(s.research.ledger.length,2);
 s=command(s,'beta',{id:'withdraw',type:'withdraw-joint',jointId:'joint'});
 assert.equal(s.research.joints[0].endedTurn,3);
 assert.throws(()=>ratifyGrandResearch(s,{id:'again',empires:['alpha','unknown']}));
});
test('research projections and validation protect other empires and random state',()=>{
 let s=command(fresh(),'alpha',{id:'buy',type:'buy',points:7});
 const v=grandCampaignView(s,'player');
 assert.equal(v.research.profile.id,'beta');assert.equal(v.research.rng,undefined);
 assert.equal(v.research.ledger.length,0);assert.ok(v.research.catalogue.every(e=>e.empireId==='beta'));
 const bad=structuredClone(s);bad.research.empires[0].points=100;
 assert.throws(()=>validateGrandCampaign(bad));
 const lost=command(s,'alpha',{id:'build',type:'build-center',centerId:'lab',systemId:'west'});
 const transferred=applyTerritoryDecision(lost,{id:'transfer',systemId:'west',toEmpireId:'beta',reason:'Scenario'});
 let later=transferred;for(let t=1;t<=4;t++)later=tick(later,t);
 assert.equal(later.research.ledger.filter(l=>l.kind==='center').length,0);
 validateGrandResearch(JSON.parse(JSON.stringify(later)));
});
test('research API derives actor identity and persists atomic purchases',async()=>{
 const {DatabaseSync}=await import('node:sqlite'),{readFileSync}=await import('node:fs');
 const {insertGrandCampaign,acceptGrandCampaign,loadGrandCampaign,advanceGrandCampaignTurn}=await import('../worker/grand-campaign-persistence.mjs');
 const {grandCampaignRoute}=await import('../worker/grand-campaign-routes.mjs');
 const sql=new DatabaseSync(':memory:');
 sql.exec("CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('owner'),('player'),('other');");
 sql.exec(readFileSync(new URL('../migrations/20261218_grand_campaigns.sql',import.meta.url),'utf8'));
 const db={prepare(query){function bound(args=[]){return {bind:(...a)=>bound(a),first:async()=>sql.prepare(query).get(...args)??null,
  all:async()=>({results:sql.prepare(query).all(...args)}),run:async()=>({meta:{changes:Number(sql.prepare(query).run(...args).changes)}})};}return bound();},
  batch:async statements=>{sql.exec('BEGIN');try{for(const s of statements)await s.run();sql.exec('COMMIT');}catch(e){sql.exec('ROLLBACK');throw e;}}};
 try{
  const s=createGrandCampaign({id:'campaign',ownerId:'owner',playerId:'player'});
  await insertGrandCampaign(db,s,'hash');await acceptGrandCampaign(db,'campaign','player',0);
  const call=(actor,rev)=>grandCampaignRoute({db,user:{id:actor},env:{GRAND_CAMPAIGN_ENABLED:'1'},path:'/api/grand-campaigns/campaign/research',
   req:new Request('https://example.test/',{method:'POST',body:JSON.stringify({expectedRevision:rev,command:{id:'buy',type:'buy',points:5}})})});
  assert.equal((await call('other',1)).status,404);
  assert.equal((await call('owner',1)).status,200);assert.equal((await call('owner',1)).status,200);
  assert.equal(await advanceGrandCampaignTurn(db,'campaign',2,1),3);
  const view=await loadGrandCampaign(db,'campaign','owner');
  assert.equal(view.research.profile.points,5);assert.equal(view.research.turn,1);
  assert.equal((await loadGrandCampaign(db,'campaign','player')).research.profile.points,0);
 }finally{sql.close();}
});
