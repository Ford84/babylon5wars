import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createPassiveBrowserBattle} from './create-ai-browser-battle.mjs';
import {tirrithInstallations} from '../shared/tirrith-system.mjs';
await mkdir('browser-screens',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 page.setDefaultTimeout(60000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://localhost:5173/');
 await page.getByLabel('Player Name').fill('TirrithVisual'+Date.now());
 await page.getByLabel('Password').fill('Local-test-only-tirrith-2026-Strong');
 await page.getByRole('button',{name:'Create Account'}).click();
 await page.getByRole('heading',{name:'Battle Lobby'}).waitFor();
 await page.getByLabel('Battle Year',{exact:true}).fill('2258');
 await createPassiveBrowserBattle(page);
 const saved=page.waitForResponse(r=>r.url().endsWith('/setup')&&r.request().method()==='POST');
 await page.getByLabel('Map Size',{exact:true}).selectOption('tirrith_system');
 assert.equal((await saved).status(),200);
 const fleet=page.locator('section.panel').filter({has:page.getByRole('heading',{name:'Fleet Selection And Deployment'})});
 await fleet.getByLabel('Fleet Race',{exact:true}).selectOption('civilian');
 await fleet.getByLabel('Fleet Ship List',{exact:true}).selectOption('civilian-freedom-station-2258');
 assert.equal(await page.getByText('Freedom Station — mandatory installation',{exact:true}).count(),0);
 await fleet.locator('.fleet-columns > fieldset').nth(0).getByRole('button',{name:'Add Ship To This Fleet',exact:true}).click();
 await fleet.getByLabel('Fleet Race',{exact:true}).selectOption('centauri');
 await fleet.getByLabel('Fleet Ship List',{exact:true}).selectOption('centauri-vorchan-v3-2e-sf');
 await fleet.locator('.fleet-columns > fieldset').nth(1).getByRole('button',{name:'Add Ship To This Fleet',exact:true}).click();
 const fleetSaved=page.waitForResponse(r=>r.url().endsWith('/fleet-setup')&&r.request().method()==='POST');
 await fleet.getByRole('button',{name:'Save Fleets And Deployment'}).click();
 assert.equal((await fleetSaved).status(),201);
 const [station,gate]=tirrithInstallations();
 const dq=gate.hex.q-station.hex.q,dr=gate.hex.r-station.hex.r;
 assert.equal(Math.max(Math.abs(dq),Math.abs(dr),Math.abs(dq+dr)),116);
 await page.screenshot({path:'browser-screens/tirrith-deployment.png',fullPage:true});
 for(const path of [station.modelUrl,gate.modelUrl,'/models/terrain/tirrith_low.glb']){
  const response=await page.request.get('http://localhost:5173'+path);
  assert.equal(response.status(),200,path);
  assert.equal((await response.body()).subarray(0,4).toString(),'glTF',path);
 }
 assert.deepEqual(errors,[]);
 console.log('PASS Tirrith map selection, installation spacing and model delivery; tactical rendering not yet inspected');
}finally{await browser.close();}
