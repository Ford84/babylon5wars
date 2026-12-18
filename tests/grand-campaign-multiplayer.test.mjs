import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {grandCampaignRoute} from '../worker/grand-campaign-routes.mjs';

// Each connection has its own SQLite handle, as separate Worker requests would.
function connect(file){
 const sql=new DatabaseSync(file);
 sql.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000');
 function prepare(query){
  function bind(values=[]){return {bind:(...v)=>bind(v),first:async()=>sql.prepare(query).get(...values)??null,
   all:async()=>({results:sql.prepare(query).all(...values)}),
   run:async()=>({meta:{changes:Number(sql.prepare(query).run(...values).changes)}})};}
  return bind();
 }
 return {sql,prepare,batch:async statements=>{
  sql.exec('BEGIN IMMEDIATE');
  try{const results=[];for(const s of statements)results.push(await s.run());sql.exec('COMMIT');return results;}
  catch(e){sql.exec('ROLLBACK');throw e;}
 },close:()=>sql.close()};
}
async function call(db,user,path,body,enabled=true){
 const req=new Request('https://test.invalid/api/grand-campaigns'+path,{
  method:body?'POST':'GET',...(body?{headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})
 });
 const response=await grandCampaignRoute({req,env:{GRAND_CAMPAIGN_ENABLED:enabled},db,
  path:new URL(req.url).pathname,user:user?{id:user}:null});
 return {status:response.status,data:await response.json()};
}
test('13L independent connections preserve private state and reject conflicting writes after reopening',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'grand-multiplayer-')),file=join(dir,'state.sqlite');
 let a=connect(file),b;
 try{
  a.sql.exec("CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('owner'),('player'),('outsider');");
  a.sql.exec(readFileSync(new URL('../migrations/20261218_grand_campaigns.sql',import.meta.url),'utf8'));
  b=connect(file);
  const create={commandId:'create-once',playerId:'player'};
  const created=await call(a,'owner','',create);assert.equal(created.status,201);
  const again=await call(b,'owner','',create);assert.equal(again.data.id,created.data.id);
  const path='/'+created.data.id;
  assert.equal((await call(b,'player',path)).data.invitation,true);
  assert.equal((await call(b,'outsider',path)).status,404);
  assert.equal((await call(a,null,path)).status,401);
  assert.equal((await call(a,'owner',path,undefined,false)).status,404);
  const accepted=await call(b,'player',path+'/accept',{expectedRevision:0});assert.equal(accepted.status,200);
  const rev=accepted.data.revision,turn=accepted.data.turnBoard.turn;
  const writes=await Promise.all([
   call(a,'owner',path+'/turn',{expectedRevision:rev,command:{id:'owner-ready',type:'ready',turn}}),
   call(b,'player',path+'/turn',{expectedRevision:rev,command:{id:'player-ready',type:'ready',turn}})
  ]);
  assert.deepEqual(writes.map(x=>x.status).sort(),[200,409]);
  const winner=writes[0].status===200?'owner':'player';
  const id=winner+'-ready';
  const replay=await call(b,winner,path+'/turn',{expectedRevision:rev,command:{id,type:'ready',turn}});
  assert.equal(replay.status,200);assert.equal(replay.data.revision,rev+1);
  const purchase=await call(a,'owner',path+'/research',{expectedRevision:rev+1,command:{id:'research-one',type:'buy',points:1}});
  assert.equal(purchase.status,200);
  a.close();b.close();a=connect(file);b=connect(file);
  const owner=await call(a,'owner',path),player=await call(b,'player',path);
  assert.equal(owner.data.revision,rev+2);assert.equal(player.data.revision,rev+2);
  assert.equal(owner.data.research.profile.points,1);assert.equal(player.data.research.profile.points,0);
  assert.notEqual(owner.data.empireId,player.data.empireId);
  assert.deepEqual((await call(b,'outsider','')).data,[]);
  const invalid=await call(b,'player',path+'/turn',{expectedRevision:rev+2,command:{id,type:'reopen',turn}});
  assert.equal(invalid.status,409);
 }finally{try{a.close();}catch{}try{b?.close();}catch{}rmSync(dir,{recursive:true,force:true});}
});
