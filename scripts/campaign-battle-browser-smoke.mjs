import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {executeResearchStep,requiredActors} from '../shared/automated-battle.mjs';
import {movementOptions} from '../shared/movement-options.mjs';
import {mkdir} from 'node:fs/promises';
await mkdir('browser-screens',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const contexts=await Promise.all([browser.newContext({viewport:{width:1280,height:900}}),browser.newContext({viewport:{width:430,height:780}})]);
const pages=await Promise.all(contexts.map(c=>c.newPage())),[a,b]=pages,errors=[];
const names=['CampaignBattleAlpha'+Date.now(),'CampaignBattleBeta'+Date.now()];
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const heading=(p,name)=>p.getByRole('heading',{name,exact:true});
for(const p of pages){p.setDefaultTimeout(45000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());}
async function register(p,name){
 await p.goto('http://localhost:5173/');
 await p.getByLabel('Player Name').fill(name);await p.getByLabel('Password').fill('Local-campaign-smoke-only-2026!');
 await button(p,'Create Account').click();await heading(p,'Battle Lobby').waitFor();
 await button(p,'Tactical Campaign').click();await heading(p,'Saved Campaigns And Invitations').waitFor();
}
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
// The suite's local preview owns this database. Read-only diagnostics
// choose routine tactical commands; all writes go through authenticated
// browser API requests. No mocked route or injected finish.
const db=new DatabaseSync('.local-dev/battle.sqlite',{readOnly:true});db.exec('PRAGMA busy_timeout=5000');
async function api(p,path,method='GET',body){
 const r=await p.evaluate(async({path,method,body})=>{const response=await fetch('/api'+path,{method,headers:{authorization:'Bearer '+sessionStorage.getItem('b5w_token'),'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});return {status:response.status,data:await response.json()};},{path,method,body});
 assert.equal(r.status,200,JSON.stringify({path,method,body,response:r.data}));return r.data;
}
const name='Campaign Linked Battle Smoke '+Date.now();
let campaignId,gameId;
const view=p=>api(p,'/campaigns/'+campaignId);
async function sync(p){const v=await view(p);await p.getByText(new RegExp('Revision '+v.revision+'
const snapshot=()=>{const r=db.prepare('SELECT revision,state_json FROM battle_states WHERE game_id=?').get(gameId);return {revision:r.revision,state:JSON.parse(r.state_json)};};
function routine(s,actor,betaId){
 if(s.diceRequest)return {type:s.diceRequest.values?'dice-ok':'dice-roll',requestId:s.diceRequest.id};
 let selected;const stop={};
 try{executeResearchStep({...structuredClone(s),interactiveDice:false},actor,({state,ship,command})=>{
  selected=command;
  // Reverse from the deployment edge using the same legal manoeuvre
  // preview as a human player; let the normal engine resolve withdrawal.
  if(actor===betaId&&state.phase==='movement'&&ship?.owner_id===actor&&!ship.private_state.trial.movement.state.started&&ship.speed===0){
   const choice=movementOptions(ship,state.turn,state.mapPreset,null,{navigationOnly:true,allocationLimit:40,speedChangeLimit:1}).flatMap(x=>x.choices).find(c=>c.action.type==='speed'&&c.position.speed===-1&&!c.overthrust.length);
   assert.ok(choice,'No legal reverse manoeuvre');selected={type:'move',action:choice.action};
  }
  throw stop;
 },()=>{throw Error('Preview must not roll dice');});}catch(e){if(e!==stop)throw e;}
 assert.ok(selected);return selected;
}
async function lock(p){await sync(p);await saveOrders(p);const posted=p.waitForResponse(r=>r.url().endsWith('/movement')&&r.request().method()==='POST'&&r.request().postDataJSON()?.command?.type==='lock-orders');await button(p,'Lock Orders').click();assert.equal((await posted).status(),200);}
try{
 await Promise.all(pages.map((p,i)=>register(p,names[i])));
 await a.getByLabel("Opponent's Exact Player Name").fill(names[1]);
 await a.getByLabel('Campaign Name',{exact:true}).fill(name);
 await a.getByLabel('Maximum Pulses',{exact:true}).fill('4');
 await a.getByLabel('Consecutive Objective Hold Pulses',{exact:true}).fill('2');
 await a.getByLabel('Advanced Scenario JSON Editor').check();
 const editor=a.getByLabel('Scenario Definition'),scenario=JSON.parse(await editor.inputValue());
 scenario.routes[0].pulses=1;scenario.objectives[0]={slot:'alpha',kind:'hold-hex',systemId:'east',hexId:'h-3-2'};scenario.objectives[1]={slot:'beta',kind:'hold-hex',systemId:'west',hexId:'h-4-4'};
 await editor.fill(JSON.stringify(scenario));
 const created=a.waitForResponse(r=>r.url().endsWith('/api/campaigns')&&r.request().method()==='POST');
 await button(a,'Create Campaign And Invite Player').click();
 campaignId=(await (await created).json()).id;assert.ok(campaignId);
 await heading(a,'Campaign Fleet Preparation').waitFor();
 await b.getByText(name,{exact:true}).waitFor();
 await b.locator('.campaign-order').filter({hasText:name}).getByRole('button',{name:'Open Campaign'}).click();
 await button(b,'Accept Invitation').click();
 await sync(a);await saveFleet(a);await sync(b);await saveFleet(b);await sync(a);
 await button(a,'Start Campaign').click();await heading(a,'Fleet Orders · Pulse 1').waitFor();await heading(b,'Fleet Orders · Pulse 1').waitFor();
 const va=await view(a),vb=await view(b),alphaId=va.units[0].ownerId,betaId=vb.units[0].ownerId;
 await a.getByLabel('Jump Route',{exact:true}).selectOption('link');await a.getByLabel('Arrival Hex',{exact:true}).selectOption('h-3-2');
 await b.getByLabel('First Step',{exact:true}).selectOption('h-3-2');
 await lock(a);assert.equal((await view(b)).orders.length,0);await lock(b);
 await button(a,'Fight Encounter').waitFor();await button(b,'Fight Encounter').waitFor();
 await button(a,'Fight Encounter').click();await button(a,'Open Tactical Battle').waitFor();await button(b,'Open Tactical Battle').waitFor();
 gameId=(await view(a)).battleLinks[0].gameId;assert.equal((await view(b)).battleLinks[0].gameId,gameId);
 await a.screenshot({path:'browser-screens/campaign-linked-encounter.png'});
 await button(a,'Open Tactical Battle').click();await button(b,'Open Tactical Battle').click();
 await button(a,'Return To Campaign').waitFor();await button(b,'Return To Campaign').waitFor();
 await a.getByLabel('Battlefield View').selectOption('2d');await b.getByLabel('Battlefield View').selectOption('2d');
 // At least one real tactical command is submitted by each browser's UI.
 for(const p of pages){
  const current=await api(p,'/games/'+gameId);await p.waitForResponse(async r=>{if(r.request().method()!=='GET'||new URL(r.url()).pathname!=='/api/games/'+gameId||r.status()!==200)return false;try{const data=await r.json();return (data.unchanged?data.revision:data.game?.revision)===current.game.revision;}catch{return false;}});
  const posted=p.waitForResponse(r=>r.url().endsWith('/battle-command')&&r.request().method()==='POST'&&r.request().postDataJSON()?.command?.type==='power');
  await button(p,'Commit Power').click();assert.equal((await posted).status(),200);
 }
 await a.screenshot({path:'browser-screens/campaign-linked-tactical.png'});
 const actors=new Set();let steps=0;
 for(;steps<160;steps++){
  const {revision,state}=snapshot();if(state.status==='finished')break;
  const actor=requiredActors(state)[0];assert.ok(actor);actors.add(actor);
  const p=actor===alphaId?a:b,command=routine(state,actor,betaId);
  await api(p,'/games/'+gameId+'/battle-command','POST',{expectedRevision:revision,command});
 }
 const battle=snapshot().state;assert.equal(battle.status,'finished');assert.equal(battle.winner,alphaId);assert.ok(battle.ships.find(s=>s.owner_id===betaId).withdrawn);assert.equal(actors.size,2);
 const resolved=await view(a);assert.equal(resolved.battleLinks[0].status,'resolved','Normal finish must automatically settle the campaign');
 assert.ok((await view(b)).taskForces[0].retreat);
 await button(a,'Return To Campaign').click();await button(b,'Return To Campaign').click();
 await heading(a,'Fleet Orders · Pulse 2').waitFor();await heading(b,'Fleet Orders · Pulse 2').waitFor();
 await button(a,'Open Archived Battle').waitFor();await b.getByText(/Mandatory Retreat/).first().waitFor();
 await b.getByLabel('First Step',{exact:true}).selectOption('h-4-2');
 await lock(a);await lock(b);
 await heading(a,'Campaign Victory').waitFor();await heading(b,'Campaign Defeat').waitFor();
 assert.equal((await view(a)).result.pulse,2);assert.equal((await view(b)).result.outcome,'defeat');
 await a.screenshot({path:'browser-screens/campaign-linked-victory.png'});
 await button(a,'Open Archived Battle').click();await button(a,'Return To Campaign').waitFor();await button(a,'Return To Campaign').click();await heading(a,'Campaign Victory').waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS two actual browser accounts: strategic jump, contact, fight, tactical UI power, legal withdrawal, automatic aftermath, mandatory retreat, objective victory and archived battle reopen; '+steps+' routine tactical API commands');
}catch(e){await a.screenshot({path:'browser-screens/campaign-linked-failure-alpha.png'}).catch(()=>{});await b.screenshot({path:'browser-screens/campaign-linked-failure-beta.png'}).catch(()=>{});throw e;}
finally{db.close();await browser.close();}
)).waitFor();return v;}
const snapshot=()=>{const r=db.prepare('SELECT revision,state_json FROM battle_states WHERE game_id=?').get(gameId);return {revision:r.revision,state:JSON.parse(r.state_json)};};
function routine(s,actor,betaId){
 if(s.diceRequest)return {type:s.diceRequest.values?'dice-ok':'dice-roll',requestId:s.diceRequest.id};
 let selected;const stop={};
 try{executeResearchStep({...structuredClone(s),interactiveDice:false},actor,({state,ship,command})=>{
  selected=command;
  // Reverse from the deployment edge using the same legal manoeuvre
  // preview as a human player; let the normal engine resolve withdrawal.
  if(actor===betaId&&state.phase==='movement'&&ship?.owner_id===actor&&!ship.private_state.trial.movement.state.started&&ship.speed===0){
   const choice=movementOptions(ship,state.turn,state.mapPreset,null,{navigationOnly:true,allocationLimit:40,speedChangeLimit:1}).flatMap(x=>x.choices).find(c=>c.action.type==='speed'&&c.position.speed===-1&&!c.overthrust.length);
   assert.ok(choice,'No legal reverse manoeuvre');selected={type:'move',action:choice.action};
  }
  throw stop;
 },()=>{throw Error('Preview must not roll dice');});}catch(e){if(e!==stop)throw e;}
 assert.ok(selected);return selected;
}
async function lock(p){await saveOrders(p);await button(p,'Lock Orders').click();}
try{
 await Promise.all(pages.map((p,i)=>register(p,names[i])));
 await a.getByLabel("Opponent's Exact Player Name").fill(names[1]);
 await a.getByLabel('Campaign Name',{exact:true}).fill(name);
 await a.getByLabel('Maximum Pulses',{exact:true}).fill('4');
 await a.getByLabel('Consecutive Objective Hold Pulses',{exact:true}).fill('2');
 await a.getByLabel('Advanced Scenario JSON Editor').check();
 const editor=a.getByLabel('Scenario Definition'),scenario=JSON.parse(await editor.inputValue());
 scenario.routes[0].pulses=1;scenario.objectives[0]={slot:'alpha',kind:'hold-hex',systemId:'east',hexId:'h-3-2'};scenario.objectives[1]={slot:'beta',kind:'hold-hex',systemId:'west',hexId:'h-4-4'};
 await editor.fill(JSON.stringify(scenario));
 const created=a.waitForResponse(r=>r.url().endsWith('/api/campaigns')&&r.request().method()==='POST');
 await button(a,'Create Campaign And Invite Player').click();
 campaignId=(await (await created).json()).id;assert.ok(campaignId);
 await heading(a,'Campaign Fleet Preparation').waitFor();
 await b.getByText(name,{exact:true}).waitFor();
 await b.locator('.campaign-order').filter({hasText:name}).getByRole('button',{name:'Open Campaign'}).click();
 await button(b,'Accept Invitation').click();
 await saveFleet(a);await saveFleet(b);
 await button(a,'Start Campaign').click();await heading(a,'Fleet Orders · Pulse 1').waitFor();await heading(b,'Fleet Orders · Pulse 1').waitFor();
 const va=await view(a),vb=await view(b),alphaId=va.units[0].ownerId,betaId=vb.units[0].ownerId;
 await a.getByLabel('Jump Route',{exact:true}).selectOption('link');await a.getByLabel('Arrival Hex',{exact:true}).selectOption('h-3-2');
 await b.getByLabel('First Step',{exact:true}).selectOption('h-3-2');
 await lock(a);assert.equal((await view(b)).orders.length,0);await lock(b);
 await button(a,'Fight Encounter').waitFor();await button(b,'Fight Encounter').waitFor();
 await button(a,'Fight Encounter').click();await button(a,'Open Tactical Battle').waitFor();await button(b,'Open Tactical Battle').waitFor();
 gameId=(await view(a)).battleLinks[0].gameId;assert.equal((await view(b)).battleLinks[0].gameId,gameId);
 await a.screenshot({path:'browser-screens/campaign-linked-encounter.png'});
 await button(a,'Open Tactical Battle').click();await button(b,'Open Tactical Battle').click();
 await button(a,'Return To Campaign').waitFor();await button(b,'Return To Campaign').waitFor();
 await a.getByLabel('Battlefield View').selectOption('2d');await b.getByLabel('Battlefield View').selectOption('2d');
 // At least one real tactical command is submitted by each browser's UI.
 for(const p of pages){
  const posted=p.waitForResponse(r=>r.url().endsWith('/battle-command')&&r.request().method()==='POST'&&r.request().postDataJSON()?.command?.type==='power');
  await button(p,'Commit Power').click();assert.equal((await posted).status(),200);
 }
 await a.screenshot({path:'browser-screens/campaign-linked-tactical.png'});
 const actors=new Set();let steps=0;
 for(;steps<160;steps++){
  const {revision,state}=snapshot();if(state.status==='finished')break;
  const actor=requiredActors(state)[0];assert.ok(actor);actors.add(actor);
  const p=actor===alphaId?a:b,command=routine(state,actor,betaId);
  await api(p,'/games/'+gameId+'/battle-command','POST',{expectedRevision:revision,command});
 }
 const battle=snapshot().state;assert.equal(battle.status,'finished');assert.equal(battle.winner,alphaId);assert.ok(battle.ships.find(s=>s.owner_id===betaId).withdrawn);assert.equal(actors.size,2);
 const resolved=await view(a);assert.equal(resolved.battleLinks[0].status,'resolved','Normal finish must automatically settle the campaign');
 assert.ok((await view(b)).taskForces[0].retreat);
 await button(a,'Return To Campaign').click();await button(b,'Return To Campaign').click();
 await heading(a,'Fleet Orders · Pulse 2').waitFor();await heading(b,'Fleet Orders · Pulse 2').waitFor();
 await button(a,'Open Archived Battle').waitFor();await b.getByText(/Mandatory Retreat/).first().waitFor();
 await b.getByLabel('First Step',{exact:true}).selectOption('h-4-2');
 await lock(a);await lock(b);
 await heading(a,'Campaign Victory').waitFor();await heading(b,'Campaign Defeat').waitFor();
 assert.equal((await view(a)).result.pulse,2);assert.equal((await view(b)).result.outcome,'defeat');
 await a.screenshot({path:'browser-screens/campaign-linked-victory.png'});
 await button(a,'Open Archived Battle').click();await button(a,'Return To Campaign').waitFor();await button(a,'Return To Campaign').click();await heading(a,'Campaign Victory').waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS two actual browser accounts: strategic jump, contact, fight, tactical UI power, legal withdrawal, automatic aftermath, mandatory retreat, objective victory and archived battle reopen; '+steps+' routine tactical API commands');
}catch(e){await a.screenshot({path:'browser-screens/campaign-linked-failure-alpha.png'}).catch(()=>{});await b.screenshot({path:'browser-screens/campaign-linked-failure-beta.png'}).catch(()=>{});throw e;}
finally{db.close();await browser.close();}
