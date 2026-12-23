import test from 'node:test';
import assert from 'node:assert/strict';
import {createGrandCampaign,acceptGrandInvitation,grandCampaignView,validateGrandCampaign} from '../shared/grand-campaign-state.mjs';
import {applyGrandVisibilityRuling,knownGrandSystems} from '../shared/grand-campaign-visibility.mjs';
import {quoteGrandBeaconRoute} from '../shared/grand-campaign-geography.mjs';
const fresh=()=>acceptGrandInvitation(createGrandCampaign({id:'campaign',ownerId:'owner',playerId:'player'}),'player');
const restricted=(...empires)=>({mode:'restricted',empires});
const publicAudience={mode:'public',empires:[]};
const policy={id:'hide-east',type:'system-policy',systemId:'east',audience:restricted()};
test('restricted map projections remove systems, gates, links and itinerary references',()=>{
 const s=applyGrandVisibilityRuling(fresh(),policy);
 const v=grandCampaignView(s,'owner'),other=grandCampaignView(s,'player');
 assert.ok(!v.systems.some(x=>x.id==='east'));
 assert.ok(!v.geography.systems.some(x=>x.id==='east'));
 assert.equal(v.geography.lanes.length,0);
 assert.ok(!v.geography.gates.some(x=>x.systemId==='east'));
 assert.ok(!v.diplomacy.travelTimes.some(t=>t.from==='east'||t.to==='east'));
 assert.ok(other.systems.some(x=>x.id==='east'));
 assert.ok(!knownGrandSystems(s,'alpha').has('east'));
 assert.equal(quoteGrandBeaconRoute(s,'alpha','west','east',knownGrandSystems(s,'alpha')),null);
 assert.equal(applyGrandVisibilityRuling(s,policy),s);
 assert.throws(()=>applyGrandVisibilityRuling(s,{...policy,audience:publicAudience}),/reused/);
});
test('explicit grants, notices and revocation preserve audience boundaries',()=>{
 let s=applyGrandVisibilityRuling(fresh(),policy);
 const notice={id:'publish',type:'publish-notice',noticeId:'notice',title:'Administrative notice',body:'Private planning note',audience:restricted('beta')};
 s=applyGrandVisibilityRuling(s,notice);
 assert.equal(grandCampaignView(s,'owner').notices.length,0);
 assert.equal(grandCampaignView(s,'player').notices[0].body,'Private planning note');
 assert.equal(grandCampaignView(s,'player').notices[0].audience,undefined);
 s=applyGrandVisibilityRuling(s,{id:'share',type:'system-policy',systemId:'east',audience:restricted('alpha')});
 assert.ok(grandCampaignView(s,'owner').systems.some(x=>x.id==='east'));
 s=applyGrandVisibilityRuling(s,{id:'revoke',type:'notice-audience',noticeId:'notice',audience:restricted()});
 assert.equal(grandCampaignView(s,'player').notices.length,0);
 s=applyGrandVisibilityRuling(s,{id:'release',type:'publish-notice',noticeId:'public',title:'Public',body:'Published notice',audience:publicAudience});
 assert.equal(grandCampaignView(s,'owner').notices.length,1);
 assert.equal(grandCampaignView(s,'player').notices.length,1);
 assert.equal(grandCampaignView(s,'outsider'),null);
 validateGrandCampaign(JSON.parse(JSON.stringify(s)));
});
test('invalid grants and malformed snapshots fail closed',()=>{
 const s=fresh();
 assert.throws(()=>applyGrandVisibilityRuling(s,{...policy,audience:restricted('unknown')}));
 const bad=structuredClone(s);bad.visibility.systems.push({systemId:'missing',audience:publicAudience});
 assert.throws(()=>validateGrandCampaign(bad));
 assert.equal(s.visibility.systems.length,0);
});
test('visibility rulings persist with revision guards and no public mutation route',async()=>{
 const {DatabaseSync}=await import('node:sqlite'),{readFileSync}=await import('node:fs');
 const {insertGrandCampaign,acceptGrandCampaign,recordGrandVisibilityRuling,loadGrandCampaign}=await import('../worker/grand-campaign-persistence.mjs');
 const sql=new DatabaseSync(':memory:');
 sql.exec("CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('owner'),('player');");
 sql.exec(readFileSync(new URL('../migrations/20261218_grand_campaigns.sql',import.meta.url),'utf8'));
 const db={prepare(query){function bound(args=[]){return {bind:(...a)=>bound(a),first:async()=>sql.prepare(query).get(...args)??null,
  all:async()=>({results:sql.prepare(query).all(...args)}),run:async()=>({meta:{changes:Number(sql.prepare(query).run(...args).changes)}})};}return bound();},
  batch:async statements=>{sql.exec('BEGIN');try{for(const s of statements)await s.run();sql.exec('COMMIT');}catch(e){sql.exec('ROLLBACK');throw e;}}};
 try{
  await insertGrandCampaign(db,createGrandCampaign({id:'campaign',ownerId:'owner',playerId:'player'}),'hash');
  await acceptGrandCampaign(db,'campaign','player',0);
  assert.equal(await recordGrandVisibilityRuling(db,'campaign',1,policy),2);
  assert.equal(await recordGrandVisibilityRuling(db,'campaign',1,policy),2);
  await assert.rejects(recordGrandVisibilityRuling(db,'campaign',1,{...policy,id:'release',audience:publicAudience}),/stale-revision/);
  assert.ok(!(await loadGrandCampaign(db,'campaign','owner')).systems.some(x=>x.id==='east'));
  assert.ok((await loadGrandCampaign(db,'campaign','player')).systems.some(x=>x.id==='east'));
 }finally{sql.close();}
});
test('hidden locations cannot be queried or used for diplomatic meetings',async()=>{
 const {resolveGrandFirstContact,grandDiplomacyCommand}=await import('../shared/grand-campaign-diplomacy.mjs');
 let s=applyGrandVisibilityRuling(fresh(),policy);
 s=resolveGrandFirstContact(s,{id:'contact',empires:['alpha','beta'],roll:1,communicationsProblem:false,bothExploring:false});
 assert.throws(()=>grandDiplomacyCommand(s,'alpha',{id:'meet',type:'meeting',other:'beta',systemId:'east'}),/unavailable/);
 assert.throws(()=>grandDiplomacyCommand(s,'alpha',{id:'travel',type:'travel',to:'east'}),/destination/);
});
