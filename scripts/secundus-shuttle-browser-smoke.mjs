import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('browser-screens',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900}});page.setDefaultTimeout(30000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://localhost:5173/',{waitUntil:'domcontentloaded'});
 await page.locator('#model-race-choice').selectOption('centauri');await page.locator('#vorchan-model-choice').selectOption('larisi');
 await page.getByTestId('model-3d-preview').click();await page.getByText(/Larisi.*drag to rotate.*scroll to zoom/i).waitFor({timeout:60000});await page.locator('.model-showcase-canvas canvas').waitFor({state:'visible'});
 await page.getByTestId('model-3d-preview').click();
 await page.getByLabel('Player Name').fill('SecundusSmoke'+Date.now());await page.getByLabel('Password').fill('Local-secundus-test-only-2026');
 await page.getByRole('button',{name:'Create Account'}).click();await page.getByRole('heading',{name:'Battle Lobby'}).waitFor();
 await page.getByRole('button',{name:'Create Solo Test'}).click();
 const fleet=page.locator('section.panel').filter({has:page.getByRole('heading',{name:'Fleet Selection And Deployment'})});
 await fleet.getByRole('button',{name:'Use Two-Ship Test Setup'}).click();await fleet.getByLabel('Fleet Race',{exact:true}).selectOption('centauri');
 await fleet.getByLabel('Fleet Ship List',{exact:true}).selectOption('centauri-secundus-v2-2e-sf');
 const own=fleet.locator('.fleet-columns > fieldset').first();await own.getByRole('button',{name:'Add Ship To This Fleet'}).click();await own.getByRole('button',{name:'Remove Ship 1',exact:true}).click();
 await own.getByLabel('Larisi Assault Shuttle Count').selectOption('12');assert.match(await own.innerText(),/1335 Points/);
 const saved=page.waitForResponse(r=>r.url().endsWith('/fleet-setup')&&r.request().method()==='POST');await fleet.getByRole('button',{name:'Save Fleets And Deployment'}).click();assert.equal((await saved).status(),201);
 await page.getByLabel('Battlefield View').selectOption('2d');await fleet.getByRole('button',{name:'Start Battle With Saved Fleets'}).click();await page.getByRole('heading',{name:'Tactical Battlefield'}).waitFor();
 await page.locator('.ship-status-grid button').filter({hasText:/Secundus/}).first().click();const dialog=page.getByRole('dialog');
 const complement=dialog.locator('details.small-craft-complement');assert.equal(await complement.getAttribute('open'),null);await complement.locator(':scope > summary').click();assert.equal(await complement.getAttribute('open'),'');
 await dialog.getByText('Larisi Assault Shuttles (12/12 Purchased)',{exact:true}).waitFor();await dialog.getByText(/Light Particle Gun · 1D6\+2/).waitFor();
 assert.equal(await dialog.locator('.shuttle-damage-track').count(),14);await page.screenshot({path:'browser-screens/secundus-larisi.png'});
 await dialog.getByRole('button',{name:'Close',exact:true}).click();assert.deepEqual(errors,[]);
 console.log('PASS Secundus Larisi asset WebGL preview, 12-shuttle purchase, saved battle and 14 individual SCS tracks');
}finally{await browser.close();}
