import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {grandCampaignRoute} from '../worker/grand-campaign-routes.mjs';
// Wrangler supplies Miniflare. Resolve through Wrangler when npm does not hoist it.
const require=createRequire(import.meta.url);
let miniflare;
try{miniflare=require('miniflare');}
catch{miniflare=createRequire(require.resolve('wrangler'))('miniflare');}
const {Miniflare,convertV4MiniflareOptions}=miniflare;
test('13L Cloudflare D1 preserves campaign state across runtime restarts',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'grand-d1-'));
 let mf,db;
 const start=async()=>{
  const options={modules:true,script:'export default { fetch() { return new Response("ok"); } }',
   d1Databases:{DB:'grand-campaign-test'},d1Persist:dir};
  mf=new Miniflare(convertV4MiniflareOptions?{...convertV4MiniflareOptions(options),resourcePersistencePath:dir}:options);
  db=await mf.getD1Database('DB');
 };
 async function call(user,path,body){
  const req=new Request('https://test.invalid/api/grand-campaigns'+path,{
   method:body?'POST':'GET',...(body?{headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})
  });
  const r=await grandCampaignRoute({req,env:{GRAND_CAMPAIGN_ENABLED:true},db,path:new URL(req.url).pathname,user:{id:user}});
  return {status:r.status,data:await r.json()};
 }
 try{
  await start();
  await db.prepare('CREATE TABLE users(id TEXT PRIMARY KEY)').run();
  await db.prepare("INSERT INTO users VALUES('owner'),('player'),('outsider')").run();
  const migration=readFileSync(new URL('../migrations/20261218_grand_campaigns.sql',import.meta.url),'utf8');
  await db.batch(migration.replace(/^--.*$/gm,'').split(';').map(s=>s.trim()).filter(Boolean).map(s=>db.prepare(s)));
  const created=await call('owner','',{commandId:'create',playerId:'player'});
  assert.equal(created.status,201);
  const path='/'+created.data.id;
  const accepted=await call('player',path+'/accept',{expectedRevision:0});
  assert.equal(accepted.status,200);
  const command={id:'private-research',type:'buy',points:1};
  const purchase=await call('owner',path+'/research',{expectedRevision:accepted.data.revision,command});
  assert.equal(purchase.status,200);
  await mf.dispose();mf=null;
  await start();
  const owner=await call('owner',path),player=await call('player',path);
  assert.equal(owner.data.research.profile.points,1);
  assert.equal(player.data.research.profile.points,0);
  assert.equal(owner.data.revision,purchase.data.revision);
  const replay=await call('owner',path+'/research',{expectedRevision:accepted.data.revision,command});
  assert.equal(replay.status,200);assert.equal(replay.data.revision,purchase.data.revision);
  assert.equal((await call('outsider',path)).status,404);
 }finally{if(mf)await mf.dispose();rmSync(dir,{recursive:true,force:true});}
});
