import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {fixture,planned,step,startReceipt,observe,verify} from '../tests/fixtures/vorlon-specialist-guided.mjs';
import {requiredActors,battleView} from '../shared/automated-battle.mjs';
const dir='browser-screens/vorlon-specialist';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1300,height:1000}}),errors=[],screens=[],commands=[];
page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
const shot=async name=>{await page.screenshot({path:dir+'/'+name+'.png',fullPage:true});screens.push(name);};
const send=async type=>{await page.waitForFunction(t=>window.lastCommand?.type===t,type);return page.evaluate(()=>window.lastCommand);};
try{
 await page.goto('http://127.0.0.1:5173/tests/fixtures/vorlon-specialist-interface.html');await page.waitForFunction(()=>window.fixtureReady);
 let s=fixture(),n=0;const r=startReceipt();
 while(s.status==='active'&&s.turn<=3&&n++<1800){
  const actor=requiredActors(s)[0],v=battleView(s,actor);let a=planned(s,actor);
  const ui=actor==='p1'&&(a.type==='hangar'&&(a.launchFighters?.length||a.recoverFighters?.length)||a.type==='self-repair'&&Object.hasOwn(a,'petalsOpen')||a.type==='fighter-orders'&&a.orders.length||a.type==='fighter-attack-ok');
  if(ui){
   await page.evaluate(({detail,actor,key})=>window.renderBattle(detail,actor,key),{detail:{...v,automated:true,game:{turn:s.turn,phase_id:s.phase,status:s.status}},actor,key:n});
   if(a.type==='hangar'){
    const o=v.hangars[a.shipId];
    if(a.launchFighters?.length){const f=o.fighterAboard.find(x=>x.id===a.launchFighters[0]);await page.getByLabel('Launch '+f.label+' · '+f.count+' Fighters',{exact:true}).check();}
    else{const x=o.fighterSupport.recover.find(x=>x.id===a.recoverFighters[0]);await page.getByLabel('Recover '+x.label+' (2 Boxes)',{exact:true}).check();}
    await page.getByText(/Assault Fighters And Visiting Cargo Flyers Occupy Two Boxes/).waitFor();await shot('hangar-'+s.turn);
    await page.getByRole('button',{name:/^(Commit|Finish) Hangar Operations$/}).click();
    const c=await send('hangar');assert.deepEqual(c.launchFighters??[],a.launchFighters??[]);assert.deepEqual(c.recoverFighters??[],a.recoverFighters??[]);a={...c,shipId:a.shipId};
   }else if(a.type==='self-repair'){
    if(v.selfRepairOptions.length>1)await page.getByLabel('Acting Unit').selectOption(a.shipId);
    await page.getByLabel('Petal Position').selectOption(a.petalsOpen?'open':'closed');await shot('petals-'+s.turn+'-'+a.shipId);
    await page.getByRole('button',{name:'Commit Adjustment',exact:true}).click();const c=await send('self-repair');assert.deepEqual(c,a);a=c;
   }else if(a.type==='fighter-orders'){
    const field=label=>page.locator('fieldset').filter({has:page.locator('legend',{hasText:label})});
    const first=field(/^Gun 1 · First Shot \/ Combined Modes$/),second=field(/^Gun 1 · Second Shot$/),third=field(/^Gun 2 · First Shot \/ Combined Mode$/),fourth=field(/^Gun 2 · Second Shot$/);
    await first.waitFor();
    await first.getByRole('combobox',{name:'Weapon',exact:true}).selectOption('all-guns');await second.waitFor({state:'detached'});assert.equal(await third.count(),0);assert.equal(await fourth.count(),0);
    if(s.turn===2){
     await first.getByRole('combobox',{name:'Weapon',exact:true}).selectOption('primary');await second.waitFor();await third.waitFor();await fourth.waitFor();
     for(const x of [first,second,third,fourth])await x.getByRole('combobox',{name:'Target',exact:true}).selectOption(a.orders[0].targetId);
    }else await first.getByRole('combobox',{name:'Target',exact:true}).selectOption(a.orders[0].targetId);
    await shot('orders-'+s.turn);await page.getByRole('button',{name:'Lock Small Craft Orders',exact:true}).click();const c=await send('fighter-orders');assert.deepEqual(c.orders,a.orders);a=c;
   }else{
    await page.getByRole('button',{name:'OK',exact:true}).waitFor();
    assert.equal(await page.getByText('Flight-Level Combat Results',{exact:true}).count(),0);
    await shot('result-'+s.turn+'-'+n);await page.getByRole('button',{name:'OK',exact:true}).click();const c=await send('fighter-attack-ok');assert.equal(c.attackId,a.attackId);a=c;
   }
   commands.push({turn:s.turn,phase:s.phase,type:a.type});
  }
  const next=step(s,actor,a);observe(r,s,actor,a,next);s=next;
 }
 verify(s,r);assert.deepEqual(errors,[]);
 // Test the actual 3D fighter pose cache with a real model rather than a screenshot mock.
 const craft={id:'pose',kind:'fighter-flight',flightType:'vorlon-heavy-fighter-v2-2e-sf',owner_id:'p1',label:'Heavy Fighter',q:10,r:10,facing:1,speed:0,status:'deployed',fighters:[{slot:1,damage:0}]};
 for(const open of [false,true,false]){
  await page.evaluate(c=>window.renderMap([c]),{...craft,vorlonPetalsOpen:open});
  const url='/models/ships/vorlon-heavy-fighter'+(open?'-open':'')+'.glb.gz';
  await page.waitForFunction(url=>window.audit?.some(a=>a.renderedUrl===url&&a.formationCount===1&&a.meshCount>0),url,{timeout:90000});
  await shot('model-'+(open?'open':'closed')+'-'+screens.length);
 }
 assert.deepEqual(errors,[]);
 const result={turn:s.turn,steps:n,...r,commands,screens};await writeFile(dir+'/results.json',JSON.stringify(result,null,2));console.log('PASS VORLON_SPECIALIST_BROWSER '+JSON.stringify(result));
}catch(e){await shot('failure').catch(()=>{});console.error('Browser errors',errors);throw e;}finally{await browser.close();}
