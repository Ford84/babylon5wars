import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {newSetup,testCampaignDefinition} from '../shared/campaign-setup.mjs';
import {campaignRoll,encodedState} from '../shared/campaign-state.mjs';
import {launchCampaignBattle,campaignBattleStatus,readCampaignBattleHandoff} from '../worker/campaign-battle-persistence.mjs';

const sql1=readFileSync(new URL('../migrations/20261214_tactical_campaigns.sql',import.meta.url),'utf8');
const sql2=readFileSync(new URL('../migrations/20261215_campaign_battle_links.sql',import.meta.url),'utf8');
const schema=`
 CREATE TABLE games(id TEXT PRIMARY KEY,title TEXT,host_id TEXT,status TEXT,map_preset TEXT,map_shape TEXT,model_id TEXT,mode TEXT,battle_year INTEGER,revision INTEGER DEFAULT 0,phase_id TEXT DEFAULT 'power',turn INTEGER DEFAULT 1);
 CREATE TABLE memberships(game_id TEXT REFERENCES games(id),user_id TEXT,role TEXT,PRIMARY KEY(game_id,user_id));
 CREATE TABLE ships(id TEXT PRIMARY KEY,game_id TEXT REFERENCES games(id),owner_id TEXT,label TEXT,q INTEGER,r INTEGER,facing INTEGER,speed INTEGER,public_state_json TEXT,private_state_json TEXT);
 CREATE TABLE battle_states(game_id TEXT PRIMARY KEY REFERENCES games(id),revision INTEGER,state_json TEXT);
 CREATE TABLE events(id TEXT PRIMARY KEY,game_id TEXT REFERENCES games(id),turn INTEGER,phase_id TEXT,actor_id TEXT,event_type TEXT,public_json TEXT);
`;
function fixture(){
 const s=newSetup({campaignId:'transaction-fixture',ownerId:'p1',opponentId:'p2',seed:42,scenario:testCampaignDefinition(),creationFingerprint:'c'.repeat(64)});
 s.status='awaiting-battle';s.revision=3;s.pulse=1;s.setup.consent.forEach(c=>{c.accepted=true;c.ready=true;});
 const location={kind:'system',systemId:'west',hexId:'h-1-2'};
 s.taskForces=['a','b'].map((id,i)=>({id,ownerId:'p'+(i+1),mission:'combat',location}));
 s.units=s.taskForces.map((f,i)=>({id:'unit-'+i,ownerId:f.ownerId,taskForceId:f.id,catalogId:'hull-'+i,kind:'ship',condition:{initial:true},dataRevision:1,purchase:{catalogId:'hull-'+i},combatPoints:200}));
 s.movement={locked:[],encounters:[{id:'encounter-1-0',pulse:1,location,taskForceIds:['a','b'],decisions:[{ownerId:'p1',choice:'fight'},{ownerId:'p2',choice:null}],status:'battle-requested'}]};return s;
}
function adapter(raw,{failWrite=false}={}){
 return {prepare(sql){return {bind(...args){return {sql,args,async first(){return raw.prepare(sql).get(...args)??null;}}}}},
 async batch(statements){raw.exec('BEGIN');try{const results=statements.map((s,i)=>{if(failWrite&&i===5)throw Error('Injected persistence failure');return {meta:{changes:Number(raw.prepare(s.sql).run(...s.args).changes)}}});raw.exec('COMMIT');return results;}catch(e){raw.exec('ROLLBACK');throw e;}}};
}
function engine(){
 return {lookup:id=>({id,selectable:true,automaticCombatReady:true,dataRevision:1}),newId:()=>crypto.randomUUID(),die:(sides,s)=>campaignRoll(s,sides),
 makeRow:({unit,position,battleUnitId})=>({id:battleUnitId,owner_id:unit.ownerId,label:unit.catalogId,...position}),
 validateRows(){},create(rows,players,die){return {status:'active',turn:1,phase:'power',journal:[],scenario:{id:'campaign-encounter'},mapEnvironment:'normal-space',ships:rows.map(r=>({...r,public_state:{libraryId:r.label},private_state:{trial:{condition:{marker:die(10)}}}}))};},
 applyReadiness(){}}; 
}
const args={campaignId:'transaction-fixture',encounterId:'encounter-1-0',actorId:'p1',expectedRevision:3};
test('atomic SQLite launch, replay, failure rollback, membership and result boundary',async()=>{
 const raw=new DatabaseSync(':memory:');
 try{
 raw.exec('PRAGMA foreign_keys=ON;'+schema+sql1+sql2);
 const s=fixture();raw.prepare('INSERT INTO tactical_campaigns(id,revision,state_json) VALUES(?,?,?)').run(s.id,s.revision,encodedState(s));
 const count=t=>Number(raw.prepare('SELECT COUNT(*) AS n FROM '+t).get().n);
 await assert.rejects(launchCampaignBattle(adapter(raw,{failWrite:true}),args,engine()),/Injected persistence failure/);
 assert.equal(count('games'),0);assert.equal(count('ships'),0);assert.equal(count('campaign_battle_links'),0);assert.equal(raw.prepare('SELECT revision FROM tactical_campaigns').get().revision,3);
 await assert.rejects(launchCampaignBattle(adapter(raw),{...args,actorId:'outsider'},engine()),{code:'not-found'});
 await assert.rejects(launchCampaignBattle(adapter(raw),{...args,expectedRevision:2},engine()),{code:'stale-revision'});
 const [a,b]=await Promise.all([launchCampaignBattle(adapter(raw),args,engine()),launchCampaignBattle(adapter(raw),{...args,actorId:'p2'},engine())]);
 assert.equal(a.gameId,b.gameId);assert.equal(Number(a.duplicate)+Number(b.duplicate),1);
 assert.equal(count('games'),1);assert.equal(count('memberships'),2);assert.equal(count('ships'),2);assert.equal(count('battle_states'),1);assert.equal(count('campaign_battle_links'),1);assert.equal(raw.prepare('SELECT revision FROM tactical_campaigns').get().revision,4);
 assert.equal((await campaignBattleStatus(adapter(raw),s.id,'p2',args.encounterId)).status,'active');
 await assert.rejects(readCampaignBattleHandoff(adapter(raw),s.id,'p1',args.encounterId),/not finished/);
 const game=raw.prepare('SELECT id,revision FROM games').get();
 assert.throws(()=>raw.prepare('DELETE FROM games WHERE id=?').run(game.id),/campaign linked battle cannot be deleted/);
 const row=raw.prepare('SELECT state_json FROM battle_states WHERE game_id=?').get(game.id),state=JSON.parse(row.state_json);state.status='finished';state.winner='p1';
 raw.prepare('UPDATE battle_states SET revision=2,state_json=? WHERE game_id=?').run(JSON.stringify(state),game.id);raw.prepare("UPDATE games SET status='finished',revision=2 WHERE id=?").run(game.id);
 assert.equal((await campaignBattleStatus(adapter(raw),s.id,'p1',args.encounterId)).awaitingAftermath,true);
 const handoff=await readCampaignBattleHandoff(adapter(raw),s.id,'p1',args.encounterId);assert.equal(handoff.winner,'p1');assert.equal(handoff.battleRevision,2);assert.equal(handoff.unitMap.length,2);
 }finally{raw.close();}
});
test('migration revision guard prevents stale encounter link and preserves ordinary battles',()=>{
 const raw=new DatabaseSync(':memory:');try{
 raw.exec('PRAGMA foreign_keys=ON;'+schema+sql1+sql2);
 const s=fixture();raw.prepare('INSERT INTO tactical_campaigns(id,revision,state_json) VALUES(?,?,?)').run(s.id,s.revision,encodedState(s));raw.exec("INSERT INTO games(id) VALUES('ordinary')");
 assert.throws(()=>raw.prepare('INSERT INTO campaign_battle_links VALUES(?,?,?,?)').run(s.id,'encounter-1-0','ordinary',2),/revision conflict/);
 assert.throws(()=>raw.prepare('INSERT INTO campaign_battle_links VALUES(?,?,?,?)').run(s.id,'missing','ordinary',3),/revision conflict/);
 assert.equal(raw.prepare("DELETE FROM games WHERE id='ordinary'").run().changes,1);
 }finally{raw.close();}
});
