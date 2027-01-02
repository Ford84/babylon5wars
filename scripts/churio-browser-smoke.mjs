import {createPassiveBrowserBattle} from './create-ai-browser-battle.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('browser-screens',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900}});
page.setDefaultTimeout(30000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
async function api(path){return page.evaluate(async path=>{const r=await fetch('/api'+path,{headers:{authorization:'Bearer '+sessionStorage.getItem('b5w_token')}});if(!r.ok)throw Error('API '+r.status);return r.json();},path);}
try{
 await page.goto('http://localhost:5173/',{waitUntil:'domcontentloaded'});
 await page.locator('#model-race-choice').selectOption('centauri');
 assert.ok(!(await page.locator('#vorchan-model-choice').innerText()).includes('Shared Hull'));
 await page.getByLabel('Player Name').fill('ChurioSmoke'+Date.now());
 await page.getByLabel('Password').fill('Local-test-only-churio-2026-Strong');
 await page.getByRole('button',{name:'Create Account'}).click();
 await page.getByRole('heading',{name:'Battle Lobby'}).waitFor();
 const id=await createPassiveBrowserBattle(page);
 const fleet=page.locator('section.panel').filter({has:page.getByRole('heading',{name:'Fleet Selection And Deployment'})});
 await fleet.getByLabel('Fleet Race',{exact:true}).selectOption('centauri');
 await fleet.getByLabel('Fleet Ship List',{exact:true}).selectOption('centauri-vorchan-v3-2e-sf');
 for(const side of [0,1])await fleet.locator('.fleet-columns > fieldset').nth(side).getByRole('button',{name:'Add Ship To This Fleet',exact:true}).click();
 const own=fleet.locator('.fleet-columns > fieldset').first(),enemy=fleet.locator('.fleet-columns > fieldset').last();
 const stableEntry=text=>text.replace(/(Warship|Remove Ship) \d+/g,'$1');
 const before=stableEntry(await enemy.locator('.fleet-entry').innerText());
 await own.getByLabel(/Fleet Preset For/).selectOption('house-churio');
 assert.equal(await own.locator('.fleet-entry').count(),7);assert.equal(stableEntry(await enemy.locator('.fleet-entry').innerText()),before);
 assert.match(await own.innerText(),/5442 Points/);assert.match(await own.innerText(),/13 Sentri/);
 for(const name of ['Varla Prido','Harlock','Havelock','Coalarlis','Vacelini','Garaele',"Eperre'lea"])assert.ok((await own.innerText()).includes(name),'Missing vessel '+name);
 await enemy.locator('option[value="house-churio"][disabled]').waitFor({state:'attached'});
 assert.equal(await enemy.locator('option[value="house-churio"]').evaluate(option=>option.disabled),true);
 await page.screenshot({path:'browser-screens/churio-fleet.png'});
 const saved=page.waitForResponse(r=>r.url().endsWith('/fleet-setup')&&r.request().method()==='POST');
 await fleet.getByRole('button',{name:'Save Fleets And Deployment'}).click();assert.equal((await saved).status(),201);
 await page.getByLabel('Battlefield View').selectOption('2d');
 await fleet.getByRole('button',{name:'Start Battle With Saved Fleets'}).click();
 await page.getByRole('heading',{name:'Tactical Battlefield'}).waitFor();
 const active=await api('/games/'+id);assert.equal(active.game.status,'active');assert.equal(active.ships.length,8);
 await page.getByText('Power Accounting',{exact:true}).waitFor();
 assert.match(await page.locator('details').filter({has:page.getByText('Power Accounting',{exact:true})}).innerText(),/Printed Surplus.*Crew Bonus/s);
 const log=await api('/games/'+id+'/events');assert.ok(log.length>0);
 const prior=await api('/games/'+id+'/events?before='+encodeURIComponent(log[0].id));
 assert.deepEqual(prior.slice(0,Math.max(0,log.length-1)).map(e=>e.id),log.slice(1).map(e=>e.id));
 const none=await api('/games/'+id+'/events?before=unknown-cursor');assert.deepEqual(none,[]);
 for(const [name,initiative,sensors,recharge,vessel] of [['Varla Prido',4,11,13,'Varla Prido'],['Mograth (Confederation Refit)',13,9,16,'Coalarlis']]){
  const card=page.locator('.ship-status-grid button').filter({hasText:vessel}).first();
  const group=page.locator('details.fleet-summary-group').filter({has:card}).first();
  if(await group.count()&&!(await group.evaluate(el=>el.open)))await group.locator('summary').click();
  await card.click();
  const dialog=page.getByRole('dialog'),sheet=dialog.locator('svg.live-scs-page');
  await sheet.locator('g.scs-font-artwork #churio-refit').waitFor({state:'attached'});
  assert.equal(await sheet.getAttribute('viewBox'),'0 0 612 792');
  const artwork=sheet.locator('g.scs-font-artwork');
  const heading=artwork.locator('text[font-family="Badloc ICG"]').filter({hasText:name}).first();
  assert.equal(await heading.count(),1,'Refit title should use original Badloc artwork font');
  assert.ok(await heading.evaluate(e=>{const b=e.getBBox();return b.x>=213&&b.x+b.width<=498;}),'Refit title overflows source header');
  assert.ok(await artwork.locator('#churio-refit text[font-family="Engravers Gothic BT"]').count()>0);
  assert.ok(await artwork.locator('#churio-refit text[font-family="Omni Black"]').count()>0);
  assert.equal(await artwork.locator('#churio-refit text[font-family="City Medium"]').count(),0);
  // Compare the added weapon/system overlay independently from the three
  // hangar cells now painted beneath the original Varla Prido source artwork.
  assert.equal(await artwork.locator('#churio-refit rect[width="6.75"][height="6.75"]').count(),initiative===4?20:18);
  if(initiative===4)assert.equal(await artwork.locator('rect[width="6.75"][height="6.75"]').count(),23);

  assert.match(await dialog.innerText(),new RegExp('Initiative \\+'+initiative+' · Free Thrust 11 · Sensors '+sensors+' · Extra Power 2'));
  assert.match(await dialog.innerText(),new RegExp('Jump Recharge '+recharge+' Turns'));
  if(initiative===4){assert.match(await dialog.innerText(),/Expert Navigator/);assert.match(await dialog.innerText(),/Expert Security Officer/);}
  else assert.equal(await dialog.getByText(/Advanced Defensive Targeting -4/).count(),3);
  for(const width of [1280,390]){await page.setViewportSize({width,height:844});const b=await sheet.boundingBox(),d=await dialog.boundingBox();assert.ok(b.width>0&&b.height>0&&b.x>=d.x-2&&b.x+b.width<=d.x+d.width+2,'SCS clipped');await page.screenshot({path:'browser-screens/churio-'+initiative+'-'+width+'.png'});}
  await dialog.getByRole('button',{name:'Close',exact:true}).click();await page.setViewportSize({width:1280,height:900});
 }
 // Both renderers must remain landscape even in a narrow, side-by-side window.
 for(const width of [1280,760]){
  await page.setViewportSize({width,height:900});
  for(const mode of ['2d','3d']){
   await page.getByLabel('View',{exact:true}).selectOption(mode);
   const viewport=page.locator(mode==='2d'?'.mapviewport':'.map3d-viewport');
   await viewport.waitFor({state:'visible'});const b=await viewport.boundingBox();
   assert.ok(b.width/b.height>1.65,'Battlefield is not landscape: '+mode+' '+width);
  }
 }
 await page.getByLabel('View',{exact:true}).selectOption('2d');
 await page.locator('.ship-status-grid button').filter({hasText:'Varla Prido'}).first().click();
 // Popup blockers must leave the normal SCS available.
 await page.evaluate(()=>{window.__originalOpen=window.open;window.open=()=>null;});
 await page.getByRole('button',{name:'Open In New Window'}).click();
 await page.getByRole('alert').filter({hasText:'Allow pop-ups'}).waitFor();
 await page.evaluate(()=>{window.open=window.__originalOpen;delete window.__originalOpen;});
 const opened=page.waitForEvent('popup');await page.getByRole('button',{name:'Open In New Window'}).click();
 const popup=await opened;popup.on('pageerror',e=>errors.push(e.message));
 await popup.setViewportSize({width:660,height:900});
 const detached=popup.locator('.scs-window-root .live-scs'),art=detached.locator('svg.live-scs-page');
 await art.locator('g.scs-font-artwork #churio-refit').waitFor({state:'attached'});
 await popup.getByRole('status').filter({hasText:'Keep Battle Window Open'}).waitFor();
 await page.locator('.scs-diagram-overlay').waitFor({state:'detached'});
 assert.match(await detached.locator('h2').innerText(),/Varla Prido/);
 const beforeMarks=await art.locator('rect[fill="#df1538"]').count();
 const pinned=active.ships.find(x=>x.label.includes('Varla Prido')).id;
 const secondId=active.ships.find(x=>x.label.includes('Coalarlis')).id;
 await page.locator('.ship-status-grid button').filter({hasText:'Coalarlis'}).first().click();
 const secondOpened=page.waitForEvent('popup');await page.getByRole('button',{name:'Open In New Window'}).click();
 const second=await secondOpened;second.on('pageerror',e=>errors.push(e.message));
 await second.setViewportSize({width:580,height:900});
 const secondArt=second.locator('svg.live-scs-page');
 await secondArt.locator('g.scs-font-artwork #churio-refit').waitFor({state:'attached'});
 assert.match(await second.locator('.live-scs h2').innerText(),/Mograth|Coalarlis/);
 assert.match(await detached.locator('h2').innerText(),/Varla Prido/);
 await page.getByRole('heading',{name:'Open SCS Windows (2)',exact:true}).waitFor();
 const secondBefore=await secondArt.locator('rect[fill="#df1538"]').count();
 // Simulate a changed authorised response for two different ships in the
 // isolated browser test. Both sheets must update independently.
 const routePattern=url=>url.pathname==='/api/games/'+id;
 const change=async route=>{
  if(route.request().method()!=='GET')return route.continue();
  const url=new URL(route.request().url());url.searchParams.delete('knownRevision');
  const response=await route.fetch({url:url.href});const data=await response.json();
  data.ships.find(x=>x.id===pinned).public_state.damage.tracks.sensors.marked=1;
  data.ships.find(x=>x.id===secondId).public_state.damage.tracks.sensors.marked=2;
  await route.fulfill({response,json:data});
 };
 await page.route(routePattern,change);
 await art.locator('rect[fill="#df1538"]').nth(beforeMarks).waitFor({state:'visible'});
 await secondArt.locator('rect[fill="#df1538"]').nth(secondBefore+1).waitFor({state:'visible'});
 assert.equal(await art.locator('rect[fill="#df1538"]').count(),beforeMarks+1);
 assert.equal(await secondArt.locator('rect[fill="#df1538"]').count(),secondBefore+2);
 // Duplicate requests focus the existing window rather than duplicating it.
 const count=page.context().pages().length;
 await page.locator('.ship-status-grid button').filter({hasText:'Varla Prido'}).first().click();
 await page.getByRole('button',{name:'Open In New Window'}).click();
 await page.locator('.scs-diagram-overlay').waitFor({state:'detached'});
 assert.equal(page.context().pages().length,count);
 await page.getByRole('button',{name:/^Focus Varla Prido/}).click();
 await page.screenshot({path:'browser-screens/landscape-battle.png'});
 await popup.screenshot({path:'browser-screens/detached-live-scs.png'});
 await second.screenshot({path:'browser-screens/detached-second-scs.png'});
 // Closing either window must leave the other untouched.
 await Promise.all([popup.waitForEvent('close'),popup.getByRole('button',{name:'Close',exact:true}).click()]);
 await page.getByRole('heading',{name:'Open SCS Windows (1)',exact:true}).waitFor();
 assert.equal(second.isClosed(),false);
 assert.equal(await secondArt.locator('rect[fill="#df1538"]').count(),secondBefore+2);
 await page.locator('.ship-status-grid button').filter({hasText:'Varla Prido'}).first().click();
 const reopened=page.waitForEvent('popup');await page.getByRole('button',{name:'Open In New Window'}).click();const again=await reopened;
 await again.locator('.scs-window-root').waitFor();
 await page.getByRole('heading',{name:'Open SCS Windows (2)',exact:true}).waitFor();
 await Promise.all([again.waitForEvent('close'),second.waitForEvent('close'),page.getByRole('button',{name:'Close All SCS Windows',exact:true}).click()]);
 await page.getByRole('heading',{name:/Open SCS Windows/}).waitFor({state:'detached'});
 await page.unroute(routePattern,change);
 // Lobby navigation still closes all open windows.
 await page.locator('.ship-status-grid button').filter({hasText:'Varla Prido'}).first().click();
 const lastOpened=page.waitForEvent('popup');await page.getByRole('button',{name:'Open In New Window'}).click();const last=await lastOpened;
 await last.locator('.scs-window-root').waitFor();
 await Promise.all([last.waitForEvent('close'),page.getByRole('button',{name:'Battle Lobby',exact:true}).click()]);
 assert.deepEqual(errors,[]);console.log('PASS House Churio preset, saved fleet, actual battle, live editable refit sheets, enhanced statistics, mobile/desktop fit and Vorchar label');
}catch(e){await page.screenshot({path:'browser-screens/churio-failure.png'}).catch(()=>{});throw e;}finally{await browser.close();}
