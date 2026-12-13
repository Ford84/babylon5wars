import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createPassiveBrowserBattle} from './create-ai-browser-battle.mjs';
await mkdir('browser-screens',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900}});
page.setDefaultTimeout(30000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
let id;
async function api(path,method='GET',body){return page.evaluate(async({path,method,body})=>{const r=await fetch('/api'+path,{method,headers:{'content-type':'application/json',authorization:'Bearer '+sessionStorage.getItem('b5w_token')},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()};},{path,method,body});}
async function snapshot(){const r=await api('/games/'+id);assert.equal(r.status,200);return r.data;}
async function command(c){const d=await snapshot(),r=await api('/games/'+id+'/battle-command','POST',{expectedRevision:d.game.revision,command:c});assert.equal(r.status,200,JSON.stringify({command:c,response:r.data}));}
async function settle(){for(let i=0;i<100;i++){const d=await snapshot(),r=d.diceRequest;if(!r)return d;assert.equal(r.actorId,d.game.host_id);await command({type:r.values?'dice-ok':'dice-roll',requestId:r.id});}throw Error('Dice did not settle');}
try{
 await page.goto('http://localhost:5173/',{waitUntil:'domcontentloaded'});
 await page.getByLabel('Player Name').fill('NpcScenarioSmoke'+Date.now());
 await page.getByLabel('Password').fill('Local-test-only-npc-2026-Strong');
 await page.getByRole('button',{name:'Create Account'}).click();
 await page.getByRole('heading',{name:'Battle Lobby'}).waitFor();
 id=await createPassiveBrowserBattle(page);
 const fleet=page.locator('section.panel').filter({has:page.getByRole('heading',{name:'Fleet Selection And Deployment'})});
 await fleet.getByLabel('Fleet Race',{exact:true}).selectOption('centauri');
 await fleet.getByLabel('Fleet Ship List',{exact:true}).selectOption('centauri-vorchan-v3-2e-sf');
 for(const side of [0,1])await fleet.locator('.fleet-columns > fieldset').nth(side).getByRole('button',{name:'Add Ship To This Fleet',exact:true}).click();
 const saved=page.waitForResponse(r=>r.url().endsWith('/fleet-setup')&&r.request().method()==='POST');
 await fleet.getByRole('button',{name:'Save Fleets And Deployment'}).click();assert.equal((await saved).status(),201);
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>b.textContent.trim()==='Start Battle With Saved Fleets'&&!b.disabled));
 await page.getByText('NPC Diplomacy And Mission Objectives',{exact:true}).click();
 await page.getByLabel('Enable Agreed NPC Scenario').check();
 const relationship=page.getByLabel(/^Relationship:/);await relationship.selectOption('allied');
 await page.getByRole('button',{name:'Add NPC Mission',exact:true}).click();
 await page.getByLabel('Protect Through Turn').fill('1');
 await page.getByLabel('Battle Completion',{exact:true}).selectOption('objectives');
 await page.getByLabel('Mission Deadline Turn').fill('2');
 await page.screenshot({path:'browser-screens/npc-scenario-setup.png'});
 await page.getByLabel('Battlefield View').selectOption('2d');
 const started=page.waitForResponse(r=>r.url().endsWith('/start')&&r.request().method()==='POST');
 await fleet.getByRole('button',{name:'Start Battle With Saved Fleets'}).click();
 assert.equal((await started).status(),200);
 const progress=page.getByRole('region',{name:'NPC Scenario Progress'});
 await progress.waitFor();assert.match(await progress.innerText(),/Allied/);assert.match(await progress.innerText(),/Protect · Pending/);
 let d=await snapshot();assert.equal(d.scenario.npcScenario.relationships[0].relation,'allied');
 const own=d.ships.find(x=>x.owner_id===d.game.host_id),ally=d.ships.find(x=>x.owner_id!==d.game.host_id);
 await page.getByRole('button',{name:'Commit Power',exact:true}).click();
 await page.getByRole('button',{name:'Roll Initiative',exact:true}).waitFor();
 await command({type:'initiative'});d=await settle();
 const rejected=await api('/games/'+id+'/battle-command','POST',{expectedRevision:d.game.revision,command:{type:'ew',offensive:{[ally.id]:1}}});
 assert.equal(rejected.status,400);assert.match(JSON.stringify(rejected.data),/hostile target/);
 await command({type:'ew',defensive:8});d=await settle();
 if(d.game.phase_id==='jump_formation'){await command({type:'jump',open:false});d=await settle();}
 if(d.game.phase_id==='movement'){assert.equal(d.movingUnitId,own.id);await command({type:'movement-done'});d=await settle();}
 assert.equal(d.game.phase_id,'fire_commit');
 await command({type:'fire',fire:{shots:[]}});d=await settle();
 for(let i=0;i<8&&d.game.status==='active';i++){const type={hangar:'hangar',vortex_closure:'vortex',adjust:'self-repair',link_unlink:'tractor-orders'}[d.game.phase_id];assert.ok(type,JSON.stringify(d.game));await command({type,shipId:own.id,maintain:false});d=await settle();}
 assert.equal(d.game.status,'finished');assert.equal(d.npcObjectiveStatus[0].status,'achieved');assert.deepEqual(d.npcOutcome.winners,[ally.owner_id]);
 const battleTitle=d.game.title;await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.battle-lobby-open').filter({hasText:battleTitle}).click();
 await page.getByRole('button',{name:'Load Selected Battle'}).click();await progress.waitFor();assert.match(await progress.innerText(),/Protect · Achieved/);assert.match(await progress.innerText(),/Scenario Winners:/);
 await page.screenshot({path:'browser-screens/npc-scenario-result.png'});
 assert.deepEqual(errors,[]);console.log('PASS NPC diplomacy setup, hostile EW rejection, protection mission, scenario outcome and reload');
}finally{await browser.close();}
