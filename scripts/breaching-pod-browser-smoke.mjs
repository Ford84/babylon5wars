import {createPassiveBrowserBattle} from './create-ai-browser-battle.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('browser-screens',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900}});page.setDefaultTimeout(30000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://localhost:5173/',{waitUntil:'domcontentloaded'});
 await page.getByLabel('Player Name').fill('PodsSmoke'+Date.now());await page.getByLabel('Password').fill('Local-pods-test-only-2026');
 await page.getByRole('button',{name:'Create Account'}).click();await page.getByRole('heading',{name:'Battle Lobby'}).waitFor();
 await page.getByLabel('Battle Year',{exact:true}).fill('2262');
 await createPassiveBrowserBattle(page);
 const fleet=page.locator('section.panel').filter({has:page.getByRole('heading',{name:'Fleet Selection And Deployment'})});
 await fleet.getByLabel('Fleet Race',{exact:true}).selectOption('centauri');
 await fleet.getByLabel('Fleet Ship List',{exact:true}).selectOption('centauri-vorchan-v3-2e-sf');
 for(const side of [0,1])await fleet.locator('.fleet-columns > fieldset').nth(side).getByRole('button',{name:'Add Ship To This Fleet',exact:true}).click();
 await fleet.getByLabel('Fleet Race',{exact:true}).selectOption('centauri');
 await fleet.getByLabel('Fleet Ship List',{exact:true}).selectOption('centauri-secundus-v2-2e-sf');
 const own=fleet.locator('.fleet-columns > fieldset').first();await own.getByRole('button',{name:'Add Ship To This Fleet'}).click();await own.getByRole('button',{name:'Remove Ship 1',exact:true}).click();
 await own.getByText('Boarding Equipment And Marines',{exact:true}).click();
 await own.getByLabel('Replace Ordinary Shuttles (+10 CP Each)',{exact:true}).selectOption('1');
 await own.getByLabel('Use Assault Shuttle Slots',{exact:true}).selectOption('1');
 await own.getByLabel('Additional Marine Contingents · 10 CP Each',{exact:true}).selectOption('2');
 assert.match(await own.innerText(),/1085 Points/);assert.match(await own.innerText(),/Marine Total: 10 · Loaded In Pods: 2 · Reserve: 8/);
 await page.screenshot({path:'browser-screens/pod-fleet-purchase.png'});
 const saved=page.waitForResponse(r=>r.url().endsWith('/fleet-setup')&&r.request().method()==='POST');await fleet.getByRole('button',{name:'Save Fleets And Deployment'}).click();assert.equal((await saved).status(),201);
 await page.getByLabel('Battlefield View').selectOption('2d');await fleet.getByRole('button',{name:'Start Battle With Saved Fleets'}).click();await page.getByRole('heading',{name:'Tactical Battlefield'}).waitFor();
 await page.locator('.ship-status-grid button').filter({hasText:/Secundus/}).first().click();const dialog=page.getByRole('dialog');
 const complement=dialog.locator('details.small-craft-complement');assert.equal(await complement.getAttribute('open'),null);await complement.locator(':scope > summary').click();assert.equal(await complement.getAttribute('open'),'');
 await dialog.getByText('Breaching Pods And Marines (2)',{exact:true}).waitFor();await dialog.getByText('Marine Contingents In Reserve: 8',{exact:true}).first().waitFor();assert.equal(await dialog.locator('.shuttle-damage-track').count(),1);const supplement=dialog.locator('svg.boarding-scs-supplement');assert.equal(await supplement.locator('[data-pod-card]').count(),2);assert.equal(await supplement.locator('[data-pod-box]').count(),32);await supplement.getByText('Source-Verified Equipment Profiles',{exact:false}).waitFor();assert.equal(await supplement.locator('[data-marked="true"]').count(),0);await dialog.getByText(/Grey Track Marked P/).waitFor();for(const width of [1280,390]){await page.setViewportSize({width,height:844});const b=await supplement.boundingBox(),d=await dialog.boundingBox();assert.ok(b.width>0&&b.x>=d.x-2&&b.x+b.width<=d.x+d.width+2,'Boarding SCS clipped');}
 await page.screenshot({path:'browser-screens/pod-secundus-scs.png'});await dialog.getByRole('button',{name:'Close',exact:true}).click();assert.deepEqual(errors,[]);
 console.log('PASS Secundus breaching pod purchase, two replacement slot types, extra Marine reserve, authoritative saved fleet and individual pod SCS damage tracks');
}finally{await browser.close();}
