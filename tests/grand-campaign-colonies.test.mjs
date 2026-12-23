import test from 'node:test';
import assert from 'node:assert/strict';
import {createGrandCampaign,acceptGrandInvitation,grandCampaignView,validateGrandCampaign} from '../shared/grand-campaign-state.mjs';
import {resolveGrandUpkeep,grandEconomyView} from '../shared/grand-campaign-economy.mjs';
import {advanceGrandIndustry} from '../shared/grand-campaign-industry.mjs';
import {advanceGrandGeography} from '../shared/grand-campaign-geography.mjs';
import {advanceGrandDiplomacy,resolveGrandFirstContact,grandDiplomacyCommand} from '../shared/grand-campaign-diplomacy.mjs';
import {advanceGrandResearch,grandResearchCommand} from '../shared/grand-campaign-research.mjs';
import {advanceGrandColonies,applyGrandColonyRuling,chooseGrandGrowth,validateGrandColonies} from '../shared/grand-campaign-colonies.mjs';
import {grandUnrestPercent,scaleGrandUnits} from '../shared/grand-campaign-colony-rules.mjs';
const fresh=()=>acceptGrandInvitation(createGrandCampaign({id:'campaign',ownerId:'owner',playerId:'player'}),'player');
function tick(s,t){
 let n=resolveGrandUpkeep(s,t);n=advanceGrandIndustry(n,t);n=advanceGrandGeography(n,t);
 n=advanceGrandDiplomacy(n,t);n=advanceGrandResearch(n,t);return advanceGrandColonies(n,t);
}
test('growth follows body intervals, caps and food availability',()=>{
 let s=fresh();for(let t=1;t<=4;t++)s=tick(s,t);
 assert.equal(s.economy.bodies[0].population,10);
 s=tick(s,5);assert.equal(s.economy.bodies[0].population,11);
 assert.equal(s.economy.bodies[1].population,9);
 const dry=fresh();dry.systems[0].bodies[0].kind='irradiated';dry.economy.bodies[0].farmRoll=0;
 dry.economy.accounts[0].balance.food=0;dry.colonies.bodies[0].growthProgress=19;
 const n=tick(dry,1);assert.equal(n.economy.bodies[0].population,10);
 assert.equal(n.colonies.bodies[0].growthProgress,19);
 assert.equal(advanceGrandColonies(n,1),n);
});
test('occupation preserves groups and the controller chooses later growth',()=>{
 let s=applyGrandColonyRuling(fresh(),{id:'control',type:'control',bodyId:'west-1',empireId:'beta'});
 assert.equal(s.colonies.bodies[0].groups[0].population,10);
 assert.equal(grandEconomyView(s,'alpha').bodies.length,0);
 assert.ok(grandEconomyView(s,'beta').bodies.some(b=>b.id==='west-1'));
 for(let t=1;t<=5;t++)s=tick(s,t);
 assert.equal(s.colonies.bodies[0].groups.find(g=>g.empireId==='beta').population,1);
 assert.throws(()=>chooseGrandGrowth(s,'alpha',{id:'bad',bodyId:'west-1',groupEmpireId:'alpha'}));
 s=chooseGrandGrowth(s,'beta',{id:'choice',bodyId:'west-1',groupEmpireId:'alpha'});
 for(let t=6;t<=10;t++)s=tick(s,t);
 assert.equal(s.colonies.bodies[0].groups[0].population,11);
 assert.equal(s.economy.bodies[0].population,12);
 assert.equal(grandCampaignView(s,'owner').colonies.bodies[0].controllerEmpireId,undefined);
 validateGrandCampaign(JSON.parse(JSON.stringify(s)));
});
test('founding, eligibility and pending civic events are replay safe',()=>{
 let s=fresh();
 const ruling={id:'loss',type:'civic-event',empireId:'alpha',kind:'colony-lost'};
 s=applyGrandColonyRuling(s,ruling);assert.equal(s.colonies.unrest[0].level,20);
 assert.equal(applyGrandColonyRuling(s,ruling),s);
 s=tick(s,1);assert.equal(s.colonies.unrest[0].level,24);
 assert.equal(s.colonies.events[0].appliedTurn,1);
 assert.equal(grandUnrestPercent(24),95);assert.equal(grandUnrestPercent(26),90);
 assert.equal(grandUnrestPercent(6),105);assert.equal(grandUnrestPercent(4),110);
 assert.equal(grandUnrestPercent(20),100);
 const a=structuredClone(s);
 a.systems[2].bodies.push({id:'belt',name:'Belt',kind:'asteroid'});
 a.economy.bodies.push({...a.economy.bodies[0],id:'belt',population:0,farmRoll:1});
 a.colonies.bodies.push({id:'belt',controllerEmpireId:null,occupierEmpireId:null,firstOccupationGrowth:false,growthProgress:0,growthChoice:null,groups:[]});
 assert.throws(()=>applyGrandColonyRuling(a,{id:'found',type:'found',bodyId:'belt',empireId:'alpha'}),/ineligible/);
 a.colonies.unrest[0].beltCapable=true;
 const found=applyGrandColonyRuling(a,{id:'found',type:'found',bodyId:'belt',empireId:'alpha'});
 assert.equal(found.colonies.bodies.at(-1).controllerEmpireId,'alpha');
 assert.equal(found.economy.bodies.at(-1).population,1);
});
test('production carries fractions and civic review rolls persist',()=>{
 let s=fresh();s.colonies.unrest[0].level=26;
 assert.equal(scaleGrandUnits(s,'alpha','sample','units',1),0);
 assert.equal(scaleGrandUnits(s,'alpha','sample','units',1),1);
 assert.equal(s.colonies.productionCarry['units:sample:units'],80);
 s=applyGrandColonyRuling(s,{id:'lost-home',type:'civic-event',empireId:'alpha',kind:'homeworld-lost'});
 s=tick(s,1);
 assert.equal(s.colonies.unrest[0].level,36);
 assert.equal(s.colonies.reviews.filter(x=>x.empireId==='alpha').length,1);
 assert.equal(advanceGrandColonies(s,1),s);
 assert.deepEqual(tick(s,2),tick(structuredClone(s),2));
});
test('diplomatic and research events feed unrest once',()=>{
 let s=fresh();
 s=resolveGrandFirstContact(s,{id:'contact',empires:['alpha','beta'],roll:1,communicationsProblem:false,bothExploring:false});
 s.economy.accounts[0].balance.credits=5000;
 s=grandResearchCommand(s,'alpha',{id:'buy',type:'buy',points:100});
 s=grandDiplomacyCommand(s,'alpha',{id:'war',type:'war',other:'beta'});
 s=tick(s,1);
 const war=s.colonies.events.filter(e=>e.kind.startsWith('war-'));
 assert.equal(war.length,2);assert.ok(war.find(e=>e.empireId==='alpha').delta>=1);
 assert.ok(war.find(e=>e.empireId==='beta').delta<=-1);
 const count=s.colonies.events.length;s=tick(s,2);assert.equal(s.colonies.events.length,count);
});
test('civil unrest review records a political state without inventing outcomes',()=>{
 let s=fresh();s.colonies.unrest[0].level=50;
 s=tick(s,1);
 assert.equal(s.colonies.civilWars[0].status,'active');
 assert.equal(s.colonies.civilWars[0].startTurn,1);
 s=tick(s,2);
 assert.equal(s.colonies.civilWars.length,1);
 assert.equal(grandCampaignView(s,'player').colonies.civilWars.length,0);
});
test('colony rulings and growth choices survive SQLite persistence',async()=>{
 const {DatabaseSync}=await import('node:sqlite'),{readFileSync}=await import('node:fs');
 const {insertGrandCampaign,acceptGrandCampaign,recordGrandColonyRuling,advanceGrandCampaignTurn,loadGrandCampaign}=await import('../worker/grand-campaign-persistence.mjs');
 const {grandCampaignRoute}=await import('../worker/grand-campaign-routes.mjs');
 const sql=new DatabaseSync(':memory:');
 sql.exec("CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('owner'),('player'),('other');");
 sql.exec(readFileSync(new URL('../migrations/20261218_grand_campaigns.sql',import.meta.url),'utf8'));
 const db={prepare(query){function bound(args=[]){return {bind:(...a)=>bound(a),first:async()=>sql.prepare(query).get(...args)??null,
  all:async()=>({results:sql.prepare(query).all(...args)}),run:async()=>({meta:{changes:Number(sql.prepare(query).run(...args).changes)}})};}return bound();},
  batch:async statements=>{sql.exec('BEGIN');try{for(const s of statements)await s.run();sql.exec('COMMIT');}catch(e){sql.exec('ROLLBACK');throw e;}}};
 try{
  await insertGrandCampaign(db,createGrandCampaign({id:'campaign',ownerId:'owner',playerId:'player'}),'hash');
  await acceptGrandCampaign(db,'campaign','player',0);
  assert.equal(await recordGrandColonyRuling(db,'campaign',1,{id:'control',type:'control',bodyId:'west-1',empireId:'beta'}),2);
  const call=(actor,rev)=>grandCampaignRoute({db,user:{id:actor},env:{GRAND_CAMPAIGN_ENABLED:'1'},path:'/api/grand-campaigns/campaign/colonies',
   req:new Request('https://example.test/',{method:'POST',body:JSON.stringify({expectedRevision:rev,command:{id:'choice',bodyId:'west-1',groupEmpireId:'alpha'}})})});
  assert.equal((await call('other',2)).status,404);
  assert.equal((await call('owner',2)).status,400);
  assert.equal((await call('player',2)).status,200);assert.equal((await call('player',2)).status,200);
  assert.equal(await advanceGrandCampaignTurn(db,'campaign',3,1),4);
  const view=await loadGrandCampaign(db,'campaign','player');
  assert.equal(view.colonies.bodies.find(b=>b.id==='west-1').growthChoice,'alpha');
 }finally{sql.close();}
});
test('civil administration outcomes require an explicit recorded ruling',()=>{
 let s=fresh();s.colonies.unrest[0].level=50;s=tick(s,1);
 const ruling={id:'resolution',type:'civil-resolution',empireId:'alpha',reason:'Scenario administration ruling'};
 s=applyGrandColonyRuling(s,ruling);
 assert.equal(s.colonies.civilWars[0].status,'resolved');
 assert.equal(s.colonies.civilWars[0].endTurn,1);
 assert.equal(applyGrandColonyRuling(s,ruling),s);
});
test('population caps and production penalties apply to actual upkeep',()=>{
 let s=fresh();s.economy.bodies[0].population=60;s.colonies.bodies[0].groups[0].population=60;
 s.colonies.unrest[0].level=24;
 const reserve=s.economy.bodies[0].oreReserve;
 s=tick(s,1);
 assert.equal(s.economy.bodies[0].population,60);
 assert.equal(s.economy.bodies[0].oreReserve,reserve-19);
 assert.equal(s.economy.ledger.find(l=>l.id==='upkeep:1:west-1:food').exact100,6080);
});
