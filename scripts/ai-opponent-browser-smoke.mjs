import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {readAIJournal} from './ai-journal-pagination.mjs';
await mkdir('browser-screens',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900}});
page.setDefaultTimeout(30000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
async function api(path,method='GET',body){return page.evaluate(async({path,method,body})=>{const r=await fetch('/api'+path,{method,headers:{'content-type':'application/json',authorization:'Bearer '+sessionStorage.getItem('b5w_token')},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()};},{path,method,body});}
async function snapshot(id){const r=await api('/games/'+id);assert.equal(r.status,200);return r.data;}
async function send(id,command){const d=await snapshot(id),r=await api('/games/'+id+'/battle-command','POST',{expectedRevision:d.game.revision,command});assert.equal(r.status,200,JSON.stringify({command,response:r.data}));}
async function settleDice(id){for(let i=0;i<100;i++){const d=await snapshot(id),r=d.diceRequest;if(!r)return d;assert.equal(r.actorId,d.game.host_id,'AI dice must be handled by server');await send(id,{type:r.values?'dice-ok':'dice-roll',requestId:r.id});}throw Error('Dice review did not settle');}
try{
 await page.goto('http://localhost:5173/',{waitUntil:'domcontentloaded'});
 await page.getByLabel('Player Name').fill('AIIntegratedSmoke'+Date.now());
 await page.getByLabel('Password').fill('Local-test-only-ai-2026-Strong');
 await page.getByRole('button',{name:'Create Account'}).click();
 await page.getByRole('heading',{name:'Battle Lobby'}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Create Solo Test',exact:true}).count(),0);
 assert.equal(await page.getByLabel('New Battle Map',{exact:true}).count(),0);
 const created=page.waitForResponse(r=>r.url().endsWith('/api/games')&&r.request().method()==='POST');
 await page.getByRole('button',{name:'Create Battle',exact:true}).click();
 const id=(await (await created).json()).id;
 const selector=page.getByLabel('AI Behaviour',{exact:true});
 await selector.waitFor();assert.equal(await selector.inputValue(),'basic');
 await selector.selectOption('passive');await selector.selectOption('basic');
 const admitted=page.waitForResponse(r=>r.url().endsWith('/ai-player')&&r.request().method()==='POST');
 await page.getByRole('button',{name:'Add AI Player',exact:true}).click();
 assert.equal((await admitted).status(),201);
 await page.getByRole('heading',{name:'Fleet Selection And Deployment'}).waitFor();
 assert.equal((await snapshot(id)).game.mode,'multiplayer');
 await page.getByLabel('Map Size',{exact:true}).waitFor();
 assert.equal(await page.getByLabel('Map Size',{exact:true}).inputValue(),'standard-rect');
 const mapSaved=page.waitForResponse(r=>r.url().endsWith('/setup')&&r.request().method()==='POST');
 await page.getByLabel('Map Size',{exact:true}).selectOption('standard');
 assert.equal((await mapSaved).status(),200);
 // Wait for the server-confirmed setup revision before interacting with the remounted fleet form.
 await page.waitForFunction(()=>{const map=document.querySelector('select[aria-label="Map Size"]');return map?.value==='standard'&&!map.disabled;});

 const fleet=page.locator('section.panel').filter({has:page.getByRole('heading',{name:'Fleet Selection And Deployment'})});
 await fleet.getByLabel('Fleet Ship List',{exact:true}).waitFor();
 const initial=await snapshot(id),bot=initial.members.find(m=>m.role==='passive');
 assert.equal(initial.game.opponent_behaviour,'basic');assert.equal(bot.display_name,'Basic Combat AI');assert.equal(initial.ships.length,0);
 await fleet.getByLabel('Fleet Race',{exact:true}).selectOption('centauri');
 await fleet.getByLabel('Fleet Ship List',{exact:true}).selectOption('centauri-vorchan-v3-2e-sf');
 for(const side of [0,1])await fleet.locator('.fleet-columns > fieldset').nth(side).getByRole('button',{name:'Add Ship To This Fleet',exact:true}).click();
 const positions=fleet.locator('.starting-position-controls fieldset');
 await positions.nth(0).getByRole('button',{name:/Edit /}).click();
 await fleet.locator('.starting-map polygon[data-q="6"][data-r="10"]').click();
 await positions.nth(0).getByLabel('Facing').selectOption('1');
 await positions.nth(1).getByRole('button',{name:/Edit /}).click();
 await fleet.locator('.starting-map polygon[data-q="10"][data-r="10"]').click();
 await positions.nth(1).getByLabel('Facing').selectOption('4');
 await page.screenshot({path:'browser-screens/ai-fleets.png'});
 const saved=page.waitForResponse(r=>r.url().endsWith('/fleet-setup')&&r.request().method()==='POST');
 await fleet.getByRole('button',{name:'Save Fleets And Deployment'}).click();assert.equal((await saved).status(),201);
 await page.getByLabel('Battlefield View').selectOption('2d');
 await fleet.getByRole('button',{name:'Start Battle With Saved Fleets'}).click();
 await page.getByRole('heading',{name:'Tactical Battlefield'}).waitFor();
 const start=await snapshot(id);assert.equal(start.game.opponent_behaviour,'basic');assert.equal(start.ships.length,2);
 const own=start.ships.find(x=>x.owner_id===start.game.host_id),enemy=start.ships.find(x=>x.owner_id===bot.user_id);
 assert.ok(own.private_state);assert.equal(enemy.private_state,undefined);
 // Exercise a real UI power action, then use authenticated browser requests
 // for the ordinary human commands and dice acknowledgements.
 await page.getByRole('button',{name:'Commit Power',exact:true}).click();
 await page.getByRole('button',{name:'Roll Initiative',exact:true}).waitFor();
 await send(id,{type:'initiative'});await settleDice(id);
 await send(id,{type:'ew',defensive:0,offensive:{[enemy.id]:8}});let d=await settleDice(id);
 if(d.game.phase_id==='jump_formation'){await send(id,{type:'jump',open:false});d=await settleDice(id);}
 if(d.game.phase_id==='movement'){assert.equal(d.movingUnitId,own.id);await send(id,{type:'movement-done'});d=await settleDice(id);}
 assert.equal(d.game.phase_id,'fire_commit',JSON.stringify(d.game));
 assert.equal(d.declarations.some(x=>x.playerId===bot.user_id),false,'Enemy fire remains hidden until reveal');
 const moved=d.ships.find(x=>x.id===enemy.id);assert.ok(moved.q!==enemy.q||moved.r!==enemy.r||moved.facing!==enemy.facing||moved.speed!==enemy.speed,'AI must manoeuvre');
 const ew=moved.public_state.ew;assert.ok(ew?.offensive?.[own.id]>0);
 await send(id,{type:'fire',fire:{shots:[]}});d=await settleDice(id);
 // A command can complete an entire exchange, including a lethal hit, before
 // the HTTP response arrives. The snapshot exposes declarations only during
 // fire_resolution; the persisted reveal is the authoritative durable proof.
 // Never treat an empty declaration, early victory or phase advance alone as
 // acceptance. Require an actual offensive shot in the first turn's reveal.
 const revealed=await readAIJournal(api,id);
 const reveal=revealed.find(e=>e.event_type==='fire_revealed'&&e.turn===1);
 assert.ok(reveal,JSON.stringify({game:d.game,eventCount:revealed.length,events:revealed.map(e=>[e.turn,e.event_type])}));
 console.log('Verified journal reveal across '+revealed.length+' persisted events');
 const shots=reveal.public.declarations.find(x=>x.playerId===bot.user_id)?.fire.shots??[];
 assert.ok(shots.some(x=>x.role==='offensive'&&x.shipId===enemy.id&&x.targetId===own.id),JSON.stringify({message:'AI must declare a legal offensive attack',game:d.game,enemy:{q:moved.q,r:moved.r,facing:moved.facing,speed:moved.speed,ew},shots}));
 if(d.game.phase_id==='fire_resolution'&&d.game.turn===1){
  const visible=d.declarations.find(x=>x.playerId===bot.user_id)?.fire.shots??[];
  assert.ok(visible.some(x=>x.role==='offensive'&&x.shipId===enemy.id&&x.targetId===own.id),'Revealed attack must be visible during fire resolution');
 }
 assert.ok(d.game.status==='finished'||d.game.turn>1||['fire_resolution','critical_resolution','hangar','adjust','vortex_closure','link_unlink'].includes(d.game.phase_id),JSON.stringify(d.game));
 await page.reload({waitUntil:'domcontentloaded'});
 // The authenticated API must retain the selected behaviour and battle.
 const resumed=await snapshot(id);assert.equal(resumed.game.opponent_behaviour,'basic');assert.equal(resumed.game.phase_id,d.game.phase_id);
 assert.equal(resumed.ships.find(x=>x.id===enemy.id).private_state,undefined);
 const events=await readAIJournal(api,id);assert.ok(events.some(e=>e.event_type==='ai_decision'));assert.ok(events.some(e=>e.event_type==='ship_moved'&&e.public.shipId===enemy.id));
 assert.ok(events.some(e=>e.id===reveal.id&&e.event_type==='fire_revealed'),'Fire reveal persists after reload');
 await page.screenshot({path:'browser-screens/ai-combat-reveal.png'});
 assert.deepEqual(errors,[]);console.log('PASS Basic Combat AI selector, manual deployment, UI power, server pursuit and EW, hidden orders, firing reveal and persistence');
}finally{await browser.close();}
