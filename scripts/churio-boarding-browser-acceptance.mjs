// Complete, deterministic boarding path on the real local Worker, with two
// authenticated browser clients. Boarding controls and contextual dice use the
// rendered UI; routine non-boarding phases use validated API commands. The
// local SQLite snapshot is read-only, for orchestration and outcome assertions.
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

const dir=await mkdtemp(join(tmpdir(),'b5w-boarding-')),queue=join(dir,'dice.json'),base='http://localhost:5174';
await mkdir('browser-screens',{recursive:true});
const server=spawn(process.execPath,['--import','./scripts/boarding-browser-dice.mjs','scripts/dev.mjs','--port','5174'],{env:{...process.env,PORT:'5174',B5W_BOARDING_DICE_FILE:queue},stdio:'inherit'});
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
 await page.waitForResponse(async r=>r.request().method()==='GET'&&r.url().endsWith('/api/games/'+id)&&r.status()===200&&(await r.json()).game.revision===d.game.revision);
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
async function smallMove(page,action){
 await page.locator('aside label').filter({hasText:'Legal Movement Action'}).locator('select').selectOption(JSON.stringify(action));
 await button(page,'Commit Movement Action','move');
}
async function queuedDice(page,d,value){
 const r=d.diceRequest;
 await fresh(page,d);
 if(!r.values){
  if(value!==undefined)await writeFile(queue,JSON.stringify(Array(r.count).fill(value-1)));
  await button(page,'Roll '+r.count+'D'+r.sides,'dice-roll');
  const rolled=await detail(page);assert.equal(rolled.diceRequest.id,r.id);
  if(value!==undefined){assert.deepEqual(rolled.diceRequest.values,Array(r.count).fill(value));await assert.rejects(access(queue));}
 }else await button(page,'Continue','dice-ok');
}
try{
 let ready=false;for(let i=0;i<40;i++){try{ready=(await fetch(base+'/api/health')).ok;if(ready)break;}catch{}await sleep(500);}assert.ok(ready,'Local Worker failed to start');
 db=new DatabaseSync('.local-dev/battle.sqlite',{readOnly:true});db.exec('PRAGMA busy_timeout=5000');
 browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const stamp=Date.now();host=await register('ChurioBoarding'+stamp);opponent=await register('BoardingDefender'+stamp);
 const created=host.waitForResponse(r=>r.url().endsWith('/api/games')&&r.request().method()==='POST');
 await host.getByRole('button',{name:'Create Battle',exact:true}).click();id=(await (await created).json()).id;
 await host.getByRole('button',{name:'Create Invitation',exact:true}).click();
 const code=await host.getByLabel('Single-Use Invitation Code').inputValue();
 await opponent.getByLabel('Invitation Code',{exact:true}).fill(code);await opponent.getByRole('button',{name:'Join Battle',exact:true}).click();
 const fleet=host.locator('section.panel').filter({has:host.getByRole('heading',{name:'Fleet Selection And Deployment'})});
 await fleet.waitFor();const own=fleet.locator('.fleet-columns > fieldset').first();
 await own.getByLabel(/Fleet Preset For/).selectOption('house-churio');
 assert.equal(await own.locator('.fleet-entry').count(),5);
 const flagship=own.locator('.fleet-entry').filter({hasText:'Varla Prido'});
 await flagship.getByText('Boarding Equipment And Marines',{exact:true}).click();
 await flagship.getByLabel('Replace Ordinary Shuttles (+10 CP Each)',{exact:true}).selectOption('2');
 await flagship.getByLabel('Additional Marine Contingents · 10 CP Each',{exact:true}).selectOption('1');
 assert.match(await flagship.innerText(),/Marine Total: 5 · Loaded In Pods: 2 · Reserve: 3/);
 assert.match(await own.innerText(),/4502 Points/);
 // Preset retains the opponent first, then appends the five Churio hulls.
 // Both are stationary, one hex apart, east-facing at the eastern board edge.
 const fields=fleet.locator('.starting-position-controls fieldset'),hexes=fleet.locator('svg.starting-map polygon');
 for(const [i,q] of [[0,19],[1,18]]){
  await fields.nth(i).getByRole('button').click();await fields.nth(i).locator('select').selectOption('1');
  await hexes.nth(q*32+10).click({force:true});
  await fields.nth(i).getByText('Starting Hex: ('+q+', 10)',{exact:true}).waitFor();
 }
 const saved=host.waitForResponse(r=>r.url().endsWith('/fleet-setup')&&r.request().method()==='POST');
 await fleet.getByRole('button',{name:'Save Fleets And Deployment'}).click();assert.equal((await saved).status(),201);
 await host.getByLabel('Battlefield View').selectOption('2d');await opponent.getByLabel('Battlefield View').selectOption('2d');
 await fleet.getByRole('button',{name:'Start Battle With Saved Fleets'}).click();
 await host.getByRole('heading',{name:'Tactical Battlefield'}).waitFor();
 // Joining uses preview mode; load the actual battle if necessary.
 const load=opponent.getByRole('button',{name:'Load Selected Battle'});
 if(await load.count())await load.click();
 await opponent.getByRole('heading',{name:'Tactical Battlefield'}).waitFor();
 let s=snapshot(),a=s.ships.find(x=>x.public_state.libraryId==='centauri-primus-varla-prido'),b=s.ships.find(x=>x.owner_id!==a.owner_id);
 const owner=a.owner_id,enemy=b.owner_id,carrierId=a.id,targetId=b.id,clients=new Map([[owner,host],[enemy,opponent]]);
 assert.equal(s.ships.length,6);assert.deepEqual([a.q,a.r,a.facing,b.q,b.r,b.facing],[18,10,1,19,10,1]);
 const podList=s.shuttles.filter(x=>x.carrierId===carrierId&&isBreachingPod(x)).sort((x,y)=>x.podSlotNumber-y.podSlotNumber);
 assert.equal(podList.length,2);assert.ok(podList.every(p=>p.stats.boxes===16&&p.stats.thrust===9&&p.craftType===CENTAURI_BREACHING_POD.id));
 const [survivor,casualty]=podList.map(p=>p.id);
 assert.equal(a.private_state.trial.marineReserve,3);
 assert.equal(s.fighterFlights.filter(f=>f.carrierId===carrierId).reduce((n,f)=>n+f.fighters.length,0),13);
 const observed=new Set(),uiDice=new Set();
 async function verifyPodModels(page,launched){
  const current=await detail(page);await fresh(page,current);
  const view=page.locator('.sectionhead select');await view.selectOption('3d');
  const canvas=page.locator('.map3d-viewport canvas');
  await page.waitForFunction(ids=>{const canvas=document.querySelector('.map3d-viewport canvas');const entries=JSON.parse(canvas?.dataset.renderedPods||'[]');return ids.every(id=>entries.some(e=>e.id===id));},launched.map(x=>x.id));
  const entries=JSON.parse(await canvas.getAttribute('data-rendered-pods')).filter(e=>launched.some(p=>p.id===e.id));
  assert.equal(entries.length,2);assert.ok(entries.every(e=>Math.abs(e.extent-9)<.001),'Pod models must retain their full normalised footprint');
  assert.ok(Math.hypot(entries[0].x-entries[1].x,entries[0].z-entries[1].z)>=16-1e-6,'Rendered pods overlap');
  assert.equal(launched[0].q,launched[1].q);assert.equal(launched[0].r,launched[1].r);
  await page.getByRole('button',{name:'Find '+launched[0].label,exact:true}).click();
  await page.waitForFunction(ids=>{const canvas=document.querySelector('.map3d-viewport canvas');const entries=JSON.parse(canvas?.dataset.renderedPods||'[]');return ids.every(id=>entries.some(e=>e.id===id));},launched.map(x=>x.id));
  await page.screenshot({path:'browser-screens/churio-two-pods-3d.png'});
  await view.selectOption('2d');observed.add('3d-pods');
 }
 let step=0;
 while((s=snapshot()).status==='active'&&step++<750){
  const actor=requiredActors(s)[0],page=clients.get(actor),d=await detail(page),phase=s.phase,turn=s.turn,view=battleView(s,actor);
  assert.ok(page&&d.needsAction,'Missing required actor');
  const p=s.shuttles.find(x=>x.id===d.movingUnitId),pods=s.shuttles.filter(x=>podList.some(original=>original.id===x.id));
  let action=defaultCommand(s,actor,view);
  try{
   if(d.diceRequest&&/Breaching Pod Marine Entry|Marine sabotage|Marine Sabotage Damage/.test(d.diceRequest.label)){
    const r=d.diceRequest,value=r.label==='Breaching Pod Marine Entry'?(r.unitId===survivor?2:9):2;
    if(!r.values)uiDice.add(r.label);
    await queuedDice(page,d,value);continue;
   }
   if(d.diceRequest){await command(page,d,action);continue;}
   if(phase==='hangar'&&actor===owner&&action.shipId===carrierId){
    const h=d.hangars[carrierId],launch=turn===1?pods.filter(x=>h.aboard.includes(x.id)):turn===8?pods.filter(x=>x.id===casualty&&h.aboard.includes(x.id)):[],
      recover=pods.filter(x=>h.recover.includes(x.id)),reload=pods.filter(x=>h.podReload.includes(x.id));
    if(launch.length||recover.length||reload.length){
     await fresh(page,d);await selectCarrier(page,carrierId);
     for(const x of launch)await podRow(page,x).getByLabel('Launch Breaching Pod',{exact:true}).check();
     for(const x of recover)await podRow(page,x).getByLabel('Recover Breaching Pod',{exact:true}).check();
     for(const x of reload)await podRow(page,x).getByLabel('Reload Breaching Pod (One Marine)',{exact:true}).check();
     await button(page,launch.length||recover.length?'Commit Hangar Operations':'Finish Hangar Operations','hangar');
     const after=snapshot();
     for(const x of launch){assert.equal(after.shuttles.find(y=>y.id===x.id).status,'deployed');observed.add(turn===1?'launch':'relaunch');}
     for(const x of recover){assert.equal(after.shuttles.find(y=>y.id===x.id).status,'aboard');observed.add('recovery-'+x.id);}
     for(const x of reload){assert.equal(after.shuttles.find(y=>y.id===x.id).marineLoaded,true);observed.add('reload');}
     if(turn===1&&launch.length===2)await verifyPodModels(page,after.shuttles.filter(x=>launch.some(p=>p.id===x.id)));
     continue;
    }
   }
   if(phase==='movement'&&p&&podList.some(x=>x.id===p.id)){
    await fresh(page,d);
    if(d.pods.movement){
     if(d.pods.movement.canDeliver){await button(page,'Deliver Marines','pod-deliver');observed.add('delivery');}
     else await button(page,'Finish Pod Operations','movement-done');
    }else if(turn===2&&p.speed===0&&!p.movement.started){await smallMove(page,{type:'speed',change:1});}
    else if(turn===3&&p.speed===1&&!p.movement.started){await smallMove(page,{type:'speed',change:-1});}
    else if((turn===5&&p.id===casualty||turn===6&&p.id===survivor)&&p.q===19&&p.speed===0&&!p.movement.started){
     await smallMove(page,{type:'speed',change:-1});
    }else if((turn===6&&p.id===casualty||turn===7&&p.id===survivor)&&p.speed===-1&&!p.movement.started){
     await smallMove(page,{type:'speed',change:1});
    }else if(p.movement.remaining){await smallMove(page,{type:'advance'});observed.add('approach-movement');}
    else await button(page,'Finish Movement','movement-done');
    continue;
   }
   if(phase==='boarding_approach'&&actor===owner&&turn===3){
    const o=d.pods.options.find(x=>x.targetId===targetId);assert.ok(o,'Expected eligible pod');
    await fresh(page,d);await button(page,'Attach '+o.podLabel+' → '+o.targetLabel+' · '+o.section+(o.needsRoll?' (D10)':' (Automatic)'),'pod-attach');
    assert.equal(snapshot().shuttles.find(x=>x.id===o.podId).podAttachment.targetId,targetId);observed.add('attach-'+o.podId);continue;
   }
   if(phase==='marine_attack'&&actor===owner){
    const mission=d.boarding.missions[0];assert.ok(mission);
    await fresh(page,d);
    if(turn===4){
     const sys=mission.systems.find(x=>x.id==='jump_aft_centre');assert.ok(sys,'Expected aft jump engine');
     await button(page,'Sabotage '+sys.label,'marine-sabotage');observed.add('sabotage');
    }else{
     assert.equal(turn,5);await button(page,'Retreat To Pod If Available','marine-stand-down');observed.add('retreat');
    }
    continue;
   }
   if(turn>=5&&!observed.has('damage-scs')){
    const damaged=s.ships.find(x=>x.id===targetId),marked=damaged.private_state.trial.condition.damage.tracks.jump_aft_centre.marked;
    assert.ok(marked>0,'Sabotage must mark real target damage');
    const hd=await detail(host);await fresh(host,hd);
    await host.locator('.ship-status-grid button').filter({hasText:damaged.label}).first().click();
    const dialog=host.getByRole('dialog');await dialog.locator('svg.live-scs-page').first().waitFor();
    assert.ok(await dialog.locator('title').filter({hasText:'Jump Engine: Destroyed Box'}).count()>0);
    await host.screenshot({path:'browser-screens/churio-boarding-sabotage.png'});
    await dialog.getByRole('button',{name:'Close',exact:true}).click();observed.add('damage-scs');
   }
   if(turn>=9&&phase==='movement'&&d.movingUnitId===targetId){
    const target=s.ships.find(x=>x.id===targetId),option=movementOptions(target,turn,s.mapPreset).find(x=>x.name==='Accelerate +1');
    assert.ok(option?.choices[0]);action={type:'move',action:option.choices[0].action,advanceAfter:1};
   }
   await command(page,d,action);
  }catch(e){throw new Error('Turn '+turn+' '+phase+' actor '+actor+' action '+JSON.stringify(action),{cause:e});}
 }
 s=snapshot();assert.equal(s.status,'finished');assert.equal(s.winner,owner);
 for(const item of ['launch','3d-pods','approach-movement','attach-'+survivor,'attach-'+casualty,'delivery','sabotage','damage-scs','retreat','recovery-'+survivor,'recovery-'+casualty,'reload','relaunch'])assert.ok(observed.has(item),'Missing '+item);
 for(const label of ['Breaching Pod Marine Entry','Marine sabotage','Marine Sabotage Damage'])assert.ok(uiDice.has(label),'Missing browser dice '+label);
 assert.equal(s.ships.find(x=>x.id===carrierId).private_state.trial.marineReserve,2);
 assert.equal(s.boardingParties.find(x=>x.podId===survivor).status,'recovered');
 assert.equal(s.shuttles.find(x=>x.id===casualty).marineLoaded,true);
 assert.deepEqual(errors,[]);
 console.log('PASS full House Churio boarding battle: browser purchase, deployment, launch, approach, two attachments, defender/attacker dice, sabotage SCS damage, retreat, casualty, recovery, reload, relaunch, recorded winner. Routine phases used authenticated API; no battle state injected.');
}catch(e){
 for(const [name,page] of [['host',host],['defender',opponent]])if(page)await page.screenshot({path:'browser-screens/churio-boarding-failure-'+name+'.png'}).catch(()=>{});
 throw e;
}finally{db?.close();await browser?.close();server.kill();await rm(dir,{recursive:true,force:true});}
