import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('browser-screens/first-one',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const errors=[],pages=[];
const origin='http://localhost:5173',title='FO9 Dimensional '+Date.now(),password='Local-FO9-test-only-2026';
async function account(label){
 const page=await browser.newPage({viewport:{width:1120,height:800},deviceScaleFactor:1,reducedMotion:'reduce'});pages.push(page);page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(label+': '+e.message));
 await page.goto(origin);await page.getByLabel('Player Name').fill(label+Date.now());await page.getByLabel('Password').fill(password);await page.getByRole('button',{name:'Create Account'}).click();await page.getByRole('heading',{name:'Battle Lobby',exact:true}).waitFor();return page;
}
async function api(page,path,method='GET',body,expected=200){
 const result=await page.evaluate(async({path,method,body})=>{const r=await fetch('/api'+path,{method,headers:{'content-type':'application/json',authorization:'Bearer '+sessionStorage.getItem('b5w_token')},...(body!==undefined?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()};},{path,method,body});assert.equal(result.status,expected,path+' '+JSON.stringify(result.data).slice(0,600));return result.data;
}
async function open(page){await page.locator('.battle-lobby-open').filter({hasText:title}).click();const button=page.getByRole('button',{name:'Load Selected Battle'});await button.waitFor();await button.click();}
try{
 const a=await account('FO9Host'),b=await account('FO9Guest');
 const created=a.waitForResponse(r=>r.url().endsWith('/api/games')&&r.request().method()==='POST');await a.getByLabel('Battle Name').fill(title);await a.getByRole('button',{name:'Create Private Fleet Battle'}).click();const game=(await (await created).json()).id,path='/games/'+game;
 const invitation=await api(a,path+'/invite','POST',{});await b.getByLabel('Invitation Code').fill(invitation.token);await b.getByRole('button',{name:'Join Battle'}).click();await b.getByRole('button',{name:'Load Selected Battle'}).click();
 for(const [side,page] of [a,b].entries()){
  await page.getByLabel('Fleet Race').waitFor();
  const rules=page.getByLabel('Dimensional Rules');
  assert.equal(await rules.count(),0,'No dimensional options before eligible hulls are added');
  await page.getByLabel('Fleet Race').selectOption('vorlon');
  await page.getByLabel('Fleet Ship List').selectOption('vorlon-battle-destroyer-v2-2e-sf');
  assert.equal(await rules.count(),0,'Browsing an eligible hull must not reveal dimensional options');
  await page.getByRole('button',{name:'Add Ship To This Fleet',exact:true}).click();
  await rules.waitFor();
  const before=await api(page,path),user=await api(page,'/me');
  const entries=[0,1].map(i=>({ownerId:user.id,catalogId:'vorlon-battle-destroyer-v2-2e-sf',q:side?8+i:5+i,r:10,facing:side?4:1,speed:0,fighterFlights:{}}));
  await api(page,path+'/private-fleet','POST',{expectedRevision:before.game.revision,entries,dimensionalMode:'simultaneous',reserveIndices:[1]},201);
 }
 // UI is refreshed from the independently saved fleet agreement.
 const start=a.getByRole('button',{name:'Start Private Dimensional Trial'});await start.waitFor();await start.click();
 for(const page of [a,b])await page.getByRole('heading',{name:'Dimensional Combat · Turn 1'}).waitFor();
 const av=await api(a,path),bv=await api(b,path),ar=av.locations.find(l=>l.id!==av.primaryLocationId),br=bv.locations.find(l=>l.id!==bv.primaryLocationId);
 assert.equal(av.locations.length,2);assert.equal(bv.locations.length,2);assert.ok(ar&&br&&ar.id!==br.id);
 const aid=av.localBoards.find(x=>x.locationId===ar.id).ships[0].id,bid=bv.localBoards.find(x=>x.locationId===br.id).ships[0].id;
 assert.ok(!JSON.stringify(av).includes(bid));assert.ok(!JSON.stringify(bv).includes(aid));assert.ok(!JSON.stringify(await api(a,path+'/export')).includes(bid));
 for(const [page,loc] of [[a,ar],[b,br]]){await page.bringToFront();await page.getByRole('combobox',{name:/^Locality/}).selectOption(loc.id);await page.getByRole('heading',{name:'Power Capacitor'}).waitFor();assert.equal(await page.getByLabel('Locality').locator('option').count(),2);}
 // Capture each active client with reduced-motion enabled: the dedicated tactical
 // browser suites separately verify animated sky and vortex effects.
 await a.bringToFront();await a.screenshot({path:'browser-screens/first-one/host-reserve.png'});await b.bringToFront();await b.screenshot({path:'browser-screens/first-one/guest-reserve.png'});
 await a.bringToFront();const old=av.game.revision,committed=a.waitForResponse(r=>r.url().endsWith('/battle-command')&&r.request().method()==='POST');await a.getByRole('button',{name:'Commit Power',exact:true}).click();assert.equal((await committed).status(),200);
 const after=await api(a,path);assert.ok(after.game.revision>old);await api(b,path+'/battle-command','POST',{expectedRevision:old,command:{type:'power',locationId:br.id}},409);await api(a,path+'/battle-command','POST',{expectedRevision:after.game.revision,command:{type:'power',locationId:br.id}},400);
 await a.reload();await a.getByRole('heading',{name:'Battle Lobby',exact:true}).waitFor();await open(a);await a.getByRole('heading',{name:'Dimensional Combat · Turn 1'}).waitFor();await a.getByRole('combobox',{name:/^Locality/}).selectOption(ar.id);
 const reloaded=await api(a,path);assert.equal(reloaded.game.revision,after.game.revision);assert.ok(!JSON.stringify(reloaded).includes(bid));assert.deepEqual(reloaded.localBoards.find(x=>x.locationId===ar.id),after.localBoards.find(x=>x.locationId===ar.id));
 await a.screenshot({path:'browser-screens/first-one/reloaded.png'});assert.deepEqual(errors,[]);console.log('PASS two independent Chromium clients: private setup/start, map selection, commit, stale revision, hostile locality denial and reload');
}finally{await browser.close();}
