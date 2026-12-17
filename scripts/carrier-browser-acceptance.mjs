// Actual local Worker and two browser clients. Routine non-carrier phases use validated API commands.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {spawn} from 'node:child_process';
import {mkdir,mkdtemp,writeFile,rm,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import {battleView,requiredActors} from '../shared/automated-battle.mjs';
import {runPassiveActions} from '../shared/battle-passive.mjs';
import {activeShuttles,activeFighterFlights,shuttleCombatUnit} from '../shared/vorchan-operations.mjs';
import {movementOptions} from '../shared/movement-options.mjs';
import {isBreachingPod,CENTAURI_BREACHING_POD} from '../shared/breaching-pod-rules.mjs';

const dir=await mkdtemp(join(tmpdir(),'b5w-carrier-')),queue=join(dir,'dice.json'),base='http://localhost:5175';
await mkdir('browser-screens',{recursive:true});
const server=spawn(process.execPath,['--import','./scripts/boarding-browser-dice.mjs','scripts/dev.mjs','--port','5175'],{env:{...process.env,PORT:'5175',B5W_BOARDING_DICE_FILE:queue},stdio:'inherit'});
let browser,db,id,host,opponent;
const errors=[];
const units=s=>[...s.ships,...activeShuttles(s).map(shuttleCombatUnit),...activeFighterFlights(s)].map(u=>({...u,sameHexPrevious:s.approaches?.[u.id]??{}}));
function defaultCommand(s,actor,view){
 let action;
 runPassiveActions({...s,passivePlayerId:actor},undefined,{
  requiredActors:x=>action?[]:requiredActors(x),attackShips:units,
  ccewEligible:x=>x.ships.filter(ship=>view.closeCombatOptions.some(o=>o.shipId===ship.id)),
  executeCommand:(x,who,command)=>{action=command;return {...x,journal:[]};}
 });
 assert.ok(action,'No default command for '+s.phase);return action;
}
async function api(page,path,method='GET',body){
 return page.evaluate(async({path,method,body})=>{
  const response=await fetch('/api'+path,{method,headers:{'content-type':'application/json',authorization:'Bearer '+sessionStorage.getItem('b5w_token')},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,data:await response.json()};
 },{path,method,body});
}
async function detail(page){const r=await api(page,'/games/'+id);assert.equal(r.status,200,JSON.stringify(r.data));return r.data;}
async function command(page,d,c){const r=await api(page,'/games/'+id+'/battle-command','POST',{expectedRevision:d.game.revision,command:c});assert.equal(r.status,200,JSON.stringify({command:c,result:r.data}));}
function snapshot(){const row=db.prepare('SELECT state_json FROM battle_states WHERE game_id=?').get(id);assert.ok(row);return JSON.parse(row.state_json);}
async function fresh(page,d){
 // The live UI polls every three seconds. Wait for its own GET, rather than
 // clicking a control rendered for an earlier revision.
 await page.waitForResponse(async r=>{if(r.request().method()!=='GET'||new URL(r.url()).pathname!=='/api/games/'+id||r.status()!==200)return false;const body=await r.json();return (body.unchanged?body.revision:body.game?.revision)===d.game.revision;});
}
async function click(page,locator,type){
 const response=page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/battle-command')&&r.request().postDataJSON()?.command?.type===type);
 await locator.click();
 const r=await response;assert.equal(r.status(),200,JSON.stringify(await r.json()));
}
async function button(page,name,type){await click(page,page.getByRole('button',{name,exact:true}),type);}
async function register(name){
 const context=await browser.newContext({viewport:{width:1280,height:900}});
 const page=await context.newPage();page.setDefaultTimeout(30_000);page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});await page.getByLabel('Player Name').fill(name);
 await page.getByLabel('Password').fill('Local-only-boarding-2026-Strong');await page.getByRole('button',{name:'Create Account'}).click();
 await page.getByRole('heading',{name:'Battle Lobby'}).waitFor();return page;
}
async function selectCarrier(page,carrierId){
 const acting=page.locator('aside label').filter({hasText:'Acting Ship'}).locator('select');
 if(await acting.count())await acting.selectOption(carrierId);
 await page.getByRole('heading',{name:'Hangar Operations',exact:true}).waitFor();
}
function podRow(page,pod){return page.locator('aside').getByText(pod.label,{exact:true}).locator('xpath=../..');}

const expected=['amar','balvarin','balvarix','decurion'];
const carrierId=slug=>'centauri-'+slug+'-v2-2e-sf';
try{
 let ready=false;for(let i=0;i<40;i++){try{ready=(await fetch(base+'/api/health')).ok;if(ready)break;}catch{}await sleep(500);}assert.ok(ready,'Local Worker failed to start');
 db=new DatabaseSync('.local-dev/battle.sqlite',{readOnly:true});db.exec('PRAGMA busy_timeout=5000');
 browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const stamp=Date.now();host=await register('CarrierCommander'+stamp);opponent=await register('CarrierOpponent'+stamp);
 await host.getByLabel('Battle Year',{exact:true}).fill('2262');
 const created=host.waitForResponse(r=>r.url().endsWith('/api/games')&&r.request().method()==='POST');
 assert.equal(await host.getByLabel('New Battle Map',{exact:true}).count(),0);
 await host.getByRole('button',{name:'Create Battle',exact:true}).click();id=(await (await created).json()).id;
 await host.getByLabel('Map Size',{exact:true}).waitFor();
 assert.equal(await host.getByLabel('Map Size',{exact:true}).inputValue(),'standard-rect');
 const mapSaved=host.waitForResponse(r=>r.url().endsWith('/setup')&&r.request().method()==='POST');
 await host.getByLabel('Map Size',{exact:true}).selectOption('standard');
 assert.equal((await mapSaved).status(),200);
 // Wait for the server-confirmed setup revision before interacting with the remounted fleet form.
 await host.waitForFunction(()=>{const map=document.querySelector('select[aria-label="Map Size"]');return map?.value==='standard'&&!map.disabled;});

 await host.getByRole('button',{name:'Create Invitation',exact:true}).click();
 const code=await host.getByLabel('Single-Use Invitation Code').inputValue();
 await opponent.getByLabel('Invitation Code',{exact:true}).fill(code);
 await opponent.getByRole('button',{name:'Join Battle',exact:true}).click();
 const fleet=host.locator('section.panel').filter({has:host.getByRole('heading',{name:'Fleet Selection And Deployment'})});
 await fleet.waitFor();
 const own=fleet.locator('.fleet-columns > fieldset').first(),enemy=fleet.locator('.fleet-columns > fieldset').nth(1);
 await own.getByRole('button',{name:/^Remove Ship/}).click();
 for(const slug of expected){
  await fleet.getByLabel('Fleet Ship List').selectOption(carrierId(slug));
  await own.getByRole('button',{name:'Add Ship To This Fleet'}).click();
  const entry=own.locator('.fleet-entry').last();
  if(slug==='decurion')await entry.getByLabel('Larisi Assault Shuttle Count').selectOption('1');
  else await entry.getByLabel(/Sentri Medium Fighter/).selectOption('1');
 }
 assert.equal(await own.locator('.fleet-entry').count(),4);
 await enemy.locator('.fleet-entry').getByLabel('Starting Speed').fill('1');
 const fields=fleet.locator('.starting-position-controls fieldset');
 for(const [i,q,r] of [[0,17,10],[1,14,13],[2,15,12],[3,16,11],[4,16,12]]){
  await fields.nth(i).getByRole('button').click();await fields.nth(i).locator('select').selectOption('0');
  await fleet.locator('svg.starting-map polygon[data-q="'+q+'"][data-r="'+r+'"]').click();
  await fields.nth(i).getByText('Starting Hex: ('+q+', '+r+')',{exact:true}).waitFor();
 }
 const saved=host.waitForResponse(r=>r.url().endsWith('/fleet-setup')&&r.request().method()==='POST');
 await fleet.getByRole('button',{name:'Save Fleets And Deployment'}).click();assert.equal((await saved).status(),201);
 await host.getByLabel('Battlefield View').selectOption('2d');await opponent.getByLabel('Battlefield View').selectOption('2d');
 await fleet.getByRole('button',{name:'Start Battle With Saved Fleets'}).click();
 await host.getByRole('heading',{name:'Tactical Battlefield'}).waitFor();
 const load=opponent.getByRole('button',{name:'Load Selected Battle'});if(await load.count())await load.click();
 await opponent.getByRole('heading',{name:'Tactical Battlefield'}).waitFor();
 let s=snapshot();
 const carriers=s.ships.filter(x=>expected.some(slug=>x.public_state.libraryId===carrierId(slug)));
 assert.equal(carriers.length,4);
 const owner=carriers[0].owner_id,foe=s.ships.find(x=>x.owner_id!==owner);
 const clients=new Map([[owner,host],[foe.owner_id,opponent]]);
 const launched=new Map(),recovered=new Set();
 for(const h of carriers)assert.equal(h.speed,0);
 assert.deepEqual([foe.q,foe.r,foe.facing,foe.speed],[17,10,0,1]);
 let steps=0;
 while((s=snapshot()).status==='active'&&steps++<1200){
  const actor=requiredActors(s)[0],page=clients.get(actor),d=await detail(page),view=battleView(s,actor);
  const action=defaultCommand(s,actor,view),ship=carriers.find(c=>c.id===action.shipId);
  if(actor===owner&&!d.diceRequest&&s.phase==='hangar'&&ship&&[1,2].includes(s.turn)){
   const h=d.hangars[ship.id];assert.ok(h.bays?.length===3);
   await fresh(page,d);await selectCarrier(page,ship.id);
   if(s.turn===1){
    if(ship.public_state.libraryId===carrierId('decurion')){
     const craft=s.shuttles.find(c=>c.carrierId===ship.id&&c.craftType==='centauri-larisi-assault-shuttle');
     assert.ok(craft&&h.aboard.includes(craft.id));
     await page.locator('aside').getByLabel('Launch Larisi Assault Shuttle',{exact:true}).check();
     launched.set(ship.id,{ids:[craft.id],bay:craft.hangarBayId,kind:'shuttle'});
    }else{
     const flight=h.fighterAboard[0];assert.equal(flight.count,6);
     await page.locator('aside').getByLabel('Launch '+flight.label+' · '+flight.count+' Fighters',{exact:true}).check();
     launched.set(ship.id,{ids:[flight.id],bay:s.fighterFlights.find(f=>f.id===flight.id).hangarBayId,kind:'fighter'});
    }
    await button(page,'Commit Hangar Operations','hangar');
    const after=snapshot(),l=launched.get(ship.id),list=l.kind==='fighter'?after.fighterFlights:after.shuttles;
    assert.equal(list.find(x=>x.id===l.ids[0]).status,'deployed');
    await page.screenshot({path:'browser-screens/carrier-'+ship.public_state.libraryId+'-launch.png'});
   }else{
    const l=launched.get(ship.id);assert.ok(l);
    let ids=[];
    if(l.kind==='shuttle'){
     assert.ok(h.recover.includes(l.ids[0]));
     await page.locator('aside').getByLabel('Recover Larisi Assault Shuttle',{exact:true}).check();
     ids=l.ids;
    }else{
     const candidates=h.fighterSupport.recover.filter(x=>l.ids.includes(x.flightId));assert.equal(candidates.length,6);
     for(const c of candidates)await page.locator('aside').getByLabel('Recover '+c.label,{exact:true}).check();
     ids=candidates.map(x=>x.id);
    }
    for(const craftId of ids){
     const label=h.recoveryCandidates[craftId]?.label??craftId;
     const select=page.locator('aside').getByLabel('Recovery Bay · '+label,{exact:true});
     assert.ok(h.recoveryBays[craftId].includes(l.bay),'Original physical bay unavailable');
     await select.selectOption(l.bay);
    }
    await page.screenshot({path:'browser-screens/carrier-'+ship.public_state.libraryId+'-recovery.png'});
    await button(page,l.kind==='shuttle'?'Commit Hangar Operations':'Finish Hangar Operations','hangar');
    const after=snapshot();
    if(l.kind==='shuttle'){
     const c=after.shuttles.find(x=>x.id===l.ids[0]);assert.equal(c.status,'aboard');assert.equal(c.hangarBayId,l.bay);
    }else{
     const f=after.fighterFlights.filter(x=>x.carrierId===ship.id&&x.status==='aboard');
     assert.equal(f.reduce((n,x)=>n+x.fighters.length,0),6);assert.ok(f.every(x=>x.hangarBayId===l.bay));
    }
    recovered.add(ship.id);
   }
   continue;
  }
  await command(page,d,action);
 }
 s=snapshot();assert.equal(s.status,'finished');assert.equal(s.winner,owner);assert.equal(s.turn,3);
 assert.equal(launched.size,4);assert.equal(recovered.size,4);assert.deepEqual(errors,[]);
 console.log('PASS four-carrier battle: actual fleet purchase, four physical hangar launches and recoveries, explicit destination bays, complete battle with recorded winner.');
}catch(error){
 for(const [name,page] of [['host',host],['opponent',opponent]])if(page)await page.screenshot({path:'browser-screens/carrier-failure-'+name+'.png'}).catch(()=>{});
 throw error;
}finally{db?.close();await browser?.close();server.kill();await rm(dir,{recursive:true,force:true});}
