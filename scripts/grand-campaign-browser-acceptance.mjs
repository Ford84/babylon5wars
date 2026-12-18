// Isolated two-player acceptance. The browser fixture uses the production screen
// and Worker route, with independent test identities and a file-backed SQL adapter.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {grandCampaignRoute} from '../worker/grand-campaign-routes.mjs';
const dir=mkdtempSync(join(tmpdir(),'grand-browser-')),file=join(dir,'campaign.sqlite');
let sql,server,browser;
function open(){
 sql=new DatabaseSync(file);
 sql.exec('PRAGMA foreign_keys=ON');
}
function initialise(){
 open();
 sql.exec("CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('owner'),('player'),('outsider');");
 sql.exec(readFileSync(new URL('../migrations/20261218_grand_campaigns.sql',import.meta.url),'utf8'));
}
function prepare(q){
 function bind(a=[]){return {bind:(...x)=>bind(x),first:async()=>sql.prepare(q).get(...a)??null,
  all:async()=>({results:sql.prepare(q).all(...a)}),run:async()=>({meta:{changes:Number(sql.prepare(q).run(...a).changes)}})};}
 return bind();
}
const db={prepare,batch:async ss=>{sql.exec('BEGIN');try{const r=[];for(const s of ss)r.push(await s.run());sql.exec('COMMIT');return r;}catch(e){sql.exec('ROLLBACK');throw e;}}};
const errors=[];
async function context(identity,viewport){
 const ctx=await browser.newContext({viewport});
 await ctx.route('**/api/**',async route=>{
  try{
   const req=route.request(),url=new URL(req.url()),body=req.postData();
   const request=new Request(url,{method:req.method(),headers:{'content-type':'application/json'},...(body?{body}:{})});
   const response=await grandCampaignRoute({req:request,env:{GRAND_CAMPAIGN_ENABLED:true},db,path:url.pathname,user:{id:identity}});
   if(!response)throw Error('Unexpected route '+url.pathname);
   await route.fulfill({status:response.status,contentType:'application/json',body:await response.text()});
  }catch(e){errors.push(String(e));await route.abort();}
 });
 return ctx;
}
const btn=(p,name)=>p.getByRole('button',{name,exact:true});
async function request(p,path,body){
 return p.evaluate(async({path,body})=>{
  const r=await fetch('/api'+path,{method:body?'POST':'GET',headers:{'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  return {status:r.status,data:await r.json()};
 },{path,body});
}
try{
 initialise();
 if(!process.env.GRAND_BROWSER_BASE_URL){
  server=await (await import('vite')).createServer({server:{host:'127.0.0.1',port:5173,strictPort:true},logLevel:'error'});
  await server.listen();
 }
 browser=await chromium.launch({headless:true,...(process.env.GRAND_BROWSER_EXECUTABLE?{executablePath:process.env.GRAND_BROWSER_EXECUTABLE}:{})});
 const a=await context('owner',{width:1280,height:900}),b=await context('player',{width:430,height:780});
 const pa=await a.newPage(),pb=await b.newPage();
 for(const p of [pa,pb]){p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));}
 const url=(process.env.GRAND_BROWSER_BASE_URL??'http://127.0.0.1:5173')+'/tests/fixtures/grand-campaign.html';
 await Promise.all([pa.goto(url),pb.goto(url)]);
 await pa.getByLabel('Opponent Account ID').fill('player');
 await pa.getByRole('heading',{name:'Create Campaign'}).locator('..').getByRole('button',{name:'Submit'}).click();
 await pa.getByRole('heading',{name:'Turn Management'}).waitFor();
 const list=await request(pa,'/grand-campaigns');
 assert.equal(list.status,200);const id=list.data[0].id,path='/grand-campaigns/'+id;
 await btn(pb,'Campaign List').click();
 await pb.getByRole('button',{name:/Invitation/}).click();
 await btn(pb,'Accept Invitation').click();
 await pb.getByRole('heading',{name:'Turn Management'}).waitFor();
 const current=await request(pa,path);
 await btn(pa,'Refresh').click();
 await pa.getByText(new RegExp('Revision '+current.data.revision+'(?:\\D|$)')).waitFor();
 const rr=pa.waitForResponse(r=>r.url().endsWith('/turn'));
 await btn(pa,'Mark Ready').click();
 const response=await rr;assert.equal(response.status(),200,await response.text());
 await pa.getByRole('status').filter({hasText:'Saved.'}).waitFor();
 const ready=await request(pa,path);
 const revision=ready.data.revision,turn=ready.data.turnBoard.turn;
 const command={id:'player-ready',type:'ready',turn};
 const first=await request(pb,path+'/turn',{expectedRevision:revision,command});
 assert.equal(first.status,200);
 const replay=await request(pb,path+'/turn',{expectedRevision:revision,command});
 assert.equal(replay.status,200);assert.equal(replay.data.revision,first.data.revision);
 const stale=await request(pa,path+'/turn',{expectedRevision:revision,command:{id:'stale-owner',type:'reopen',turn}});
 assert.equal(stale.status,409);
 await btn(pa,'Refresh').click();
 await pa.getByText(new RegExp('Revision '+first.data.revision+'(?:\\D|$)')).waitFor();
 await btn(pa,'Research').click();
 await pa.getByLabel('Points',{exact:true}).fill('1');
 await pa.getByRole('heading',{name:'Purchase Research'}).locator('..').getByRole('button',{name:'Submit'}).click();
 await pa.getByText('Technology Year 2200 · Points 1').waitFor();
 const owner=await request(pa,path),player=await request(pb,path);
 assert.equal(owner.data.research.profile.points,1);
 assert.equal(player.data.research.profile.points,0);
 assert.notDeepEqual(owner.data.economy.account,undefined);
 const outsider=await context('outsider',{width:800,height:600}),pc=await outsider.newPage();
 await pc.goto(url);assert.equal((await request(pc,path)).status,404);
 assert.deepEqual((await request(pc,'/grand-campaigns')).data,[]);
 // Reopen the actual file while both independent browser sessions remain open.
 sql.close();open();
 await Promise.all([pa.reload(),pb.reload()]);
 await pa.getByRole('button',{name:owner.data.name,exact:true}).click();
 await pb.getByRole('button',{name:player.data.name,exact:true}).click();
 await pa.getByRole('heading',{name:'Turn Management'}).waitFor();
 await pb.getByRole('heading',{name:'Turn Management'}).waitFor();
 const restored=await request(pb,path);
 assert.equal(restored.data.revision,owner.data.revision);
 assert.ok(restored.data.turnBoard.signals.every(s=>s.ready));
 assert.equal((await request(pa,path)).data.research.profile.points,1);
 assert.equal(restored.data.research.profile.points,0);
 assert.deepEqual(errors,[]);
 console.log('PASS two-player campaign: invitation, readiness, replay, stale writes, privacy and database reopen');
}finally{
 if(browser)await browser.close();
 if(server)await server.close();
 if(sql)try{sql.close();}catch{}
 rmSync(dir,{recursive:true,force:true});
}
