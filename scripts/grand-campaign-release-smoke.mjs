// Real application and account routes, using an isolated local Worker database.
// Build the frontend first. No Cloudflare credentials or remote databases are used.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {mkdtempSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
assert.ok(existsSync('dist/index.html'),'Run npm run build before the release smoke test');
const dir=mkdtempSync(join(tmpdir(),'grand-release-'));
const probe=createServer();
await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(0,'127.0.0.1',resolve);});
const port=probe.address().port;
await new Promise(resolve=>probe.close(resolve));
const url='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['scripts/dev.mjs'],{env:{...process.env,PORT:String(port),
 GRAND_CAMPAIGN_ENABLED:'1',B5W_LOCAL_DB_PATH:join(dir,'state.sqlite')},stdio:['ignore','pipe','pipe']});
let logs='';server.stdout.on('data',b=>logs+=b);server.stderr.on('data',b=>logs+=b);
const stopped=once(server,'close');
let browser;
try{
 let ready=false;
 for(let i=0;i<60;i++){
  if(server.exitCode!==null)throw Error('Local Worker exited: '+logs);
  try{if((await fetch(url+'/api/health')).ok){ready=true;break;}}catch{}
  await sleep(500);
 }
 assert.ok(ready,'Local Worker did not start: '+logs);
 browser=await chromium.launch({headless:true,...(process.env.GRAND_BROWSER_EXECUTABLE?
  {executablePath:process.env.GRAND_BROWSER_EXECUTABLE,args:['--no-sandbox','--disable-gpu']}:{})});
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 const pages=await Promise.all(contexts.map(c=>c.newPage()));
 const names=['Release Owner','Release Player'],password='local-release-smoke-2026!',ids=[];
 for(let i=0;i<pages.length;i++){
  const p=pages[i];p.setDefaultTimeout(45000);await p.goto(url);
  await p.getByLabel('Player Name').fill(names[i]);await p.getByLabel('Password').fill(password);
  await p.getByRole('button',{name:'Create Account'}).click();
  await p.getByRole('button',{name:'Grand Campaign',exact:true}).waitFor();
  ids.push(await p.evaluate(async()=>{const r=await fetch('/api/me',{headers:{authorization:'Bearer '+sessionStorage.getItem('b5w_token')}});return (await r.json()).id;}));
  await p.getByRole('button',{name:'Grand Campaign',exact:true}).click();
 }
 const [a,b]=pages;
 await a.getByLabel('Opponent Account ID').fill(ids[1]);
 await a.getByRole('heading',{name:'Create Campaign'}).locator('..').getByRole('button',{name:'Submit'}).click();
 await a.getByRole('heading',{name:'Turn Management'}).waitFor();
 await b.getByRole('button',{name:'Campaign List'}).click();
 await b.getByRole('button',{name:/Invitation/}).click();
 await b.getByRole('button',{name:'Accept Invitation'}).click();
 await b.getByRole('heading',{name:'Turn Management'}).waitFor();
 await a.getByRole('button',{name:'Refresh'}).click();
 await a.getByRole('button',{name:'Mark Ready'}).click();
 await a.getByRole('status').filter({hasText:'Saved.'}).waitFor();
 await b.getByRole('button',{name:'Sign Out'}).click();
 await b.getByRole('heading',{name:'Player Access'}).waitFor();
 await b.getByLabel('Player Name').fill(names[1]);await b.getByLabel('Password').fill(password);
 await b.getByRole('button',{name:'Sign In'}).click();
 await b.getByRole('button',{name:'Grand Campaign',exact:true}).click();
 await b.getByRole('button',{name:/Border systems/}).click();
 await b.getByRole('heading',{name:'Turn Management'}).waitFor();
 console.log('PASS built application, real login, invitation, readiness and sign-in resume');
}finally{
 if(browser)await browser.close();
 server.kill();await stopped;
 rmSync(dir,{recursive:true,force:true});
}
