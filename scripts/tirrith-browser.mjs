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
 const game=await createPassiveBrowserBattle(page);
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
 await page.getByLabel('Battlefield View').selectOption('2d');
 const started=page.waitForResponse(r=>r.url().endsWith('/start')&&r.request().method()==='POST');
 await fleet.getByRole('button',{name:'Start Battle With Saved Fleets'}).click();
 const response=await started;assert.equal(response.status(),200,await response.text());
 await page.getByRole('heading',{name:'Tactical Battlefield'}).waitFor();
 const detail=await page.evaluate(async game=>{const r=await fetch('/api/games/'+game,{headers:{authorization:'Bearer '+sessionStorage.getItem('b5w_token')}});return r.json();},game);
 assert.equal(detail.game.status,'active');
 const stations=detail.ships.filter(s=>s.public_state.libraryId===station.shipClassId);
 assert.equal(stations.length,1);assert.deepEqual([stations[0].q,stations[0].r],[station.hex.q,station.hex.r]);
 assert.equal(detail.fixedInstallations.filter(p=>p.id===gate.id).length,1);
 await page.screenshot({path:'browser-screens/tirrith-tactical-2d.png',fullPage:true});
 await page.getByLabel('View',{exact:true}).selectOption('3d');
 const map=page.locator('.map3d-viewport');
 await map.locator('canvas').waitFor();
 await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d&&JSON.parse(d.renderedHullIds||'[]').includes('civilian-freedom-station-2258')&&Number(d.tirrithInstallationsLoaded)>=1&&Number(d.terrainPlanetCount)>=2&&JSON.parse(d.terrainPlanetAssets||'[]').length>=2;},null,{timeout:120000});
 await page.getByRole('button',{name:'Show Whole Map',exact:true}).click();
 await map.screenshot({path:'browser-screens/tirrith-tactical-3d.png'});
 console.log('TIRRITH_RENDER_DIAGNOSTICS',await map.evaluate(e=>JSON.stringify(e.dataset)));
 for(const [name,file] of [['Freedom Station','freedom-station'],['Jump Gate','jump-gate']]){
  await page.getByRole('button',{name:new RegExp('^Find '+name,'i')}).first().click();
  await map.screenshot({path:'browser-screens/tirrith-'+file+'-focused.png'});
  console.log('TIRRITH_FOCUS',name,await map.evaluate(e=>({zoom:e.dataset.cameraZoom,yaw:e.dataset.cameraYaw})));
 }
 await page.getByRole('button',{name:'Show Whole Map',exact:true}).click();
 assert.deepEqual(errors,[]);
 console.log('PASS authenticated Tirrith battle start and tactical model loading');
}finally{await browser.close();}
