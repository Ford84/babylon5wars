import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {circularTestFleet,swapTestSides} from '../shared/solo-test-deployment.mjs';
import {mkdir} from 'node:fs/promises';
await mkdir('browser-screens',{recursive:true});
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1280,height:900}});
page.setDefaultTimeout(30000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
async function api(path){return page.evaluate(async path=>{const r=await fetch('/api'+path,{headers:{authorization:'Bearer '+sessionStorage.getItem('b5w_token')}});if(!r.ok)throw Error('API '+r.status);return r.json();},path);}
const fields=x=>({ownerId:x.owner_id,catalogId:x.public_state.libraryId,q:x.q,r:x.r,facing:x.facing,speed:x.speed});
const core=x=>({ownerId:x.ownerId,catalogId:x.catalogId,q:x.q,r:x.r,facing:x.facing,speed:x.speed});
try{
 await page.goto('http://localhost:5173/',{waitUntil:'domcontentloaded'});
 await page.getByLabel('Player Name').fill('CircleSmoke'+Date.now());
 await page.getByLabel('Password').fill('Local-test-only-circle-2026-Strong');
 await page.getByRole('button',{name:'Create Account'}).click();
 await page.getByRole('heading',{name:'Battle Lobby'}).waitFor();
 const created=page.waitForResponse(r=>r.url().endsWith('/api/games')&&r.request().method()==='POST');
 await page.getByLabel('New Battle Map').selectOption('standard');
 await page.getByRole('button',{name:'Create Solo Test'}).click();const id=(await (await created).json()).id;
 const fleet=page.locator('section.panel').filter({has:page.getByRole('heading',{name:'Fleet Selection And Deployment'})});
 await fleet.getByRole('button',{name:'Reset Circular Test'}).waitFor();
 const detail=await api('/games/'+id),expected=circularTestFleet(detail.members,detail.game.map_preset);
 assert.equal(await fleet.locator('.fleet-entry').count(),expected.length);
 await page.locator('.starting-map').screenshot({path:'browser-screens/solo-circle-deployment.png'});
 await fleet.getByRole('button',{name:'Swap Test Sides'}).click();
 const saved=page.waitForResponse(r=>r.url().endsWith('/fleet-setup')&&r.request().method()==='POST');
 await fleet.getByRole('button',{name:'Save Fleets And Deployment'}).click();assert.equal((await saved).status(),201);
 const staged=await api('/games/'+id);assert.deepEqual(staged.ships.map(fields).sort((a,b)=>a.catalogId.localeCompare(b.catalogId)),swapTestSides(expected,detail.members).map(core).sort((a,b)=>a.catalogId.localeCompare(b.catalogId)));
 await page.getByLabel('Battlefield View').selectOption('2d');
 await fleet.getByRole('button',{name:'Start Battle With Saved Fleets'}).click();await page.getByRole('heading',{name:'Tactical Battlefield'}).waitFor();
 const active=await api('/games/'+id);assert.equal(active.ships.length,expected.length);assert.equal(active.game.status,'active');
 assert.deepEqual(errors,[]);console.log('PASS all playable ships, circular deployment, swap sides, saved fleets and actual battle start');
}finally{await browser.close();}
