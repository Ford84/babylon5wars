import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
const contexts=await Promise.all([browser.newContext({viewport:{width:1280,height:900}}),browser.newContext({viewport:{width:430,height:780}})]);
const pages=await Promise.all(contexts.map(c=>c.newPage())),[a,b]=pages,errors=[];
const names=['CampaignAlpha'+Date.now(),'CampaignBeta'+Date.now()];
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const heading=(p,name)=>p.getByRole('heading',{name,exact:true});
for(const p of pages){p.setDefaultTimeout(45000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());}
async function register(p,name){
 await p.goto('http://localhost:5173/');
 await p.getByLabel('Player Name').fill(name);await p.getByLabel('Password').fill('Local-campaign-smoke-only-2026!');
 await button(p,'Create Account').click();await heading(p,'Battle Lobby').waitFor();
 await button(p,'Tactical Campaign').click();await heading(p,'Saved Campaigns And Invitations').waitFor();
}
async function sync(p,id){const revision=await p.evaluate(async id=>{const r=await fetch('/api/campaigns/'+id,{headers:{authorization:'Bearer '+sessionStorage.getItem('b5w_token')}});return (await r.json()).revision;},id);await p.getByText(new RegExp('Revision '+revision+'(?:\\D|$)')).waitFor();}
async function saveFleet(p){
 await heading(p,'Campaign Fleet Preparation').waitFor();
 const section=p.locator('section.panel').filter({has:heading(p,'Campaign Fleet Preparation')});
 await section.getByLabel('Faction',{exact:true}).selectOption('Centauri Republic');
 await section.getByLabel('Ship',{exact:true}).selectOption('centauri-vorchan-v3-2e-sf');
 await button(p,'Add Ship To Fleet').click();
 const response=p.waitForResponse(r=>r.url().endsWith('/setup')&&r.request().method()==='POST');
 await button(p,'Save Private Fleet').click();assert.equal((await response).status(),200);
 await p.getByText('Command Saved.',{exact:true}).waitFor();
}
async function saveOrders(p){
 const response=p.waitForResponse(r=>r.url().endsWith('/movement')&&r.request().method()==='POST');
 await button(p,'Save Fleet Orders').click();assert.equal((await response).status(),200);
 await p.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>b.textContent==='Lock Orders'&&!b.disabled));
}
try{
 await Promise.all(pages.map((p,i)=>register(p,names[i])));
 await a.getByLabel("Opponent's Exact Player Name").fill(names[1]);
 await a.getByLabel('Campaign Name',{exact:true}).fill('Campaign UI Smoke');
 await a.getByLabel('Maximum Pulses',{exact:true}).fill('1');
 await button(a,'Create Campaign And Invite Player').click();await heading(a,'Campaign Fleet Preparation').waitFor();
 await b.getByText('Campaign UI Smoke',{exact:true}).waitFor();
 await b.locator('.campaign-order').filter({hasText:'Campaign UI Smoke'}).getByRole('button',{name:'Open Campaign'}).click();
 await button(b,'Accept Invitation').click();await heading(b,'Campaign Fleet Preparation').waitFor();
 const campaignId=await a.evaluate(async()=>{const r=await fetch('/api/campaigns',{headers:{authorization:'Bearer '+sessionStorage.getItem('b5w_token')}});return (await r.json()).find(c=>c.name==='Campaign UI Smoke').id;});
 await sync(a,campaignId);await saveFleet(a);await sync(b,campaignId);await saveFleet(b);await sync(a,campaignId);
 await a.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>b.textContent==='Start Campaign'&&!b.disabled));
 await button(a,'Start Campaign').click();await heading(a,'Fleet Orders · Pulse 1').waitFor();await heading(b,'Fleet Orders · Pulse 1').waitFor();
 // Secret campaign view must not expose opposing hull IDs or orders.
 for(const p of pages){
  const view=await p.evaluate(async()=>{const token=sessionStorage.getItem('b5w_token'),headers={authorization:'Bearer '+token};const list=await fetch('/api/campaigns',{headers}).then(r=>r.json());const c=list.find(c=>c.name==='Campaign UI Smoke');return fetch('/api/campaigns/'+c.id,{headers}).then(r=>r.json());});
  assert.equal(view.units.length,1);assert.equal(view.taskForces.length,1);assert.equal(view.visibleFleets,undefined);assert.equal(view.orders.length,0);
 }
 await button(a,'View Ship Control Sheet').click();await a.getByRole('dialog',{name:/Ship Systems/}).waitFor();await a.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();
 await saveOrders(a);await button(a,'Lock Orders').click();await a.getByText(/Your Orders Are Locked/).waitFor();
 await sync(b,campaignId);await saveOrders(b);await button(b,'Lock Orders').click();
 await heading(a,'Campaign Draw').waitFor();await heading(b,'Campaign Draw').waitFor();
 assert.equal(await button(a,'Save Fleet Orders').count(),0);assert.equal(await button(b,'Lock Orders').count(),0);
 await a.getByRole('button',{name:'Campaign List',exact:true}).click();await a.locator('.campaign-order').filter({hasText:'Campaign UI Smoke'}).getByRole('button',{name:'Open Campaign'}).click();await heading(a,'Campaign Draw').waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS two signed-in players, exact-name invitation, private fleets, strategic maps/SCS, simultaneous orders, draw and reopen');
}finally{await browser.close();}
