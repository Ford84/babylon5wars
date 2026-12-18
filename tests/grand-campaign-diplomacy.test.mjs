import test from 'node:test';
import assert from 'node:assert/strict';
import {createGrandCampaign,acceptGrandInvitation,grandCampaignView,validateGrandCampaign} from '../shared/grand-campaign-state.mjs';
import {resolveGrandUpkeep} from '../shared/grand-campaign-economy.mjs';
import {advanceGrandIndustry} from '../shared/grand-campaign-industry.mjs';
import {advanceGrandGeography} from '../shared/grand-campaign-geography.mjs';
import {resolveGrandFirstContact,settleGrandContact,grandDiplomacyCommand,advanceGrandDiplomacy,validateGrandDiplomacy} from '../shared/grand-campaign-diplomacy.mjs';
const fresh=()=>acceptGrandInvitation(createGrandCampaign({id:'campaign',ownerId:'owner',playerId:'player'}),'player');
const contact=(s,roll=4)=>resolveGrandFirstContact(s,{id:'contact',empires:['alpha','beta'],roll,communicationsProblem:false,bothExploring:false});
const cmd=(s,actor,type,fields={})=>grandDiplomacyCommand(s,actor,{id:type+'-1',type,...fields});
function tick(s,t){
 let n=resolveGrandUpkeep(s,t);n=advanceGrandIndustry(n,t);n=advanceGrandGeography(n,t);return advanceGrandDiplomacy(n,t);
}
function meeting(s){
 s=cmd(s,'alpha','meeting',{other:'beta',systemId:'frontier'});
 s=cmd(s,'beta','accept-meeting',{meetingId:'meeting-1'});
 s=cmd(s,'alpha','travel',{to:'frontier'});
 s=grandDiplomacyCommand(s,'beta',{id:'travel-2',type:'travel',to:'frontier'});
 return tick(s,1);
}
test('first contact modifiers, hostile communications guard and adjudication',()=>{
 let s=fresh();s.diplomacy.empires[0].temperament='aggressive';s.diplomacy.empires[1].temperament='pacifist';
 s=resolveGrandFirstContact(s,{id:'contact',empires:['alpha','beta'],roll:5,communicationsProblem:true,bothExploring:false});
 assert.equal(s.diplomacy.contacts[0].modifier,1);assert.equal(s.diplomacy.contacts[0].status,'hostile-pending');
 assert.throws(()=>cmd(s,'alpha','meeting',{other:'beta',systemId:'frontier'}),/contact/);
 s=settleGrandContact(s,{a:'alpha',b:'beta',resolutionId:'encounter-1'});
 assert.equal(settleGrandContact(s,{a:'alpha',b:'beta',resolutionId:'encounter-1'}),s);
 assert.throws(()=>settleGrandContact(s,{a:'alpha',b:'beta',resolutionId:'other'}));
 assert.equal(cmd(s,'alpha','meeting',{other:'beta',systemId:'frontier'}).diplomacy.meetings.length,1);
});
test('ambassadors must rendezvous and both parties must consent to trade',()=>{
 let s=contact(fresh());
 s=cmd(s,'alpha','meeting',{other:'beta',systemId:'frontier'});
 assert.throws(()=>cmd(s,'alpha','accept-meeting',{meetingId:'meeting-1'}));
 s=cmd(s,'beta','accept-meeting',{meetingId:'meeting-1'});
 const offer={meetingId:'meeting-1',kind:'trade',treatyKey:'exchange'};
 assert.throws(()=>cmd(s,'alpha','offer',offer),/Negotiations/);
 s=cmd(s,'alpha','travel',{to:'frontier'});
 assert.equal(cmd(s,'alpha','travel',{to:'frontier'}),s);
 s=grandDiplomacyCommand(s,'beta',{id:'travel-2',type:'travel',to:'frontier'});
 s=tick(s,1);
 s=cmd(s,'alpha','offer',offer);
 assert.throws(()=>cmd(s,'alpha','answer',{offerId:'offer-1',accept:true}));
 s=cmd(s,'beta','answer',{offerId:'offer-1',accept:true});
 assert.equal(s.economy.agreements.length,1);assert.equal(s.economy.agreements[0].ratifiedTurn,1);
 assert.equal(s.diplomacy.news.length,0);
 const next=tick(s,2);
 assert.equal(next.diplomacy.news[0].kind,'trade');
 assert.ok(next.economy.accounts[0].balance.credits>s.economy.accounts[0].balance.credits);
 assert.equal(advanceGrandDiplomacy(next,2),next);
 assert.equal(grandCampaignView(next,'player').diplomacy.offers[0].from,'alpha');
 assert.ok(!('fingerprint' in grandCampaignView(next,'player').diplomacy.contacts[0]));
 validateGrandCampaign(JSON.parse(JSON.stringify(next)));
});
test('closing talks requires return home and voids unaccepted offers',()=>{
 let s=meeting(contact(fresh()));
 s=cmd(s,'alpha','offer',{meetingId:'meeting-1',kind:'trade',treatyKey:'exchange'});
 s=cmd(s,'beta','close-meeting',{meetingId:'meeting-1'});
 assert.equal(s.diplomacy.offers[0].status,'void');
 assert.ok(s.diplomacy.ambassadors.every(a=>a.returnRequired));
 assert.throws(()=>cmd(s,'beta','answer',{offerId:'offer-1',accept:true}));
 s=grandDiplomacyCommand(s,'alpha',{id:'return-1',type:'travel',to:'west'});
 s=tick(s,2);
 assert.equal(s.diplomacy.ambassadors[0].systemId,'west');assert.equal(s.diplomacy.ambassadors[0].returnRequired,false);
});
test('war ends trade without rewriting posted income and peace needs consent',()=>{
 let s=meeting(contact(fresh()));
 s=cmd(s,'alpha','offer',{meetingId:'meeting-1',kind:'trade',treatyKey:'exchange'});
 s=cmd(s,'beta','answer',{offerId:'offer-1',accept:true});s=tick(s,2);
 s=cmd(s,'alpha','war',{other:'beta'});
 assert.equal(s.economy.agreements[0].endedTurn,2);assert.equal(s.diplomacy.wars.length,1);
 assert.equal(s.diplomacy.news.at(-1).kind,'war');assert.equal(s.diplomacy.meetings[0].status,'closed');
 s=grandDiplomacyCommand(s,'alpha',{id:'return-a',type:'travel',to:'west'});
 s=grandDiplomacyCommand(s,'beta',{id:'return-b',type:'travel',to:'east'});
 s=tick(s,3);
 s=grandDiplomacyCommand(s,'alpha',{id:'peace-meeting',type:'meeting',other:'beta',systemId:'frontier'});
 s=grandDiplomacyCommand(s,'beta',{id:'peace-accept',type:'accept-meeting',meetingId:'peace-meeting'});
 s=grandDiplomacyCommand(s,'alpha',{id:'peace-travel-a',type:'travel',to:'frontier'});
 s=grandDiplomacyCommand(s,'beta',{id:'peace-travel-b',type:'travel',to:'frontier'});
 s=tick(s,4);
 s=grandDiplomacyCommand(s,'alpha',{id:'peace-offer',type:'offer',meetingId:'peace-meeting',kind:'peace',treatyKey:'peace'});
 s=grandDiplomacyCommand(s,'beta',{id:'peace-answer',type:'answer',offerId:'peace-offer',accept:true});
 assert.equal(s.diplomacy.wars.length,0);assert.equal(s.diplomacy.news.at(-1).kind,'peace');
});
test('invalid travel, duplicate commands and corrupt state are rejected',()=>{
 const s=contact(fresh());
 assert.throws(()=>cmd(s,'alpha','travel',{to:'east'}),/Travel destination/);
 const n=cmd(s,'alpha','meeting',{other:'beta',systemId:'frontier'});
 assert.equal(cmd(n,'alpha','meeting',{other:'beta',systemId:'frontier'}),n);
 assert.throws(()=>cmd(n,'beta','meeting',{other:'alpha',systemId:'west'}),/reused/);
 const bad=structuredClone(s);bad.diplomacy.ambassadors.pop();
 assert.throws(()=>validateGrandDiplomacy(bad));
});
test('cargo agreements require consent and delivery transfers existing stock once',async()=>{
 const {deliverGrandCargo,grandCargoBoxes}=await import('../shared/grand-campaign-diplomacy.mjs');
 let s=meeting(contact(fresh()));
 s=cmd(s,'alpha','offer',{meetingId:'meeting-1',kind:'cargo',treatyKey:'cargo-deal',give:{ore:12},receive:{credits:30}});
 s=cmd(s,'beta','answer',{offerId:'offer-1',accept:true});
 assert.equal(grandCargoBoxes({ore:12,credits:30}),42);
 const before=structuredClone(s);
 s=deliverGrandCargo(s,{offerId:'offer-1',deliveryId:'delivery-1'});
 assert.equal(s.economy.accounts[0].balance.ore,before.economy.accounts[0].balance.ore-12);
 assert.equal(s.economy.accounts[0].balance.credits,before.economy.accounts[0].balance.credits+30);
 assert.equal(s.economy.accounts[1].balance.ore,before.economy.accounts[1].balance.ore+12);
 assert.equal(deliverGrandCargo(s,{offerId:'offer-1',deliveryId:'delivery-1'}),s);
 assert.throws(()=>deliverGrandCargo(s,{offerId:'offer-1',deliveryId:'different'}),/reused/);
 before.economy.accounts[1].balance.credits=0;
 const snapshot=structuredClone(before);
 assert.throws(()=>deliverGrandCargo(before,{offerId:'offer-1',deliveryId:'delivery-2'}),/Insufficient/);
 assert.deepEqual(before,snapshot);
});
test('authenticated diplomacy and trusted contact rulings persist across reload',async()=>{
 const {DatabaseSync}=await import('node:sqlite');
 const {readFileSync}=await import('node:fs');
 const {insertGrandCampaign,acceptGrandCampaign,recordGrandDiplomacyRuling,loadGrandCampaign,advanceGrandCampaignTurn}=await import('../worker/grand-campaign-persistence.mjs');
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
  assert.equal(await recordGrandDiplomacyRuling(db,'campaign',1,{type:'contact',contact:{id:'contact',empires:['alpha','beta'],roll:1,communicationsProblem:false,bothExploring:true}}),2);
  const call=(actor,rev,command)=>grandCampaignRoute({db,user:{id:actor},env:{GRAND_CAMPAIGN_ENABLED:'1'},
   path:'/api/grand-campaigns/campaign/diplomacy',req:new Request('https://example.test/',{method:'POST',body:JSON.stringify({expectedRevision:rev,command})})});
  const meeting={id:'meeting',type:'meeting',other:'beta',systemId:'frontier'};
  assert.equal((await call('other',2,meeting)).status,404);
  assert.equal((await call('owner',2,meeting)).status,200);
  assert.equal((await call('owner',2,meeting)).status,200);
  assert.equal((await call('player',2,{id:'accept',type:'accept-meeting',meetingId:'meeting'})).status,409);
  assert.equal((await call('player',3,{id:'accept',type:'accept-meeting',meetingId:'meeting'})).status,200);
  assert.equal(await advanceGrandCampaignTurn(db,'campaign',4,1),5);
  const view=await loadGrandCampaign(db,'campaign','player');
  assert.equal(view.diplomacy.turn,1);assert.equal(view.diplomacy.meetings[0].status,'agreed');
 }finally{sql.close();}
});
