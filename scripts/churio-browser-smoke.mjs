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
 const created=page.waitForResponse(r=>r.url().endsWith('/api/games')&&r.request().method()==='POST');
 await page.getByRole('button',{name:'Create Solo Test'}).click();const id=(await (await created).json()).id;
 const fleet=page.locator('section.panel').filter({has:page.getByRole('heading',{name:'Fleet Selection And Deployment'})});
 await fleet.getByRole('button',{name:'Use Two-Ship Test Setup'}).click();
 const own=fleet.locator('.fleet-columns > fieldset').first(),enemy=fleet.locator('.fleet-columns > fieldset').last();
 const stableEntry=text=>text.replace(/(Warship|Remove Ship) \d+/g,'$1');
 const before=stableEntry(await enemy.locator('.fleet-entry').innerText());
 await own.getByLabel(/Fleet Preset For/).selectOption('house-churio');
 assert.equal(await own.locator('.fleet-entry').count(),5);assert.equal(stableEntry(await enemy.locator('.fleet-entry').innerText()),before);
 assert.match(await own.innerText(),/4392 Points/);assert.match(await own.innerText(),/13 Sentri/);
 await enemy.locator('option[value="house-churio"][disabled]').waitFor({state:'attached'});
 assert.equal(await enemy.locator('option[value="house-churio"]').evaluate(option=>option.disabled),true);
 await page.screenshot({path:'browser-screens/churio-fleet.png'});
 const saved=page.waitForResponse(r=>r.url().endsWith('/fleet-setup')&&r.request().method()==='POST');
 await fleet.getByRole('button',{name:'Save Fleets And Deployment'}).click();assert.equal((await saved).status(),201);
 await page.getByLabel('Battlefield View').selectOption('2d');
 await fleet.getByRole('button',{name:'Start Battle With Saved Fleets'}).click();
 await page.getByRole('heading',{name:'Tactical Battlefield'}).waitFor();
 const active=await api('/games/'+id);assert.equal(active.game.status,'active');assert.equal(active.ships.length,6);
 await page.getByText('Power Accounting',{exact:true}).waitFor();
 assert.match(await page.locator('details').filter({has:page.getByText('Power Accounting',{exact:true})}).innerText(),/Printed Surplus.*Crew Bonus/s);
 const log=await api('/games/'+id+'/events');assert.ok(log.length>0);
 const prior=await api('/games/'+id+'/events?before='+encodeURIComponent(log[0].id));
 assert.deepEqual(prior.slice(0,Math.max(0,log.length-1)).map(e=>e.id),log.slice(1).map(e=>e.id));
 const none=await api('/games/'+id+'/events?before=unknown-cursor');assert.deepEqual(none,[]);
 for(const [name,initiative,sensors,recharge] of [['Varla Prido',4,11,13],['Mograth (Confederation Refit)',13,9,16]]){
  await page.locator('.ship-status-grid button').filter({hasText:name}).first().click();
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
  assert.equal(await artwork.locator('#churio-refit rect[width="6.75"][height="6.75"]').count(),initiative===4?23:18);

  assert.match(await dialog.innerText(),new RegExp('Initiative \\+'+initiative+' · Free Thrust 11 · Sensors '+sensors+' · Extra Power 2'));
  assert.match(await dialog.innerText(),new RegExp('Jump Recharge '+recharge+' Turns'));
  if(initiative===4){assert.match(await dialog.innerText(),/Expert Navigator/);assert.match(await dialog.innerText(),/Expert Security Officer/);}
  else assert.equal(await dialog.getByText(/Advanced Defensive Targeting -4/).count(),3);
  for(const width of [1280,390]){await page.setViewportSize({width,height:844});const b=await sheet.boundingBox(),d=await dialog.boundingBox();assert.ok(b.width>0&&b.height>0&&b.x>=d.x-2&&b.x+b.width<=d.x+d.width+2,'SCS clipped');await page.screenshot({path:'browser-screens/churio-'+initiative+'-'+width+'.png'});}
  await dialog.getByRole('button',{name:'Close',exact:true}).click();await page.setViewportSize({width:1280,height:900});
 }
 assert.deepEqual(errors,[]);console.log('PASS House Churio preset, saved fleet, actual battle, live editable refit sheets, enhanced statistics, mobile/desktop fit and Vorchar label');
}catch(e){await page.screenshot({path:'browser-screens/churio-failure.png'}).catch(()=>{});throw e;}finally{await browser.close();}
