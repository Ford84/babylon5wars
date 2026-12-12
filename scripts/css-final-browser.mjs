// Local-only acceptance, using two independent authenticated browser contexts.
// The CSS hull is a synthetic research fixture, never enabled in the catalogue.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {DatabaseSync} from 'node:sqlite';
import {mkdir,writeFile} from 'node:fs/promises';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {createBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {initialiseChameleon,revealChameleon} from '../shared/chameleon-sensors.mjs';
import {cssResearchPersistenceStatements} from '../worker/chameleon-persistence.mjs';
import {hullAssets} from '../shared/ship-assets.mjs';
const origin='http://127.0.0.1:5173',dir='browser-screens/css-final';
const fake=hullProfile('centauri-vorchan-v3-2e-sf'),real=hullProfile('centauri-centurion-v2-2e-sf');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const contexts=await Promise.all([browser.newContext({viewport:{width:1280,height:900}}),browser.newContext({viewport:{width:1280,height:900}})]);
const [host,guest]=await Promise.all(contexts.map(c=>c.newPage()));
const errors=[],results=[];for(const p of [host,guest]){p.setDefaultTimeout(45000);p.on('pageerror',e=>errors.push(e.message));}
const heading=(p,name)=>p.getByRole('heading',{name,exact:true});
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const uid=Date.now().toString(36),title='Blind Fleet '+uid,fixtureTitle='CSS Research '+uid,password='Local-only-test-password-2026';
let h,g,gameId,fixtureId,sqlite;
async function check(name,fn){try{await fn();results.push({name,passed:true});console.log('PASS '+name);}catch(e){results.push({name,passed:false,error:String(e)});console.error('FAIL '+name,e);throw e;}finally{await writeFile(dir+'/results.json',JSON.stringify(results,null,2));}}
async function api(p,path,{body,status=200,method=body===undefined?'GET':'POST'}={}){
 const token=await p.evaluate(()=>sessionStorage.getItem('b5w_token'));
 const r=await p.request.fetch(origin+'/api'+path,{method,headers:{authorization:'Bearer '+token},...(body!==undefined?{data:body}:{})});
 const data=await r.json();assert.equal(r.status(),status,path+': '+JSON.stringify(data));return data;
}
async function login(p,name){
 await p.goto(origin);await p.getByLabel('Player Name').fill(name);await p.getByLabel('Password').fill(password);await button(p,'Create Account').click();await heading(p,'Battle Lobby').waitFor();
 return api(p,'/me');
}
async function open(p,name){
 const row=p.locator('.battle-lobby-open').filter({hasText:name});await row.click();await button(p,'Load Selected Battle').waitFor();await button(p,'Load Selected Battle').click();
}
async function choose(p,id){
 await p.getByLabel('Fleet Race').selectOption('centauri');
 await p.getByLabel('Fleet Ship List').selectOption(id);
 await button(p,'Add Ship To This Fleet').click();
}
async function save(p){
 const pending=p.waitForResponse(r=>r.url().endsWith('/private-fleet')&&r.request().method()==='POST');
 await button(p,'Save My Fleet Privately').click();const response=await pending;assert.equal(response.status(),201,await response.text());
}
function txPersist(state,revision,stored,events){
 const db={prepare(sql){const statement=sqlite.prepare(sql);return {bind(...args){return ()=>statement.run(...args);}};}};
 const steps=cssResearchPersistenceStatements(db,{gameId:fixtureId,state,revision,stored,events,actorId:g.id});
 sqlite.exec('BEGIN');try{steps.forEach(fn=>fn());sqlite.exec('COMMIT');}catch(e){sqlite.exec('ROLLBACK');throw e;}
}
function markedDamage(hull){
 const d=newCondition(hull.id).damage;const track=hull.scs.systems.find(s=>s.verified&&s.boxes>=3&&d.tracks[s.id]);d.tracks[track.id].marked=3;return d;
}
async function sheet(p,side,expected,marks){
 const item=p.locator('.ship-status-grid button').filter({hasText:side});
 // Exactly one ship per fleet in the fixture.
 assert.equal(await item.count(),1);await item.click();
 const dialog=p.getByRole('dialog'),svg=dialog.locator('svg.live-scs-page');
 await svg.waitFor();assert.match(await dialog.locator('h2').innerText(),new RegExp(expected.name,'i'));
 await svg.locator('g.scs-font-artwork').waitFor({state:'attached'});
 assert.equal(await svg.locator('g > rect[fill="#df1538"]').count(),marks);
 await p.screenshot({path:dir+'/'+(p===host?'host':'guest')+'-'+expected.id+'-'+marks+'.png'});
 await dialog.getByRole('button',{name:'Close',exact:true}).click();
}
async function rendered(p,expected,absent=null){
 await p.waitForFunction(({expected,absent})=>{const el=document.querySelector('.map3d-viewport');const ids=JSON.parse(el?.dataset.renderedHullIds||'[]');return ids.includes(expected)&&(!absent||!ids.includes(absent));},{expected,absent},{timeout:90000});
}
try{
 await check('Two independent authenticated players',async()=>{
  [h,g]=await Promise.all([login(host,'CSS Host '+uid),login(guest,'CSS Guest '+uid)]);assert.notEqual(h.id,g.id);
 });
 await check('Private fleet selection, concealment, and ordinary start through UI',async()=>{
  await host.getByLabel('Battle Name').fill(title);assert.equal(await host.getByLabel('New Battle Map',{exact:true}).count(),0);
  const created=host.waitForResponse(r=>r.url().endsWith('/api/games')&&r.request().method()==='POST');await button(host,'Create Private Fleet Battle').click();const response=await created;assert.equal(response.status(),201);gameId=(await response.json()).id;
 await host.getByLabel('Map Size',{exact:true}).waitFor();
 assert.equal(await host.getByLabel('Map Size',{exact:true}).inputValue(),'standard-rect');
 const mapSaved=host.waitForResponse(r=>r.url().endsWith('/setup')&&r.request().method()==='POST');
 await host.getByLabel('Map Size',{exact:true}).selectOption('standard');
 assert.equal((await mapSaved).status(),200);
 // Wait for the server-confirmed setup revision before interacting with the remounted fleet form.
 await host.waitForFunction(()=>{const map=document.querySelector('select[aria-label="Map Size"]');return map?.value==='standard'&&!map.disabled;});

  await button(host,'Create Invitation').click();const invitation=host.getByLabel('Single-Use Invitation Code');await invitation.waitFor();
  await guest.getByLabel('Invitation Code').fill(await invitation.inputValue());await button(guest,'Join Battle').click();await button(guest,'Load Selected Battle').waitFor();await button(guest,'Load Selected Battle').click();
  await Promise.all([heading(host,'Your Private Fleet').waitFor(),heading(guest,'Your Private Fleet').waitFor()]);
  // Begin the guest draft before the other player saves. Its controls and
  // unsaved purchases must survive the opposing player's revision update.
  await choose(guest,real.id);
  await choose(host,fake.id);await save(host);
  const unseen=await api(guest,'/games/'+gameId);assert.equal(unseen.ships.length,0);assert.ok(!JSON.stringify(unseen).includes(fake.id));
  assert.equal(await button(host,'Start Battle With Saved Fleets').isDisabled(),true);
  await guest.getByRole('region',{name:'Battle Information'}).getByText('CSS Host '+uid+' · Fleet Saved Privately',{exact:true}).waitFor();
  assert.equal(await guest.locator('.fleet-entry').count(),1,'Opposing save discarded guest draft');
  assert.match(await guest.locator('.fleet-entry').innerText(),/Centurion/i);
  await save(guest);
  const own=await api(host,'/games/'+gameId);assert.equal(own.ships.length,1);assert.equal(own.ships[0].public_state.libraryId,fake.id);assert.ok(!JSON.stringify(own).includes(real.id));
  await host.screenshot({path:dir+'/host-private-fleet.png'});await guest.screenshot({path:dir+'/guest-private-fleet.png'});
  await button(host,'Start Battle With Saved Fleets').click();await Promise.all([heading(host,'Tactical Battlefield').waitFor(),heading(guest,'Tactical Battlefield').waitFor()]);
  assert.equal((await api(guest,'/games/'+gameId)).ships.length,2);
 });
 await check('Persist isolated CSS research snapshot via actual SQLite transaction',async()=>{
  const created=await api(host,'/games',{body:{title:fixtureTitle,mapPreset:'standard',privateFleets:true},status:201});fixtureId=created.id;
  const invite=await api(host,'/games/'+fixtureId+'/invite',{body:{}});await api(guest,'/invitations/redeem',{body:{token:invite.token}});
  const mk=(id,owner,hull,q,facing)=>({id,owner_id:owner,label:hull.name,q,r:10,facing,speed:0,public_state:{libraryId:hull.id},private_state:{trial:{libraryId:hull.id,condition:newCondition(hull.id)}}});
  const ships=[mk('fixture-host-'+uid,h.id,fake,3,0),mk('fixture-guest-'+uid,g.id,real,15,3)];
  const t=ships[1].private_state.trial,twin={...real,elint:true,chameleonSensors:{sensorSystemId:real.scs.systems.find(s=>s.kind==='sensor').id}};
  t.condition.damage=markedDamage(real);t.chameleon={...initialiseChameleon(twin,fake,newCondition(fake.id).damage),combatJournal:[{turn:1,attack:{hit:true},marker:'PRIVATE-CSS-'+uid}]};
  const s={turn:1,phase:'movement',status:'active',mapPreset:'standard',mapEnvironment:'normal-space',ships,journal:[],diceTransaction:{secret:'PRIVATE-TAPE-'+uid},attacks:[]};
  sqlite=new DatabaseSync('.local-dev/battle.sqlite');sqlite.exec('PRAGMA busy_timeout=5000');
  for(const u of ships)sqlite.prepare('INSERT INTO ships(id,game_id,owner_id,label,q,r,facing,speed,public_state_json,private_state_json) VALUES(?,?,?,?,?,?,?,?,?,?)').run(u.id,fixtureId,u.owner_id,u.label,u.q,u.r,u.facing,u.speed,'{}','{}');
  txPersist(s,1,null,[{type:'power_committed',turn:1,phase:'power',secret:'PRIVATE-TAPE-'+uid}]);
  const mirror=sqlite.prepare('SELECT label,public_state_json,private_state_json FROM ships WHERE game_id=?').all(fixtureId);assert.ok(!JSON.stringify(mirror).includes(real.id));assert.ok(mirror.every(x=>x.private_state_json==='{}'));
 });
 await check('Authenticated owner/opponent projections, actual models and independent SCS marks',async()=>{
  await Promise.all([button(host,'Battle Lobby').click(),button(guest,'Battle Lobby').click()]);
  await Promise.all([open(host,fixtureTitle),open(guest,fixtureTitle)]);await Promise.all([heading(host,'Restricted Battlefield Inspection').waitFor(),heading(guest,'Restricted Battlefield Inspection').waitFor()]);
  const enemy=await api(host,'/games/'+fixtureId),owner=await api(guest,'/games/'+fixtureId);
  assert.equal(enemy.ships[1].public_state.libraryId,fake.id);assert.equal(owner.ships[1].public_state.libraryId,real.id);assert.ok(!JSON.stringify(enemy).includes(real.id));assert.ok(!JSON.stringify(enemy).includes('PRIVATE-CSS-'));assert.ok(!JSON.stringify(owner).includes('PRIVATE-TAPE-'));
  assert.deepEqual(await api(host,'/games/'+fixtureId+'/export'),enemy);
  assert.deepEqual(await api(host,'/games/'+fixtureId+'/events'),[]);
  await api(host,'/games/'+fixtureId+'/ship-image',{status:409});
  await api(guest,'/games/'+fixtureId+'/battle-command',{body:{expectedRevision:1,command:{type:'power'}},status:409});
  await Promise.all([rendered(host,fake.id,real.id),rendered(guest,real.id)]);
  await sheet(host,'Opposing Fleet',fake,0);await sheet(guest,'Your Fleet',real,3);
 });
 await check('Revelation updates opponent model and SCS on next authenticated sync',async()=>{
  const stored=sqlite.prepare('SELECT revision,state_json FROM battle_states WHERE game_id=?').get(fixtureId),state=JSON.parse(stored.state_json),t=state.ships[1].private_state.trial;
  t.chameleon=revealChameleon(t.chameleon,'proximity',1);
  txPersist(state,2,stored,[{type:'chameleon_revealed',turn:1,phase:'movement',shipId:state.ships[1].id}]);
  await rendered(host,real.id);await sheet(host,'Opposing Fleet',real,3);
  const view=await api(host,'/games/'+fixtureId);assert.equal(view.ships[1].public_state.libraryId,real.id);assert.ok(!JSON.stringify(view).includes('PRIVATE-CSS-'));
  assert.equal((await api(host,'/games/'+fixtureId+'/events'))[0].event_type,'chameleon_revealed');
 });
 await check('Interactive private snapshot uses ordinary battlefield, power controls and live observer SCS',async()=>{
  const stored=sqlite.prepare('SELECT revision,state_json FROM battle_states WHERE game_id=?').get(fixtureId);
  const old=JSON.parse(stored.state_json),members=[{user_id:h.id,role:'host'},{user_id:g.id,role:'player'}];
  const rows=old.ships.map((u,i)=>{const hull=i?real:fake;return {id:u.id,game_id:fixtureId,owner_id:u.owner_id,label:hull.name,q:u.q,r:u.r,facing:u.facing,speed:0,private_state:{trial:{...newVorchanTrialState(u.id,u.owner_id,u.q,u.r,u.facing),libraryId:hull.id,shipDataRevision:hull.dataRevision}}};});
  const state=createBattle(rows,members,'standard',{combatFlow:'automatic'});
  const t=state.ships[1].private_state.trial,twin={...real,elint:true,chameleonSensors:{sensorSystemId:real.scs.systems.find(s=>s.kind==='sensor').id}};
  t.chameleon=initialiseChameleon(twin,fake,newCondition(fake.id).damage);
  state.cssInteractiveResearch=1;
  txPersist(state,stored.revision+1,stored,[]);
  await Promise.all([heading(host,'Tactical Battlefield').waitFor(),heading(guest,'Tactical Battlefield').waitFor()]);
  const enemy=await api(host,'/games/'+fixtureId),owner=await api(guest,'/games/'+fixtureId);
  assert.equal(enemy.automated,true);assert.equal(enemy.cssPreview,undefined);
  assert.equal(enemy.phase.id,'power');assert.equal(owner.phase.id,enemy.phase.id);
  assert.ok(!JSON.stringify(enemy).includes(real.id));
  assert.equal(owner.ships[1].private_state.apparentShip.public_state.libraryId,fake.id);
  assert.equal(await host.getByRole('button',{name:/Open Private Apparent SCS/}).count(),0);
  await guest.getByRole('button',{name:/Open Private Apparent SCS/}).click();
  const dialog=guest.getByRole('dialog');await dialog.waitFor();
  assert.match(await dialog.locator('h2').innerText(),new RegExp(fake.name,'i'));
  await dialog.getByRole('button',{name:'Close',exact:true}).click();
  await Promise.all([rendered(host,fake.id,real.id),rendered(guest,real.id)]);
  await sheet(host,'Opposing Fleet',fake,0);
  const hostCommit=host.waitForResponse(r=>r.url().endsWith('/battle-command')&&r.request().method()==='POST');
  await button(host,'Commit Power').click();
  const hc=await hostCommit;assert.equal(hc.status(),200,await hc.text());
  const hostRevision=(await hc.json()).revision;
  await heading(host,'Orders Locked').waitFor();
  // The ordinary client submits an optimistic revision; wait for the guest's
  // polling response to contain the host commit before sending its own.
  await guest.waitForResponse(async r=>{if(!r.url().includes('/api/games/'+fixtureId)||r.request().method()!=='GET'||r.status()!==200)return false;try{const data=await r.json();return data.game?.revision===hostRevision||data.unchanged&&data.revision===hostRevision;}catch{return false;}});
  const guestCommit=guest.waitForResponse(r=>r.url().endsWith('/battle-command')&&r.request().method()==='POST');
  await button(guest,'Commit Power').click();
  const gc=await guestCommit;assert.equal(gc.status(),200,await gc.text());
  await button(host,'Roll Initiative').waitFor();await button(guest,'Roll Initiative').waitFor();
  const next=await api(host,'/games/'+fixtureId);
  assert.equal(next.game.phase_id,'initiative');assert.ok(!JSON.stringify(next).includes(real.id));
  assert.deepEqual(await api(host,'/games/'+fixtureId+'/export'),next);
  await host.locator('.ship-status-grid button').filter({hasText:'Opposing Fleet'}).click();
  const openSheet=host.getByRole('dialog');await openSheet.waitFor();
  assert.match(await openSheet.locator('h2').innerText(),new RegExp(fake.name,'i'));
  const latest=sqlite.prepare('SELECT revision,state_json FROM battle_states WHERE game_id=?').get(fixtureId),revealed=JSON.parse(latest.state_json);
  const actual= revealed.ships[1].private_state.trial;
  actual.condition.damage=markedDamage(real);actual.chameleon=revealChameleon(actual.chameleon,'proximity',revealed.turn);
  txPersist(revealed,latest.revision+1,latest,[{type:'chameleon_revealed',turn:revealed.turn,phase:revealed.phase,shipId:revealed.ships[1].id}]);
  await openSheet.locator('h2').filter({hasText:real.name}).waitFor();
  await openSheet.locator('svg.live-scs-page g.scs-font-artwork').waitFor({state:'attached'});
  assert.equal(await openSheet.locator('svg.live-scs-page g > rect[fill="#df1538"]').count(),3);
  await rendered(host,real.id);await openSheet.getByRole('button',{name:'Close',exact:true}).click();
 });

 await check('Registered Dargan private purchase, owner programming, production start and real revelation',async()=>{
  const actual=hullProfile('centauri-dargan-v2-2e-sf');assert.equal(actual.selectable,true);
  const releaseTitle='Dargan Release '+uid,created=await api(host,'/games',{body:{title:releaseTitle,mapPreset:'standard',privateFleets:true},status:201}),battle=created.id;
  const invite=await api(host,'/games/'+battle+'/invite',{body:{}});await api(guest,'/invitations/redeem',{body:{token:invite.token}});
  const get=p=>api(p,'/games/'+battle),entry=(ownerId,catalogId,q,r,facing)=>({ownerId,catalogId,q,r,facing,speed:0,fighterFlights:{}});
  const purchase=async(p,x)=>api(p,'/games/'+battle+'/private-fleet',{body:{expectedRevision:(await get(p)).game.revision,entries:[x]},status:201});
  await purchase(host,entry(h.id,fake.id,3,14,0));await purchase(guest,entry(g.id,actual.id,9,8,3));
  const concealed=await get(host),own=await get(guest);assert.equal(concealed.ships.length,1);assert.ok(!JSON.stringify(concealed).includes(actual.id));
  assert.equal(own.cssProgramming.length,1);const order=own.cssProgramming[0];
  await api(host,'/games/'+battle+'/css-programming',{body:{expectedRevision:concealed.game.revision,shipId:order.shipId,disguiseHullId:fake.id,preferences:[]},status:400});
  await api(host,'/games/'+battle+'/start',{body:{expectedRevision:concealed.game.revision,fighterCriticals:false,fighterRepair:false},status:400});
  await Promise.all([button(host,'Battle Lobby').click(),button(guest,'Battle Lobby').click()]);
  await Promise.all([open(host,releaseTitle),open(guest,releaseTitle)]);
  await heading(guest,'Private Fleet Programming').waitFor();
  await guest.getByLabel('Apparent vessel for '+order.name).selectOption(fake.id);
  const programmed=guest.waitForResponse(r=>r.url().endsWith('/css-programming')&&r.request().method()==='POST');await button(guest,'Save Private Programme').click();assert.equal((await programmed).status(),200);
  const staged=await get(host);assert.ok(!JSON.stringify(staged).includes(actual.id));assert.equal(staged.cssProgramming.length,0);
  await api(host,'/games/'+battle+'/start',{body:{expectedRevision:staged.game.revision,fighterCriticals:false,fighterRepair:false}});
  await Promise.all([heading(host,'Tactical Battlefield').waitFor(),heading(guest,'Tactical Battlefield').waitFor()]);
  const enemy=await get(host),owner=await get(guest);
  assert.equal(enemy.ships.find(x=>x.id===order.shipId).public_state.libraryId,fake.id);
  assert.equal(owner.ships.find(x=>x.id===order.shipId).private_state.trial.libraryId,actual.id);
  assert.ok(!JSON.stringify(enemy).includes(actual.id));assert.deepEqual(await api(host,'/games/'+battle+'/export'),enemy);
  await sheet(host,'Opposing Fleet',fake,0);await sheet(guest,'Your Fleet',actual,0);
  const send=async(p,v,command)=>api(p,'/games/'+battle+'/battle-command',{body:{expectedRevision:v.game.revision,command}});
  let turn=1,steps=0,shots=0;
  for(;turn===1&&steps<100;steps++){
   const [a,b]=await Promise.all([get(host),get(guest)]);
   assert.equal(a.game.revision,b.game.revision);assert.equal(a.game.phase_id,b.game.phase_id);assert.ok(!JSON.stringify(a).includes(actual.id));
   const p=a.needsAction?host:guest,v=p===host?a:b;assert.ok(v.needsAction);
   const ship=v.ships.find(x=>x.owner_id===(p===host?h.id:g.id));let cmd;
   if(v.privatePhase)cmd={type:'private-phase-complete',taskId:v.privatePhase.id,value:v.privatePhase.choices[0]};
   else if(v.damageChoice)cmd={type:'damage-choice',attackId:v.damageChoice.attackId,value:v.damageChoice.choices[0]};
   else switch(v.game.phase_id){
    case 'power':cmd={type:'power',shipId:ship.id};break;
    case 'initiative':cmd={type:'initiative',unitId:ship.id};break;
    case 'ew_commit':cmd={type:'ew',shipId:ship.id,offensive:p===host?{[order.shipId]:8}:{}};break;
    case 'jump_formation':cmd={type:'jump',shipId:ship.id,open:false};break;
    case 'movement':cmd={type:'movement-done'};break;
    case 'fire_commit':{const fire=p===host?[{shipId:ship.id,targetId:order.shipId,mountId:'twin_nose_port',gun:1,role:'offensive',mode:'Standard',order:1}]:[];shots+=fire.length;cmd={type:'fire',shipId:ship.id,fire:{shots:fire}};break;}
    case 'fire_resolution':{const d=v.privateDefence;cmd={type:'defence',assignments:[],directions:Object.fromEntries(d.directions.map(x=>[x.id,x.choices[0]])),shieldChoices:Object.fromEntries(d.shieldChoices.map(x=>[x.id,x.choices[0].id]))};break;}
    case 'vortex_closure':cmd={type:'vortex',shipId:ship.id,maintain:false};break;
    case 'hangar':cmd={type:'hangar',shipId:ship.id};break;
    default:assert.fail('Unexpected live Dargan phase '+v.game.phase_id);
   }
   const result=await send(p,v,cmd);turn=result.turn;
  }
  assert.equal(turn,2);assert.equal(shots,1);assert.ok(steps<100);
  const nextOwner=await get(guest),nextEnemy=await get(host),privateTrial=nextOwner.ships.find(x=>x.id===order.shipId).private_state.trial;
  const marked=d=>Object.values(d.tracks).reduce((n,t)=>n+t.marked,0);
  const actualMarks=marked(privateTrial.condition.damage),apparentMarks=marked(privateTrial.chameleon.apparentDamage);
  assert.equal(marked(nextEnemy.ships.find(x=>x.id===order.shipId).public_state.damage),apparentMarks);
  assert.ok((await api(host,'/games/'+battle+'/events')).some(e=>e.event_type==='css_public_fire'));
  // Genuine command through Worker, not a SQL-injected reveal.
  await send(guest,nextOwner,{type:'power',shipId:order.shipId,deactivated:['sensors']});
  const revealed=await get(host);assert.equal(revealed.ships.find(x=>x.id===order.shipId).public_state.libraryId,actual.id);
  assert.equal(revealed.ships.find(x=>x.id===order.shipId).private_state,undefined);
  assert.ok((await api(host,'/games/'+battle+'/events')).some(e=>e.event_type==='chameleon_revealed'));
  await host.waitForFunction(id=>document.querySelector('.ship-status-grid')?.textContent?.includes('Dargan'),actual.id);
  await sheet(host,'Opposing Fleet',actual,actualMarks);
 });
 assert.deepEqual(errors,[],'Browser page errors');
 console.log('PASS synthetic privacy and registered Dargan private start/reveal acceptance');
}catch(e){for(const [i,p] of [host,guest].entries())await p.screenshot({path:dir+'/failure-'+i+'.png'}).catch(()=>{});throw e;}
finally{sqlite?.close();await browser.close();}
