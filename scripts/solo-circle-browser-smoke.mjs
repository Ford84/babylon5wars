import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {defaultFleetPosition} from '../shared/fleet-setup.mjs';
import {mkdir} from 'node:fs/promises';
await mkdir('browser-screens',{recursive:true});
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1280,height:900}});
page.setDefaultTimeout(30000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
async function api(path){return page.evaluate(async path=>{const r=await fetch('/api'+path,{headers:{authorization:'Bearer '+sessionStorage.getItem('b5w_token')}});if(!r.ok)throw Error('API '+r.status);return r.json();},path);}
const fields=x=>({ownerId:x.owner_id,catalogId:x.public_state.libraryId,q:x.q,r:x.r,facing:x.facing,speed:x.speed});
try{
 await page.goto('http://localhost:5173/',{waitUntil:'domcontentloaded'});
 await page.getByLabel('Player Name').fill('ManualFleetSmoke'+Date.now());
 await page.getByLabel('Password').fill('Local-test-only-fleet-2026-Strong');
 await page.getByRole('button',{name:'Create Account'}).click();
 await page.getByRole('heading',{name:'Battle Lobby'}).waitFor();
 const created=page.waitForResponse(r=>r.url().endsWith('/api/games')&&r.request().method()==='POST');
 assert.equal(await page.getByLabel('New Battle Map',{exact:true}).count(),0);
 await page.getByRole('button',{name:'Create Solo Test'}).click();const id=(await (await created).json()).id;
 await page.getByLabel('Map Size',{exact:true}).waitFor();
 assert.equal(await page.getByLabel('Map Size',{exact:true}).inputValue(),'standard-rect');
 const mapSaved=page.waitForResponse(r=>r.url().endsWith('/setup')&&r.request().method()==='POST');
 await page.getByLabel('Map Size',{exact:true}).selectOption('standard');
 assert.equal((await mapSaved).status(),200);
 // Wait for the server-confirmed setup revision before interacting with the remounted fleet form.
 await page.waitForFunction(()=>{const map=document.querySelector('select[aria-label="Map Size"]');return map?.value==='standard'&&!map.disabled;});

 const fleet=page.locator('section.panel').filter({has:page.getByRole('heading',{name:'Fleet Selection And Deployment'})});
 await fleet.getByLabel('Fleet Ship List',{exact:true}).waitFor();
 const detail=await api('/games/'+id);
 assert.equal(detail.ships.length,0);
 assert.equal(await fleet.locator('.fleet-entry').count(),0);
 assert.equal(await fleet.getByRole('heading',{name:'Solo Test Presets'}).count(),0);
 assert.equal(await fleet.getByRole('button',{name:'Reset Circular Test'}).count(),0);
 assert.equal(await fleet.getByRole('button',{name:'Use Two-Ship Test Setup'}).count(),0);
 const save=fleet.getByRole('button',{name:'Save Fleets And Deployment'});
 const start=fleet.getByRole('button',{name:'Start Battle With Saved Fleets'});
 assert.ok(await save.isDisabled());assert.ok(await start.isDisabled());
 await fleet.getByLabel('Fleet Race',{exact:true}).selectOption('centauri');
 const ids=['centauri-vorchan-v3-2e-sf','centauri-primus-v3-2e-sf'];
 const expected=[];
 for(const [side,catalogId] of ids.entries()){
  await fleet.getByLabel('Fleet Ship List',{exact:true}).selectOption(catalogId);
  await fleet.locator('.fleet-columns > fieldset').nth(side).getByRole('button',{name:'Add Ship To This Fleet',exact:true}).click();
  expected.push({ownerId:detail.members[side].user_id,catalogId,...defaultFleetPosition(side,0,detail.game.map_preset,'free')});
  assert.equal(await fleet.locator('.fleet-entry').count(),side+1);
  if(side===0)assert.ok(await save.isDisabled());
 }
 assert.ok(await start.isDisabled());
 await page.getByRole('img',{name:/^Starting position map,/}).screenshot({path:'browser-screens/solo-manual-deployment.png'});
 const saved=page.waitForResponse(r=>r.url().endsWith('/fleet-setup')&&r.request().method()==='POST');
 await fleet.getByRole('button',{name:'Save Fleets And Deployment'}).click();assert.equal((await saved).status(),201);
 const staged=await api('/games/'+id);assert.deepEqual(staged.ships.map(fields).sort((a,b)=>a.catalogId.localeCompare(b.catalogId)),expected.sort((a,b)=>a.catalogId.localeCompare(b.catalogId)));
 await page.getByLabel('Battlefield View').selectOption('2d');
 await fleet.getByRole('button',{name:'Start Battle With Saved Fleets'}).click();await page.getByRole('heading',{name:'Tactical Battlefield'}).waitFor();
 const active=await api('/games/'+id);assert.equal(active.ships.length,expected.length);assert.equal(active.game.status,'active');
 assert.deepEqual(errors,[]);console.log('PASS empty solo fleets, manual purchases on both sides, saved fleets and actual battle start');
}finally{await browser.close();}
