import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import worker from '../worker/index.mjs';
import {applyCampaignCommand} from '../worker/campaign-persistence.mjs';
import {testProgressionCampaignDefinition} from '../shared/campaign-setup.mjs';
import {campaignFleetRules,campaignHullSupported} from '../shared/campaign-fleet.mjs';
import {listBuiltinShips,getBuiltinShip} from '../shared/ship-catalog.mjs';

import {executeResearchStep,requiredActors} from '../shared/automated-battle.mjs';
import {aiObservation,rankAITargets} from '../shared/battle-ai.mjs';
import {aiEWCommand,aiFireCommand} from '../shared/battle-ai-combat.mjs';
import {movementOptions} from '../shared/movement-options.mjs';
import {validateFireDeclaration} from '../shared/fire-orders.mjs';
import {hexDistance} from '../shared/phases.mjs';

// An offline command proposal from the ordinary passive controller. The
// sentinel stops before execution: this clone is NEVER written to storage.
// Every selected command, including dice acknowledgements, goes through
// the real authenticated Worker route for its actual owning player.
function propose(state,actor,policy){
 if(state.diceRequest){const d=state.diceRequest;return {type:d.values?'dice-ok':'dice-roll',requestId:d.id};}
 const stop={};let selected;
 try{executeResearchStep({...structuredClone(state),interactiveDice:false},actor,ctx=>{selected=policy(ctx);throw stop;},()=>{throw Error('Command proposal must not roll dice');});}
 catch(e){if(e!==stop)throw e;}
 assert.ok(selected,'No legal command proposed for '+state.phase);return selected;
}
const tracks=ship=>ship.private_state.trial.condition.damage.tracks;
const totalDamage=ship=>Object.values(tracks(ship)).reduce((n,x)=>n+x.marked,0);
function repairChoice(h,ship,initial={}){
 const d=tracks(ship),sys=h.scs.systems,changed=x=>d[x.id]?.marked>(initial[x.id]?.marked??0);
 const partial=sys.find(x=>x.kind!=='structure'&&changed(x)&&d[x.id].marked<x.boxes);
 if(partial)return {mode:'self',systemId:partial.id,trackId:partial.id};
 const primary=sys.find(x=>x.kind==='structure'&&x.section==='primary'&&changed(x));
 const damaged=primary??sys.find(x=>x.kind==='structure'&&changed(x))??sys.find(x=>x.kind!=='structure'&&changed(x)&&d[x.id]?.marked>=x.boxes);
 return damaged?{mode:'facility',section:damaged.section,facilityId:'forward-base',trackId:damaged.id}:null;
}
function policy(ctx,exercise){
 const {state:s,actorId,ship,command,ships}=ctx;
 if(!ship||ship.owner_id!==actorId)return command;
 const t=ship.private_state.trial,h=campaignFleetRules.lookup(t.libraryId);
 const alpha=s.ships.find(x=>x.owner_id==='p1'),beta=s.ships.find(x=>x.owner_id==='p2');
 const enemy=actorId==='p1'?beta:alpha;
 const retreat=exercise.retreat;
 if(s.phase==='movement'&&['move','movement-done'].includes(command.type)&&!t.movement.state.started){
  const desired=actorId==='p2'&&retreat?-3:actorId==='p1'&&retreat?0:Math.min(3,Math.max(0,actorId==='p1'?13-ship.r:ship.r-18));
  if(ship.speed!==desired){
   const options=movementOptions(ship,s.turn,s.mapPreset,null,{navigationOnly:true,allocationLimit:40,speedChangeLimit:3,compactAllocations:true});
   const choices=options.flatMap(o=>o.choices).filter(c=>c.action.type==='speed'&&!c.overthrust.length&&Math.abs(c.position.speed-desired)<Math.abs(ship.speed-desired)).sort((a,b)=>Math.abs(a.position.speed-desired)-Math.abs(b.position.speed-desired)||a.cost-b.cost);
   if(choices.length)return {type:'move',action:choices[0].action};
  }
 }
 if(command.type==='ew'){
  const observation=aiObservation(s,actorId,ship,'ew');return aiEWCommand(observation,command,enemy.id);
 }
 if(command.type==='fire'&&!retreat&&hexDistance(ship,enemy)<=8){
  // Limit the exercise to one ordinary shot per side per turn. The beta
  // player is testing withdrawal; alpha does not deliberately destroy it.
  if(actorId==='p1'&&exercise.alphaShots>=1)return command;
  const observation=aiObservation(s,actorId,ship,'fire'),validateShot=shot=>{
   try{validateFireDeclaration({playerId:actorId,ships,fire:{shots:[shot]},turn:s.turn,ewSnapshot:s.ewSnapshot,elintDisruptions:s.elintDisruptions});return true;}
   catch(e){if(e instanceof RangeError)return false;throw e;}
  };
  const proposed=aiFireCommand(observation,command,rankAITargets(observation),enemy.id,{validateShot});
  const shots=proposed.fire.shots.filter(x=>x.role==='offensive'&&x.targetId===enemy.id);
  const gun=shots.find(x=>h.weaponMounts.find(m=>m.id===x.mountId)?.weaponId===(actorId==='p2'?'fusion-cannon':'twin-array'))??shots[0];
  if(gun){
   if(actorId==='p1')exercise.alphaShots++;
   exercise.shots++;
   return {...command,fire:{shots:[gun]}};
  }
 }
 return command;
}

test('Stage 11C: actual two-player interactive combat, withdrawal, campaign repair, reinforcement and victory',async(t)=>{
 const dir=mkdtempSync(join(tmpdir(),'b5w-playthrough-')),database=join(dir,'campaign.sqlite');let sqlite=new DatabaseSync(database);
 const reopen=()=>{sqlite.close();sqlite=new DatabaseSync(database);};
 // Test-only deterministic campaign seed and ordinary tactical dice stream.
 let rng=0x1738fda3;const next=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return rng>>>0;};
 t.mock.method(crypto,'getRandomValues',array=>{for(let i=0;i<array.length;i++)array[i]=next();return array;});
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
  const scenario=testProgressionCampaignDefinition();scenario.routes[0].pulses=1;scenario.maxPulses=40;scenario.progression.holdPulses=2;scenario.sides[0].ep=10000;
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
  // Use a reproducible stream of ordinary, in-range random dice only in
  // this test process. The Worker still owns dice requests and every result.
  rng=0x72a4cd91;
  const exercise={retreat:false,alphaShots:0,shots:0,dice:0,queuedDice:0,combatRolls:0,acknowledgements:0,actions:0,phases:new Set(),actors:new Set()};
  let state,finishedResponse=null;
  const readBattle=()=>{const row=sqlite.prepare('SELECT revision,state_json FROM battle_states WHERE game_id=?').get(gameId);return {revision:row.revision,state:JSON.parse(row.state_json)};};
  const initial=structuredClone(tracks(readBattle().state.ships.find(x=>x.owner_id==='p1')));
  {
   for(let i=0;i<1800;i++){
    const stored=readBattle();state=stored.state;
    if(state.status==='finished')break;
    assert.ok(state.turn<=32,JSON.stringify({error:'Tactical exercise exceeded turn 32',shots:exercise.shots,dice:exercise.dice,retreat:exercise.retreat,ships:state.ships.map(x=>({q:x.q,r:x.r,speed:x.speed,facing:x.facing,damage:totalDamage(x)}))}));
    const alphaShip=state.ships.find(x=>x.owner_id==='p1');
    if(exercise.shots>0&&repairChoice(campaignFleetRules.lookup(alpha),alphaShip,initial))exercise.retreat=true;
    const actor=requiredActors(state)[0];assert.ok(actor,'Active battle lacks an actor');
    const command=propose(state,actor,ctx=>policy(ctx,exercise));
    exercise.actions++;exercise.actors.add(actor);exercise.phases.add(state.phase);
    if(['dice-roll','initiative','combat-roll','critical-roll'].includes(command.type))exercise.dice++;
    if(command.type==='dice-roll')exercise.queuedDice++;
    if(command.type==='combat-roll')exercise.combatRolls++;
    if(['dice-ok','combat-ok','critical-ok'].includes(command.type))exercise.acknowledgements++;
    if(command.type==='fire')console.log('Stage 11C fire: '+JSON.stringify({turn:state.turn,actor,shots:command.fire.shots.length,ships:state.ships.map(x=>({r:x.r,speed:x.speed,damage:totalDamage(x)}))}));
    if(i===1){const wrong=actor==='p1'?'p2':'p1';assert.notEqual((await call('/games/'+gameId+'/battle-command',wrong,'POST',{expectedRevision:stored.revision-1,command})).status,200);}
    const response=await call('/games/'+gameId+'/battle-command',actor,'POST',{expectedRevision:stored.revision,command});
    assert.equal(response.status,200,JSON.stringify({turn:state.turn,phase:state.phase,actor,command,body:response.body}));
    if(response.body.status==='finished'){finishedResponse=response.body;break;}
    if(i%25===24)reopen();
   }
  }
  const stored=readBattle();state=stored.state;
  assert.equal(state.status,'finished','Battle exceeded command budget without a genuine finish');
  assert.equal(state.winner,'p1','The scripted beta withdrawal must leave alpha holding the field');
  assert.ok(state.ships.find(x=>x.owner_id==='p2').withdrawn,'Beta must withdraw by engine movement');
  assert.ok(exercise.shots>0&&exercise.combatRolls>0&&exercise.acknowledgements>0&&exercise.actors.size===2,JSON.stringify({error:'Combat and interactive dice must actually execute',shots:exercise.shots,dice:exercise.dice,actors:[...exercise.actors],turn:state.turn}));
  for(const phase of ['power','initiative','ew_commit','movement','fire_commit','fire_resolution'])assert.ok(exercise.phases.has(phase),'Missing '+phase);
  assert.ok(sqlite.prepare("SELECT count(*) AS n FROM events WHERE game_id=? AND event_type='ship_withdrew'").get(gameId).n>0);
  assert.ok(sqlite.prepare("SELECT count(*) AS n FROM events WHERE game_id=? AND event_type='dice_rolled'").get(gameId).n>0);
  const alphaShip=state.ships.find(x=>x.owner_id==='p1'),repair=repairChoice(campaignFleetRules.lookup(alpha),alphaShip,initial);
  assert.ok(repair&&totalDamage(alphaShip)>0,'Actual tactical fire must leave repairable damage');
  const result=await ok(path+'/aftermath','p1','POST',{encounterId,expectedRevision:(await view('p1')).revision});
  assert.equal(result.view.status,'active');
  const survivor=result.view.units.find(u=>u.taskForceId===a);assert.ok(survivor);
  assert.deepEqual(survivor.condition.condition.damage.tracks,tracks(alphaShip));
  assert.equal(result.view.battleLinks[0].battleRevision,stored.revision);
  assert.equal((await ok(path+'/aftermath','p2','POST',{encounterId,expectedRevision:launch.view.revision})).duplicate,true);
  assert.equal((await view('p2')).battleLinks[0].outcomes.some(o=>o.condition&&o.ownerId==='p1'),false);
  // Mandatory retreat before facility service, with no synthetic roster edits.
  const opposing=await view('p2');assert.ok(opposing.taskForces.find(f=>f.id===b)?.retreat);
  await pulse({}, {[b]:{path:['h-4-2']}});
  const {trackId,...repairOrder}=repair;
  const damaged=(await view('p1')).units.find(u=>u.id===survivor.id),marked=damaged.condition.condition.damage.tracks[trackId].marked;
  assert.ok(marked>0);
  await send('p1','logistics',{type:'repair',queueId:'worker-repair',unitId:survivor.id,...repairOrder});
  const ready=(await view('p1')).queues.find(q=>q.status==='ready');assert.ok(ready);
  await send('p1','economy',{type:'deploy-reinforcement',queueId:ready.id});
  const scheduled=(await view('p1')).queues.find(q=>q.kind==='repair'&&q.unitId===survivor.id);assert.ok(scheduled);
  for(let i=0;i<scheduled.duration;i++)await pulse();
  const repaired=(await view('p1')).units.find(u=>u.id===survivor.id);
  assert.equal(repaired.condition.condition.damage.tracks[trackId].marked,0);assert.equal(repaired.enduranceAge,0);
  assert.equal((await view('p1')).queues.find(q=>q.id===scheduled.id).status,'completed');
  await pulse({[a]:{path:['h-3-1']}});await pulse();
  assert.equal((await view('p1')).result.winner,'p1');assert.equal((await view('p2')).status,'completed');
  assert.equal((await view('p1')).result.summary.repairs,1);assert.equal((await view('p1')).result.summary.reinforcements,1);
  reopen();assert.equal((await view('p1')).result.outcome,'victory');assert.equal((await view('p2')).result.outcome,'defeat');
  console.log('Stage 11C evidence: '+JSON.stringify({tacticalTurns:state.turn,commands:exercise.actions,shotDeclarations:exercise.shots,rollCommands:exercise.dice,queuedDiceRequestsRolled:exercise.queuedDice,combatRollCommands:exercise.combatRolls,acknowledgements:exercise.acknowledgements,phases:[...exercise.phases],damage:totalDamage(alphaShip),repairTrack:trackId,repairBoxes:marked,repairPulses:scheduled.duration,campaignPulses:(await view('p1')).pulse,automaticAftermath:finishedResponse?.campaignAftermath?.applied===true}));
  env.TACTICAL_CAMPAIGN_ENABLED='0';assert.equal((await call('/campaigns')).status,404);
  assert.equal((await call('/ships/catalog')).status,200);
 }finally{sqlite.close();rmSync(dir,{recursive:true,force:true});}
});
