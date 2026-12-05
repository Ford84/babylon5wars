import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true}),page=await browser.newPage({viewport:{width:1280,height:1000}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));await mkdir('browser-screens/minbari',{recursive:true});
try{
 for(const [slug,systems,flyers] of [['sharlin',43,4],['tinashi',26,2]]){
  await page.goto('http://127.0.0.1:5173/tests/fixtures/minbari-scs-fixture.html?ship='+slug);
  const sheet=page.locator('svg.live-scs-page'),hot=sheet.locator('[data-scs-component="laser_1"]'),marks=sheet.locator('g > rect[fill="#df1538"]');
  await sheet.locator('g.scs-font-artwork').waitFor({state:'attached',timeout:30000});
  assert.equal(await sheet.getAttribute('viewBox'),'0 0 612 792');
  assert.equal(await sheet.locator('[data-scs-component]').count(),systems);
  assert.equal(await sheet.locator('[data-flyer-purchased="false"]').count(),16);
  assert.equal(await sheet.locator('[data-flyer-slot]').count(),flyers*16);
  await page.locator('#damage-toggle').click();assert.equal(await marks.count(),5);
  assert.equal(await sheet.locator('[data-flyer-slot][data-marked="true"]').count(),3);
  const [x,y,r,d]=await page.evaluate(()=>window.expectedRect);for(const [key,val] of Object.entries({x,y,width:r-x,height:d-y}))assert.equal(Number(await marks.first().getAttribute(key)),val);
  await hot.locator('rect').first().click();
  const inspector=page.locator('[data-selected-component="laser_1"]');
  assert.match(await inspector.innerText(),/Damage 2\/10/);
  await inspector.getByRole('button',{name:'Open Power Controls'}).click();assert.equal(await page.locator('#focused').textContent(),'power:laser_1');
  await page.locator('#phase-toggle').click();await inspector.getByRole('button',{name:'Open Weapon Orders'}).click();assert.equal(await page.locator('#focused').textContent(),'fire_commit:laser_1');
  await page.locator('#owner-toggle').click();assert.equal(await inspector.getByRole('button').count(),0);
  const sensor=sheet.locator('[data-scs-component="sensors"]');await sensor.focus();await sensor.press('Enter');assert.equal(await page.locator('[data-selected-component="sensors"]').count(),1);
  for(const [width,height] of [[390,844],[852,393],[1280,1000]]){await page.setViewportSize({width,height});const b=await sheet.boundingBox(),p=await page.locator('.scs-diagram-dialog').boundingBox();assert.ok(b.width>0&&b.height>0&&b.x>=p.x-2&&b.x+b.width<=p.x+p.width+2,slug+' clipped');}
  await page.screenshot({path:'browser-screens/minbari/'+slug+'.png'});console.log('PASS '+slug+' live original SCS, source damage geometry, Flyer overlays and selection');
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
