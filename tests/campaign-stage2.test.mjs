import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {testCampaignDefinition,validateDefinition} from '../shared/campaign-setup.mjs';
import {campaignRoute} from '../worker/campaign-routes.mjs';
import {currentUser,sha} from '../worker/auth.mjs';
import {originOk,fail} from '../worker/http.mjs';
const migration=readFileSync(new URL('../migrations/20261214_tactical_campaigns.sql',import.meta.url),'utf8');
function adapter(db){return {prepare(sql){return {bind(...args){const stmt=db.prepare(sql);return {async first(){return stmt.get(...args)??null},async all(){return {results:stmt.all(...args)}},async run(){return {meta:{changes:Number(stmt.run(...args).changes)}}}}}}}}}
// Deliberate catalogue port double: actual shared fleet implementation is tested
// separately on a complete checkout (campaign-stage2-catalogue.test.mjs).
const hulls={a:{selectable:true,automaticCombatReady:true,faction:'A',dataRevision:1,start:2250,points:500},b:{selectable:true,automaticCombatReady:true,faction:'B',dataRevision:2,start:2250,points:700},future:{selectable:true,automaticCombatReady:true,faction:'A',start:2260,points:500},disabled:{selectable:false,automaticCombatReady:false,faction:'A',start:2250,points:500}};
const rules={detectionRank:()=>1,lookup:id=>hulls[id],points:p=>hulls[p.catalogId].points,validate(purchases,s){for(const p of purchases){const h=hulls[p.catalogId];if(!h?.selectable||!h.automaticCombatReady||s.definition.year<h.start)throw new RangeError('Hull unavailable');}return purchases},validateCombined(){}};
test('scenario: generated maps, routes, deployment, capacities and limits',()=>{
 const d=testCampaignDefinition();const v=validateDefinition(d);assert.equal(v.systems.flatMap(s=>s.hexes).length,50);assert.equal(v.routes[0].pulses,3);
 for(const change of [x=>x.routes=[],x=>x.routes[0].pulses=0,x=>x.sides[1].deployment=x.sides[0].deployment,x=>x.facilities[0].hexId='h-99-9',x=>x.sides[0].budget=-1,x=>x.year=10000,x=>x.objectives[0].systemId='missing',x=>x.systems[0].width=21,x=>x.seed=1]){const bad=structuredClone(d);change(bad);assert.throws(()=>validateDefinition(bad),RangeError)}
});
test('authenticated setup route: consent, own fleet, points, replay, persistence and start',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'campaign-setup-'));const path=join(dir,'test.sqlite');let raw=new DatabaseSync(path);try{
 raw.exec("CREATE TABLE users(id TEXT PRIMARY KEY,display_name TEXT);CREATE TABLE sessions(token_hash TEXT,user_id TEXT,expires_at TEXT);CREATE TABLE games(id TEXT PRIMARY KEY);INSERT INTO games VALUES('existing');INSERT INTO users VALUES('p1','One'),('p2','Two'),('p3','Three');"+migration);
 for(const p of ['p1','p2','p3'])raw.prepare("INSERT INTO sessions VALUES(?,?,datetime('now','+1 day'))").run(await sha(p),p);
 async function call(p,route,method='GET',body,enabled=true,origin){const req=new Request('https://local.test'+route,{method,headers:{...(p?{authorization:'Bearer '+p}:{}),...(origin?{origin}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});const db=adapter(raw);if(method!=='GET'&&!originOk(req))return {status:403};const user=await currentUser(req,db);const res=await campaignRoute({req,db,user,path:route,env:{TACTICAL_CAMPAIGN_ENABLED:enabled}},rules);return {status:res.status,data:await res.json()};}
 assert.equal((await call('p1','/api/campaigns','GET',undefined,false)).status,404);assert.equal((await call(null,'/api/campaigns')).status,401);
 const scenario=testCampaignDefinition();scenario.sides[0].faction='A';scenario.sides[1].faction='B';const body={commandId:'create1',opponentId:'p2',scenario};
 assert.equal((await call('p1','/api/campaigns','POST',body,true,'https://other.test')).status,403);
 const created=await call('p1','/api/campaigns','POST',body);assert.equal(created.status,201);const id=created.data.id;const root='/api/campaigns/'+id;const cmd=(p,expectedRevision,commandId,command)=>call(p,root+'/setup','POST',{expectedRevision,commandId,command});
 assert.equal((await call('p1','/api/campaigns','POST',body)).data.id,id);assert.equal((await call('p1','/api/campaigns','POST',{...body,opponentId:'p3'})).status,409);
 const invited=await call('p2',root);assert.equal(invited.data.invitation.accepted,false);assert.equal(invited.data.systems,undefined);assert.equal((await call('p3',root)).status,404);assert.equal((await call('p3','/api/campaigns')).data.length,0);assert.equal((await call('p2','/api/campaigns')).data.length,1);
 const west={catalogId:'a',systemId:'west',hexId:'h-0-2'},east={catalogId:'b',systemId:'east',hexId:'h-4-2'};
 assert.equal((await cmd('p2',0,'before',{type:'deploy',ships:[east]})).status,400);assert.equal((await cmd('p1',0,'early',{type:'start'})).status,400);
 assert.equal((await cmd('p1',0,'wrong',{type:'deploy',ships:[{...west,systemId:'east'}]})).status,400);assert.equal((await cmd('p1',0,'wrongfaction',{type:'deploy',ships:[{...west,catalogId:'b'}]})).status,400);assert.equal((await cmd('p1',0,'future',{type:'deploy',ships:[{...west,catalogId:'future'}]})).status,400);assert.equal((await cmd('p1',0,'disabled',{type:'deploy',ships:[{...west,catalogId:'disabled'}]})).status,400);assert.equal((await cmd('p1',0,'cost',{type:'deploy',ships:[west,west,west,west]})).status,400);assert.equal((await cmd('p1',0,'spoof',{type:'deploy',ships:[{...west,ownerId:'p2'}]})).status,400);
 const a=await cmd('p1',0,'deploy1',{type:'deploy',ships:[west]});assert.equal(a.status,200);assert.equal(a.data.view.units.length,1);assert.equal(a.data.view.units[0].combatPoints,500);assert.equal((await cmd('p1',0,'deploy1',{type:'deploy',ships:[west]})).data.duplicate,true);
 assert.equal((await cmd('p2',0,'stale',{type:'accept'})).status,409);assert.equal((await cmd('p2',1,'accept',{type:'accept'})).status,200);assert.equal((await call('p2',root)).data.units.length,0);
 const b=await cmd('p2',2,'deploy2',{type:'deploy',ships:[east]});assert.equal(b.status,200);assert.equal(b.data.view.units[0].ownerId,'p2');assert.equal(b.data.view.resources[0].ep,1000);assert.equal((await cmd('p2',3,'notowner',{type:'start'})).status,400);
 assert.equal((await cmd('p1',3,'start',{type:'start'})).data.view.status,'active');assert.equal((await cmd('p1',4,'locked',{type:'deploy',ships:[west]})).status,400);
 raw.close();raw=new DatabaseSync(path);const saved=await call('p1',root);assert.equal(saved.data.status,'active');assert.equal(saved.data.systems.length,2);assert.equal(saved.data.units.length,1);assert.equal(saved.data.units[0].ownerId,'p1');assert.equal(saved.data.definition.facilities.length,2);assert.equal(saved.data.setup.creationFingerprint,undefined);assert.equal(saved.data.seed,undefined);assert.equal(raw.prepare('SELECT id FROM games').get().id,'existing');
 const decline=await call('p1','/api/campaigns','POST',{commandId:'decline-case',opponentId:'p2'});assert.equal(decline.status,201);const declined=await call('p2','/api/campaigns/'+decline.data.id+'/setup','POST',{commandId:'decline',expectedRevision:0,command:{type:'decline'}});assert.equal(declined.data.view.status,'completed');
 }finally{raw?.close();rmSync(dir,{recursive:true,force:true})}
});
