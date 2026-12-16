import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
import worker from '../worker/index.mjs';
import {applyCampaignCommand} from '../worker/campaign-persistence.mjs';
import {testProgressionCampaignDefinition} from '../shared/campaign-setup.mjs';
import {campaignFleetRules,campaignHullSupported} from '../shared/campaign-fleet.mjs';
import {listBuiltinShips,getBuiltinShip} from '../shared/ship-catalog.mjs';

// Actual Worker routes, full migration chain and actual ship/battle modules.
// The finish fixture below is deliberately controlled; it tests the real
// handoff, not the tactical command sequence needed to win a battle.
test('Worker/SQLite: two factions, campaign battle launch, private views, aftermath and continued campaign',async()=>{
 const sqlite=new DatabaseSync(':memory:');
 try{
  for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
  const DB={prepare(sql){const query=sqlite.prepare(sql);let args=[];function run(){return {meta:{changes:Number(query.run(...args).changes)}};}return {bind(...v){args=v;return this;},async first(){return query.get(...args)||null;},async all(){return {results:query.all(...args)};},async run(){return run();},runSync:run};},async batch(statements){sqlite.exec('BEGIN');try{const result=statements.map(s=>s.runSync());sqlite.exec('COMMIT');return result;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
  const env={DB,TACTICAL_CAMPAIGN_ENABLED:'1',ASSETS:{fetch:()=>new Response('assets')}};
  for(const user of ['p1','p2','p3']){sqlite.prepare('INSERT INTO users(id,display_name,password_hash) VALUES(?,?,?)').run(user,user,'fixture');const hash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(user))).toString('hex');sqlite.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+1 day'))").run(hash,user);}
  async function call(path,who='p1',method='GET',body){const response=await worker.fetch(new Request('https://battle.test/api'+path,{method,headers:{authorization:'Bearer '+who,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})}),env);return {status:response.status,body:await response.json()};}
  const ok=async(path,who='p1',method='GET',body,status=200)=>{const r=await call(path,who,method,body);assert.equal(r.status,status,JSON.stringify(r.body));return r.body;};
  const catalog=await ok('/campaigns/catalog');const alpha='centauri-vorchan-v3-2e-sf',beta='minbari-torotha-v2-2e-sf';
  assert.ok(catalog.some(h=>h.id===alpha));assert.ok(catalog.some(h=>h.id===beta));
  assert.notEqual(campaignFleetRules.lookup(alpha).faction,campaignFleetRules.lookup(beta).faction);
  assert.ok(catalog.every(h=>campaignHullSupported(campaignFleetRules.lookup(h.id))));
  const scenario=testProgressionCampaignDefinition();scenario.routes[0].pulses=1;scenario.maxPulses=8;scenario.progression.holdPulses=2;
  scenario.sides[0].faction=campaignFleetRules.lookup(alpha).faction;scenario.sides[1].faction=campaignFleetRules.lookup(beta).faction;
  scenario.facilities.push({id:'forward-base',slot:'alpha',systemId:'east',hexId:'h-3-2',repairCapacity:1,productionCapacity:0,supply:true});
  scenario.objectives=[{slot:'alpha',kind:'hold-hex',systemId:'east',hexId:'h-3-1'},{slot:'beta',kind:'hold-hex',systemId:'west',hexId:'h-4-4'}];
  const profile=scenario.economy.construction.find(p=>p.class===campaignFleetRules.lookup(alpha).class);assert.ok(profile);profile.pulses=2;
  const created=await ok('/campaigns','p1','POST',{commandId:'worker-create',opponentId:'p2',scenario},201);
  const path='/campaigns/'+created.id;let seq=0;
  // Force the real Worker launch, aftermath, repair and victory through
  // the paged representation; this is synthetic history, not a second battle.
  await applyCampaignCommand(DB,{campaignId:created.id,actorId:'p1',expectedRevision:created.revision,commandId:'long-history-fixture',command:{type:'fixture'}},s=>{s.journal.push({type:'fixture',audience:['p1'],message:'🛰️'.repeat(100000)});});
  assert.ok(JSON.parse(sqlite.prepare('SELECT state_json FROM tactical_campaigns WHERE id=?').get(created.id).state_json)._storage);
  assert.ok((await ok('/campaigns','p1')).some(c=>c.id===created.id&&c.name===scenario.name));
  assert.equal((await ok('/campaigns','p3')).some(c=>c.id===created.id),false);
  assert.equal((await ok('/campaigns','p1','POST',{commandId:'worker-create',opponentId:'p2',scenario})).id,created.id);
  const view=who=>ok(path,who);
  const send=async(who,area,command,commandId='worker-'+(++seq))=>ok(path+'/'+area,who,'POST',{commandId,expectedRevision:(await view(who)).revision,command});
  assert.equal((await call(path,'p3')).status,404);
  await send('p1','setup',{type:'deploy',ships:[{catalogId:alpha,systemId:'west',hexId:'h-0-2'}]});
  assert.equal((await view('p2')).systems,undefined);
  await send('p2','setup',{type:'accept'});
  await send('p2','setup',{type:'deploy',ships:[{catalogId:beta,systemId:'east',hexId:'h-4-2'}]});
  await send('p1','setup',{type:'start'});
  const a=(await view('p1')).taskForces[0].id,b=(await view('p2')).taskForces[0].id;
  await send('p1','economy',{type:'build',queueId:'worker-build',facilityId:'west-yard',purchase:{catalogId:alpha},cp:0});
  const pulse=async(overA={},overB={})=>{
   const va=await view('p1'),vb=await view('p2'),pulse=va.pulse+1;
   const orders=(v,over)=>v.taskForces.map(f=>({taskForceId:f.id,mission:'combat',path:[],...(over[f.id]??{})}));
   await send('p1','movement',{type:'orders',pulse,orders:orders(va,overA)});
   assert.equal((await view('p2')).orders.length,0);
   await send('p1','movement',{type:'lock-orders',pulse});
   await send('p2','movement',{type:'orders',pulse,orders:orders(vb,overB)});
   await send('p2','movement',{type:'lock-orders',pulse});
  };
  await pulse({[a]:{jump:{routeId:'link',destinationHexId:'h-3-2'}}});
  await pulse({}, {[b]:{path:['h-3-2']}});
  const before=await view('p1');assert.equal(before.status,'awaiting-battle');const encounterId=before.movement.encounters[0].id;
  const launch=await send('p1','movement',{type:'encounter-decision',encounterId,choice:'fight'});
  assert.ok(launch.battleId,JSON.stringify(launch));const gameId=launch.battleId;
  const battle=await ok('/games/'+gameId);assert.equal(battle.automated,true);assert.equal(battle.game.status,'active');assert.equal(battle.ships.length,2);
  assert.equal((await call('/games/'+gameId,'p3')).status,403);
  const retry=await ok(path+'/battle','p2','POST',{encounterId,expectedRevision:before.revision});
  assert.equal(retry.gameId,gameId);assert.equal(retry.duplicate,true);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM campaign_battle_links').get().n,1);
  assert.equal((await call(path+'/aftermath','p1','POST',{encounterId,expectedRevision:launch.view.revision})).status,409);
  // Complete a genuine first tactical power command, then inject a controlled
  // finished-state fixture in this isolated database to exercise aftermath.
  const own=battle.ships.find(s=>s.owner_id==='p1');
  await ok('/games/'+gameId+'/battle-command','p1','POST',{expectedRevision:battle.game.revision,command:{type:'power',shipId:own.id}});
  const stored=sqlite.prepare('SELECT revision,state_json FROM battle_states WHERE game_id=?').get(gameId);
  const state=JSON.parse(stored.state_json),winner=state.ships.find(s=>s.owner_id==='p1'),loser=state.ships.find(s=>s.owner_id==='p2');
  const repairSystem=campaignFleetRules.lookup(alpha).scs.systems.find(s=>s.kind==='engine'&&s.boxes>1);
  assert.ok(repairSystem);winner.private_state.trial.condition.damage.tracks[repairSystem.id].marked=1;
  loser.withdrawn=true;state.status='finished';state.winner='p1';
  const rev=stored.revision+1;
  sqlite.prepare('UPDATE battle_states SET revision=?,state_json=? WHERE game_id=?').run(rev,JSON.stringify(state),gameId);
  sqlite.prepare("UPDATE games SET status='finished',revision=? WHERE id=?").run(rev,gameId);
  const result=await ok(path+'/aftermath','p1','POST',{encounterId,expectedRevision:launch.view.revision});
  assert.equal(result.view.status,'active');assert.equal(result.view.units[0].condition.condition.damage.tracks[repairSystem.id].marked,1);
  assert.equal((await ok(path+'/aftermath','p2','POST',{encounterId,expectedRevision:launch.view.revision})).duplicate,true);
  await send('p1','logistics',{type:'repair',queueId:'worker-repair',unitId:result.view.units[0].id,mode:'self',systemId:repairSystem.id});
  const ready=(await view('p1')).queues.find(q=>q.status==='ready');assert.ok(ready);
  await send('p1','economy',{type:'deploy-reinforcement',queueId:ready.id});
  await pulse({}, {[b]:{path:['h-4-2']}});
  const repaired=(await view('p1')).units.find(u=>u.taskForceId===a);assert.equal(repaired.condition.condition.damage.tracks[repairSystem.id].marked,0);assert.equal(repaired.enduranceAge,0);
  await pulse({[a]:{path:['h-3-1']}});await pulse();
  assert.equal((await view('p1')).result.winner,'p1');assert.equal((await view('p2')).status,'completed');
  env.TACTICAL_CAMPAIGN_ENABLED='0';assert.equal((await call('/campaigns')).status,404);
  assert.equal((await call('/ships/catalog')).status,200);
 }finally{sqlite.close();}
});

test('campaign admission does not remove reviewed specialist ships from the skirmish catalogue',()=>{
 const all=listBuiltinShips(),eligible=campaignFleetRules.catalog();
 const excluded=all.filter(h=>h.selectable&&h.automaticCombatReady&&!campaignHullSupported(getBuiltinShip(h.id)));
 assert.ok(excluded.length>0);assert.ok(eligible.length>0);
 for(const h of excluded){assert.ok(all.some(s=>s.id===h.id));assert.ok(!eligible.some(s=>s.id===h.id));}
});
