// Local SQLite only: measure real authenticated Worker routes, not production D1.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {cpus} from 'node:os';
import worker from '../worker/index.mjs';
import {MAX_BATTLE_SHIPS} from '../shared/fleet-setup.mjs';
import {requiredActors,battleView} from '../shared/automated-battle.mjs';
import {runPassiveActions} from '../shared/battle-passive.mjs';
import {activeShuttles,activeFighterFlights,shuttleCombatUnit} from '../shared/vorchan-operations.mjs';
const dir='browser-screens/stage3-worker';
await mkdir(dir,{recursive:true});
const reports=[];
const unitList=s=>[...s.ships,...activeShuttles(s).map(shuttleCombatUnit),...activeFighterFlights(s)].map(u=>({...u,sameHexPrevious:s.approaches?.[u.id]??{}}));
function defaultPower(s,actor){
 let command;const view=battleView(s,actor);
 runPassiveActions({...s,passivePlayerId:actor},undefined,{
  requiredActors:x=>command?[]:requiredActors(x),attackShips:unitList,
  ccewEligible:x=>x.ships.filter(ship=>view.closeCombatOptions.some(o=>o.shipId===ship.id)),
  executeCommand:(x,who,action)=>{command=action;return {...x,journal:[]};}
 });
 assert.equal(command?.type,'power');return command;
}
for(const size of [8,24,MAX_BATTLE_SHIPS]){
 const sqlite=new DatabaseSync(':memory:');
 try{
  for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
  let counter;
  const adapt=sql=>{
   counter.prepared++;const query=sqlite.prepare(sql);let args=[];
   const run=()=>{counter.executed++;const r=query.run(...args);counter.changedRows+=Number(r.changes);return {meta:{changes:Number(r.changes)}};};
   return {bind(...values){args=values;return this;},async first(){counter.executed++;const row=query.get(...args)||null;counter.returnedRows+=row?1:0;return row;},async all(){counter.executed++;const results=query.all(...args);counter.returnedRows+=results.length;return {results};},async run(){return run();},runSync:run};
  };
  const env={DB:{prepare:adapt,async batch(statements){counter.batches++;sqlite.exec('BEGIN');try{const result=statements.map(s=>s.runSync());sqlite.exec('COMMIT');return result;}catch(e){sqlite.exec('ROLLBACK');throw e;}}},ASSETS:{fetch:()=>new Response('assets')}};
  for(const id of ['p1','p2']){
   sqlite.prepare('INSERT INTO users(id,display_name,password_hash) VALUES(?,?,?)').run(id,id,'fixture');
   const hash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id))).toString('hex');
   sqlite.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+1 day'))").run(hash,id);
  }
  const rows=[];
  async function call(label,path,who='p1',method='GET',body,status=200){
   counter={prepared:0,executed:0,batches:0,returnedRows:0,changedRows:0};
   const payload=body?JSON.stringify(body):undefined;
   const req=new Request('https://battle.test/api'+path,{method,headers:{authorization:'Bearer '+who,'content-type':'application/json'},...(payload?{body:payload}:{})});
   const start=performance.now();const response=await worker.fetch(req,env);const bytes=await response.text();const elapsedMs=performance.now()-start;
   assert.equal(response.status,status,label+' '+bytes.slice(0,1000));
   rows.push({label,elapsedMs,requestBodyBytes:Buffer.byteLength(payload??''),responseBodyBytes:Buffer.byteLength(bytes),...counter});
   return JSON.parse(bytes);
  }
  const {id}=await call('create','/games','p1','POST',{title:'Fleet benchmark',mapPreset:'standard',mode:'multiplayer'},201);
  const path='/games/'+id;
  const invitation=await call('invite',path+'/invite','p1','POST',{});
  await call('join','/invitations/redeem','p2','POST',{token:invitation.token});
  let detail=await call('setup-snapshot',path);
  const entries=Array.from({length:size},(_,i)=>({ownerId:i<size/2?'p1':'p2',catalogId:'centauri-vorchan-v3-2e-sf',q:2+i%17,r:i<size/2?8:23,facing:i<size/2?0:3,speed:0,fighterFlights:{}}));
  await call('fleet-save',path+'/fleet-setup','p1','POST',{expectedRevision:detail.game.revision,deploymentMode:'free',entries},201);
  detail=await call('setup-snapshot',path);
  await call('start',path+'/start','p1','POST',{expectedRevision:detail.game.revision});
  detail=await call('active-snapshot',path);assert.equal(detail.ships.length,size);
  for(let i=0;i<5;i++){
   const other=await call('active-snapshot',path,i%2?'p1':'p2');assert.equal(other.ships.length,size);
   const poll=await call('unchanged-poll',path+'?knownRevision='+detail.game.revision,i%2?'p1':'p2');assert.equal(poll.unchanged,true);
  }
  let steps=0;
  while(true){
   const stored=sqlite.prepare('SELECT state_json FROM battle_states WHERE game_id=?').get(id);
   const state=JSON.parse(stored.state_json);if(state.phase!=='power')break;
   assert.ok(steps++<size+5,'Power phase stalled');
   const actor=requiredActors(state)[0];assert.ok(actor);
   detail=await call('active-snapshot',path,actor);
   await call('power-command',path+'/battle-command',actor,'POST',{expectedRevision:detail.game.revision,command:defaultPower(state,actor)});
  }
  assert.ok(steps>0);
  const labels=[...new Set(rows.map(x=>x.label))];
  const summary=Object.fromEntries(labels.map(label=>{
   const subset=rows.filter(x=>x.label===label),times=subset.map(x=>x.elapsedMs).sort((a,b)=>a-b);
   return [label,{count:subset.length,medianMs:times[Math.ceil(times.length*.5)-1],p95Ms:times[Math.ceil(times.length*.95)-1],meanResponseBytes:subset.reduce((n,x)=>n+x.responseBodyBytes,0)/subset.length,meanExecutedStatements:subset.reduce((n,x)=>n+x.executed,0)/subset.length,totalBatches:subset.reduce((n,x)=>n+x.batches,0)}];
  }));
  const report={ships:size,powerCommands:steps,summary,requests:rows};reports.push(report);
  console.log(JSON.stringify({ships:size,powerCommands:steps,summary}));
  await writeFile(dir+'/worker-baseline.json',JSON.stringify({commit:process.env.GITHUB_SHA??null,node:process.version,cpu:cpus()[0]?.model,database:'local in-memory SQLite adapter',reports},null,2));
 }finally{sqlite.close();}
}
