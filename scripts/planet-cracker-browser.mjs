import {createPassiveBrowserBattle} from './create-ai-browser-battle.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {readAIJournal} from './ai-journal-pagination.mjs';
const id='vorlon-planet-killer-v2-2e-sf',victory=process.argv.includes('--victory');
await mkdir('browser-screens',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900}});
page.setDefaultTimeout(45000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
async function api(path,method='GET',body){return page.evaluate(async({path,method,body})=>{const r=await fetch('/api'+path,{method,headers:{'content-type':'application/json',authorization:'Bearer '+sessionStorage.getItem('b5w_token')},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()};},{path,method,body});}
async function snapshot(game){const r=await api('/games/'+game);assert.equal(r.status,200);return r.data;}
async function send(game,command){const d=await snapshot(game),r=await api('/games/'+game+'/battle-command','POST',{expectedRevision:d.game.revision,command});assert.equal(r.status,200,JSON.stringify({phase:d.game.phase_id,command,response:r.data}));}
async function until(game,predicate,action){for(let i=0;i<80;i++){const d=await snapshot(game);if(predicate(d))return d;assert.equal(d.game.status,'active');assert.ok(d.needsAction,JSON.stringify(d.game));if(d.diceRequest){const r=d.diceRequest;assert.equal(r.actorId,d.game.host_id);await send(game,{type:r.values?'dice-ok':'dice-roll',requestId:r.id});}else await action(d);}throw Error('Phase did not reach expected state');}
try{
 await page.goto('http://localhost:5173/',{waitUntil:'domcontentloaded'});
 await page.getByLabel('Player Name').fill('PlanetCrackerStage4'+Date.now());
 await page.getByLabel('Password').fill('Local-test-only-planet-2026-Strong');
 await page.getByRole('button',{name:'Create Account'}).click();
 await page.getByRole('heading',{name:'Battle Lobby'}).waitFor();
 assert.equal(await page.getByLabel('New Battle Map',{exact:true}).count(),0);
 await page.getByLabel('Battle Year',{exact:true}).fill('2258');
 const game=await createPassiveBrowserBattle(page);
 await page.getByLabel('Map Size',{exact:true}).waitFor();
 assert.equal(await page.getByLabel('Map Size',{exact:true}).inputValue(),'standard-rect');
 const mapSaved=page.waitForResponse(r=>r.url().endsWith('/setup')&&r.request().method()==='POST');
 await page.getByLabel('Map Size',{exact:true}).selectOption('standard');
 assert.equal((await mapSaved).status(),200);
 // Wait for the server-confirmed setup revision before interacting with the remounted fleet form.
 await page.waitForFunction(()=>{const map=document.querySelector('select[aria-label="Map Size"]');return map?.value==='standard'&&!map.disabled;});

 const fleet=page.locator('section.panel').filter({has:page.getByRole('heading',{name:'Fleet Selection And Deployment'})});
 const dated=await snapshot(game);assert.equal(dated.game.battle_year,2258);assert.equal(dated.game.map_preset,'standard');
 await fleet.getByLabel('Fleet Race',{exact:true}).selectOption('vorlon');
 const choices=fleet.getByLabel('Fleet Ship List',{exact:true});
 assert.equal(await fleet.getByLabel('Fleet Race',{exact:true}).inputValue(),'vorlon','Race selection must survive the completed map update');
 const ids=await choices.locator('option').evaluateAll(options=>options.map(o=>o.value));assert.ok(ids.includes(id),'Planet-Killer must remain available at 2258; Vorlon options: '+ids.join(', '));
 await choices.selectOption(id);
 assert.match(await fleet.getByLabel('Fleet Ship List').locator('option:checked').textContent(),/0 Points/);
 await fleet.locator('.fleet-columns > fieldset').nth(0).getByRole('button',{name:'Add Ship To This Fleet',exact:true}).click();
 await fleet.getByLabel('Fleet Race',{exact:true}).selectOption('centauri');
 await fleet.getByLabel('Fleet Ship List',{exact:true}).selectOption('centauri-vorchan-v3-2e-sf');
 await fleet.locator('.fleet-columns > fieldset').nth(1).getByRole('button',{name:'Add Ship To This Fleet',exact:true}).click();
 const positions=fleet.locator('.starting-position-controls fieldset');
 for(const [i,q,facing] of [[0,5,'1'],[1,victory?9:13,'4']]){
  await positions.nth(i).getByRole('button',{name:/Edit /}).click();
  await fleet.locator('.starting-map polygon[data-q="'+q+'"][data-r="10"]').click();
  await positions.nth(i).getByLabel('Facing').selectOption(facing);
 }
 const saved=page.waitForResponse(r=>r.url().endsWith('/fleet-setup')&&r.request().method()==='POST');
 await fleet.getByRole('button',{name:'Save Fleets And Deployment'}).click();assert.equal((await saved).status(),201);
 const enable=fleet.getByLabel('Enable Planet-Cracker Scenario'),start=fleet.getByRole('button',{name:'Start Battle With Saved Fleets'});
 await enable.waitFor();await page.waitForFunction(()=>!document.querySelector('[aria-label="Planet-Cracker Scenario Setup"]').disabled);
 assert.equal(await start.isDisabled(),true);
 const staged=await snapshot(game);const stagedOwn=staged.ships.find(s=>s.public_state.libraryId===id),stagedEnemy=staged.ships.find(s=>s.owner_id!==stagedOwn.owner_id);assert.equal(stagedOwn.public_state.combatPoints,0);
 assert.deepEqual([stagedOwn.q,stagedOwn.r,stagedOwn.facing,stagedOwn.speed],[5,10,1,0]);assert.deepEqual([stagedEnemy.q,stagedEnemy.r,stagedEnemy.facing,stagedEnemy.speed],[victory?9:13,10,4,0]);
 const refused=await api('/games/'+game+'/start','POST',{expectedRevision:staged.game.revision});
 assert.equal(refused.status,400);assert.match(refused.data.error,/explicit scenario/);
 await enable.check();await fleet.getByLabel('Earliest Beam Firing Turn').fill('1');
 const add=fleet.getByRole('button',{name:'Add Scenario Object'}),names=fleet.getByLabel('Object Name'),hexes=fleet.getByLabel('Occupied Hexes'),types=fleet.getByLabel('Object Type');
 await add.click();await names.nth(0).fill('Test Planet');await hexes.nth(0).fill('6,10; 6,11');
 await add.click();await names.nth(1).fill('Test Star');await types.nth(1).selectOption('star');await hexes.nth(1).fill('8,10');
 await page.waitForFunction(()=>document.querySelectorAll('.starting-map [data-beam-preview="true"]').length===4);
 assert.equal(await fleet.locator('.starting-map [data-scenario-category="physical"]').count(),2);
 assert.equal(await fleet.locator('.starting-map [data-scenario-category="stellar"]').count(),1);
 await page.screenshot({path:'browser-screens/planet-cracker-deployment.png',fullPage:true});
 await page.getByLabel('Battlefield View').selectOption('2d');
 await start.click();await page.getByRole('heading',{name:'Tactical Battlefield'}).waitFor();
 let d=await snapshot(game);assert.equal(d.scenario.planetCracker.readyTurn,1);assert.equal(d.planetCrackerObjects.length,2);
 const own=d.ships.find(s=>s.public_state.libraryId===id);
 assert.equal(own.public_state.combatPoints,0);assert.ok(own.private_state.trial.vorlonPower);
 assert.equal(await page.locator('svg.map [data-scenario-category]').count(),3);
 await page.getByLabel('View',{exact:true}).selectOption('3d');
 const map=page.locator('.map3d-viewport');await map.locator('canvas').waitFor();
 await page.waitForFunction(id=>JSON.parse(document.querySelector('.map3d-viewport')?.dataset.renderedHullIds||'[]').includes(id),id,{timeout:90000});
 assert.equal(await map.getAttribute('data-scenario-hex-count'),'3');
 await page.screenshot({path:'browser-screens/planet-cracker-model.png'});
 // Reach the real fire phase without modifying state or bypassing ownership.
 const powerResponse=page.waitForResponse(r=>r.url().endsWith('/battle-command')&&r.request().method()==='POST');
 await page.getByRole('button',{name:'Commit Power',exact:true}).click();
 assert.equal((await powerResponse).status(),200);
 d=await until(game,x=>x.game.phase_id==='fire_commit'&&!x.diceRequest,async x=>{
  const command=({initiative:{type:'initiative'},ew_commit:{type:'ew',defensive:0,offensive:{}},jump_formation:{type:'jump',open:false},movement:{type:'movement-done'},combat_pivot:{type:'combat-pivot-done'},enormous_ew:{type:'enormous-ew',redirects:[]},boarding_approach:{type:'boarding-approach-done'},fighter_orders:{type:'fighter-orders',orders:[]}})[x.game.phase_id];
  assert.ok(command,'Unexpected phase '+x.game.phase_id);await send(game,{...command,shipId:own.id});
 });
 assert.ok(d.planetCrackerOptions.some(x=>x.shipId===own.id&&x.ready));
 await page.getByRole('button',{name:'Commit Planet-Cracker Beam'}).waitFor();
 const findKiller=page.getByRole('group',{name:'Find Ships'}).getByRole('button',{name:/Find .*Planet-Killer/});
  // Find toggles focus; clear any automatic acting-unit focus before selecting.
  await page.getByRole('button',{name:'Show Whole Map',exact:true}).click();
  await findKiller.click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.beamPreviewHexCount==='4');
 await page.screenshot({path:'browser-screens/planet-cracker-3d-preview.png'});
 await page.locator('.battle .sectionhead select').selectOption('2d');
 await page.waitForFunction(()=>document.querySelectorAll('svg.map [data-beam-preview="true"]').length===4);
 await page.screenshot({path:'browser-screens/planet-cracker-2d-preview.png'});
 const fireResponse=page.waitForResponse(r=>r.url().endsWith('/battle-command')&&r.request().method()==='POST');
 await page.getByRole('button',{name:'Commit Planet-Cracker Beam'}).click();
 assert.equal((await fireResponse).status(),200);
 // Real settled event and removal, not a fabricated UI state.
 d=await until(game,x=>x.planetCrackerObjects?.length===1,async x=>{
  assert.equal(x.game.phase_id,'fire_resolution',JSON.stringify(x.game));await send(game,{type:'defence',assignments:[],directions:{},shieldChoices:{},ballisticDirections:{},ballisticShieldChoices:{}});
 });
 assert.equal(d.planetCrackerObjects[0].kind,'star');
 if(victory){
  // The ship-fire tier settles before end-of-turn operations. The surviving
  // carrier still has a real hangar decision; complete it through the API.
  // Do not claim victory from destruction alone, or advance into another turn.
  assert.ok(!d.ships.some(s=>s.id===stagedEnemy.id),'Annihilated opponent must be absent from live view');
  d=await until(game,x=>x.game.status==='finished',async x=>{
   assert.equal(x.game.turn,1,'Victory must finish on the firing turn');
   const phase=x.game.phase_id;console.log('VICTORY_POST_FIRE_PHASE '+phase);
   if(phase==='hangar'){const h=x.hangars[own.id];assert.ok(h);assert.equal(h.lossRequired,0);await send(game,{type:'hangar',shipId:own.id,loss:[],launch:[],recover:[]});}
   else if(phase==='vortex_closure')await send(game,{type:'vortex',shipId:own.id,maintain:false});
   else if(phase==='link_unlink')await send(game,{type:'tractor-orders',attach:[],release:[],consent:[]});
   else if(phase==='adjust')await send(game,{type:'self-repair',shipId:own.id,allocations:[]});
   else throw Error('Unexpected post-beam phase '+phase+' '+JSON.stringify(x.game));
  });
  assert.equal(d.game.status,'finished');assert.equal(d.winner,d.game.host_id);assert.equal(d.game.turn,1);
 }
 const journal=await readAIJournal(api,game),event=journal.find(e=>e.event_type==='planet_cracker_fired');
 assert.ok(event);assert.equal(event.public.hexes.length,4);assert.deepEqual(event.public.removedObjects,['scenario-object-1']);
 if(victory){assert.deepEqual(event.public.removedUnits,[stagedEnemy.id]);const finished=journal.find(e=>e.event_type==='battle_finished');assert.ok(finished);assert.equal(finished.public.winner,d.game.host_id);}
 await page.waitForFunction(()=>document.querySelectorAll('svg.map [data-scenario-category="physical"]').length===0&&document.querySelectorAll('svg.map [data-scenario-category="stellar"]').length===1);
 await page.getByRole('button',{name:'Replay Weapon Effects'}).click();
 await page.locator('[data-planet-cracker-effect="true"]').waitFor();
 await page.screenshot({path:'browser-screens/planet-cracker-beam.png'});
 await page.reload({waitUntil:'domcontentloaded'});
 const restored=await snapshot(game);assert.equal(restored.planetCrackerObjects.length,1);assert.equal(restored.planetCrackerObjects[0].kind,'star');
 if(victory){assert.equal(restored.game.status,'finished');assert.equal(restored.winner,restored.game.host_id);assert.ok(!restored.ships.some(s=>s.id===stagedEnemy.id));const rejected=await api('/games/'+game+'/battle-command','POST',{expectedRevision:restored.game.revision,command:{type:'fire',shipId:own.id,fire:{shots:[],planetCracker:true}}});assert.notEqual(rejected.status,200);}
 assert.deepEqual(errors,[]);console.log('PASS authenticated Planet-Cracker setup, tactical model, preview, settled shot, replay and reload');
}finally{await browser.close();}
