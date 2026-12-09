import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('browser-screens',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:852,height:700},deviceScaleFactor:1});
page.setDefaultTimeout(30000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
async function api(path,method='GET',body){return page.evaluate(async({path,method,body})=>{const r=await fetch('/api'+path,{method,headers:{'content-type':'application/json',authorization:'Bearer '+sessionStorage.getItem('b5w_token')},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()};},{path,method,body});}
async function command(id,command){const d=await api('/games/'+id);const r=await api('/games/'+id+'/battle-command','POST',{expectedRevision:d.data.game.revision,command});assert.equal(r.status,200,JSON.stringify(r.data));for(let i=0;i<50;i++){const now=await api('/games/'+id),request=now.data.diceRequest;if(!request)return;const reviewed=await api('/games/'+id+'/battle-command','POST',{expectedRevision:now.data.game.revision,command:{type:request.values?'dice-ok':'dice-roll',requestId:request.id}});assert.equal(reviewed.status,200,JSON.stringify(reviewed.data));}throw Error('Dice review did not settle');}
try{
 await page.goto('http://localhost:5173/',{waitUntil:'domcontentloaded'});
 await page.getByLabel('Player Name').fill('CurrentSmoke'+Date.now());
 await page.getByLabel('Password').fill('Local-test-only-current-2026-Strong');
 await page.getByRole('button',{name:'Create Account'}).click();
 await page.getByRole('heading',{name:'Battle Lobby'}).waitFor();
 const created=page.waitForResponse(r=>r.url().endsWith('/api/games')&&r.request().method()==='POST');
 await page.getByRole('button',{name:'Create Solo Test'}).click();
 const id=(await (await created).json()).id;
 const fleet=page.locator('section.panel').filter({has:page.getByRole('heading',{name:'Fleet Selection And Deployment'})});
 await fleet.getByLabel('Fleet Race',{exact:true}).selectOption('centauri');
 await fleet.getByLabel('Fleet Ship List',{exact:true}).selectOption('centauri-vorchan-v3-2e-sf');
 for(const side of [0,1])await fleet.locator('.fleet-columns > fieldset').nth(side).getByRole('button',{name:'Add Ship To This Fleet',exact:true}).click();
 await fleet.getByLabel('Map Environment').selectOption('hyperspace');
 const saved=page.waitForResponse(r=>r.url().endsWith('/fleet-setup')&&r.request().method()==='POST');
 await fleet.getByRole('button',{name:'Save Fleets And Deployment'}).click();
 assert.equal((await saved).status(),201);
 await page.getByLabel('Battlefield View').selectOption('2d');
 await fleet.getByRole('button',{name:'Start Battle With Saved Fleets'}).click();
 await page.getByRole('heading',{name:'Tactical Battlefield'}).waitFor();
 await command(id,{type:'power'});await command(id,{type:'initiative'});await command(id,{type:'ew'});await command(id,{type:'jump',open:false});
 const d=await api('/games/'+id);assert.equal(d.data.game.phase_id,'movement');const current=d.data.hyperspaceCurrent;assert.ok(current&&current.roll>=1&&current.roll<=20);
 const panel=page.locator('.hyperspace-current');
 await panel.getByRole('heading',{name:'Hyperspace Current · Turn 1'}).waitFor();
 await panel.getByRole('button',{name:'Replay Current Dice'}).waitFor();
 assert.equal(await panel.getByLabel('Current D20: '+current.roll,{exact:true}).count(),1);
 if(current.shiftRoll!==null)assert.equal(await panel.getByLabel('Direction D20: '+current.shiftRoll,{exact:true}).count(),1);
 await panel.screenshot({path:'browser-screens/hyperspace-current.png'});
 await panel.getByRole('button',{name:'Replay Current Dice'}).click();
 await panel.getByRole('button',{name:'Replay Current Dice'}).waitFor();
 assert.deepEqual((await api('/games/'+id)).data.hyperspaceCurrent,current);
 const events=await api('/games/'+id+'/events');assert.equal(events.data.filter(e=>e.event_type==='hyperspace_current').length,1);
 assert.deepEqual(errors,[]);
 console.log('PASS live shared current, animated saved roll, optional shift die, replay without reroll, journal persistence');
}finally{await browser.close();}
