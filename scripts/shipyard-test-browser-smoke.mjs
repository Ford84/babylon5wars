import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {designerBases,newDraft,materialiseDraft} from '../shared/ship-designer.mjs';
import {buildShipyardSnapshot} from '../shared/shipyard-snapshot.mjs';
import {compileTestHull} from '../shared/shipyard-test-hull.mjs';
const reviewNote='Reviewed conventional armour refit for private experimental test only.';
let draft,system;
for(const b of designerBases()){
 try{const d=newDraft(b.id),s=materialiseDraft(d).design.scs.systems.find(s=>s.kind==='weapon');d.name='Browser Experimental Refit';d.operations=[{type:'edit-system',id:s.id,field:'armour',value:s.armour+1}];compileTestHull(buildShipyardSnapshot(d),{confirmed:true,combatPoints:900,reviewNote,designId:'smoke',revision:1});draft=d;system=s;break}catch{}
}
assert.ok(draft,'No eligible experimental refit');
await mkdir('browser-screens',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1400,height:1000}});
page.setDefaultTimeout(30000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://localhost:5173/',{waitUntil:'domcontentloaded'});
 await page.getByLabel('Player Name').fill('TestShipyard'+Date.now());await page.getByLabel('Password').fill('Local-test-only-shipyard-Strong');await page.getByRole('button',{name:'Create Account'}).click();
 await page.getByRole('heading',{name:'Battle Lobby'}).waitFor();
 // Seed a valid edited draft through the real authenticated save API; all approval and launch via UI.
 const saved=await page.evaluate(async draft=>{const r=await fetch('/api/shipyard',{method:'POST',headers:{authorization:'Bearer '+sessionStorage.getItem('b5w_token'),'content-type':'application/json'},body:JSON.stringify({draft})});return {status:r.status,body:await r.json()}},draft);assert.equal(saved.status,201,JSON.stringify(saved.body));
 await page.getByRole('button',{name:'Starship Designer',exact:true}).click();
 await page.getByRole('button',{name:'Personal Catalogue',exact:true}).click();
 const yard=page.getByRole('region',{name:'Personal Shipyard Catalogue'});await yard.getByRole('button',{name:'Revision History',exact:true}).click();
 await yard.getByRole('button',{name:'Inspect Revision 1',exact:true}).click();
 await yard.getByLabel('Experimental CP').fill('900');await yard.getByLabel('Review Rationale').fill(reviewNote);await yard.getByRole('checkbox',{name:/I Have Reviewed/}).check();
 await yard.getByRole('button',{name:'Approve Revision For Solo Test'}).click();await yard.getByText(/Approved For Private Solo Test/).waitFor();
 const lab=yard.getByRole('region',{name:'Combat Balance Laboratory'});await lab.getByLabel('Mirrored Pairs').selectOption('1');await lab.getByLabel('Turn Limit').selectOption('1');await lab.getByRole('button',{name:'Run Balance Benchmark'}).click();await lab.getByText('2 / 2 Duels Completed · 0 Failed',{exact:true}).waitFor({timeout:90000});await page.screenshot({path:'browser-screens/experimental-balance.png',fullPage:true});
 page.once('dialog',d=>d.accept());await yard.getByRole('button',{name:'Create Experimental Solo Test'}).click();
 await page.getByRole('heading',{name:'Experimental Design Duel'}).waitFor();
 await page.getByRole('button',{name:'Start Experimental Battle'}).click();
 const card=page.locator('.ship-status-grid button').filter({hasText:'Browser Experimental Refit'});await card.waitFor();assert.match(await card.innerText(),/900 Points/);
 await card.click();const scs=page.locator('[data-experimental-scs="true"]');await scs.waitFor();
 assert.ok(await scs.locator('rect').count()>10);assert.match(await scs.textContent(),new RegExp('A'+(system.armour+1)));
 await page.screenshot({path:'browser-screens/experimental-live-scs.png',fullPage:true});assert.deepEqual(errors,[]);
 console.log('PASS: private experimental approval, pinned duel launch, combat UI and actual generated SCS');
}finally{await browser.close()}
