import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('browser-screens/centauri',{recursive:true});
const errors=[],page=await browser.newPage({viewport:{width:1280,height:800}});
page.on('pageerror',e=>errors.push(e.message));
page.on('requestfailed',request=>console.error('REQUEST FAILED',request.url(),request.failure()?.errorText));
page.on('response',response=>{if(response.url().includes('/models/'))console.log('MODEL HTTP',response.status(),response.url(),response.headers()['content-encoding']??'identity');});
const slugs=['altarian','altarian-magnus','darkner','darmoti','elutarian','haven','kutai','octurion','sulust','vasachi','sitara','amar','balvarin','balvarix','decurion'];
try{
 for(const slug of slugs){
  await page.goto('http://127.0.0.1:5173/tests/fixtures/centauri-scs-fixture.html?ship='+slug);
  const dialog=page.getByRole('dialog'),sheet=dialog.locator('svg.live-scs-page').first();
  await sheet.locator('g.scs-font-artwork').waitFor({state:'attached'});
  assert.equal(await sheet.getAttribute('viewBox'),'0 0 612 792');
  const marks=sheet.locator('g > rect[fill="#df1538"]');
  assert.equal(await marks.count(),0);
  await page.locator('#damage-toggle').click();
  assert.equal(await marks.count(),slug==='decurion'?4:1);
  if(slug==='decurion')assert.equal(await sheet.locator('[data-craft-track="breachingPods"][data-marked="true"]').count(),3);
  if(slug==='amar')await dialog.getByText('Paid Conversions: 30 CP.',{exact:false}).waitFor();
  const [x,y,r,d]=await page.evaluate(()=>window.expectedDamageRect);
  for(const [key,value] of Object.entries({x,y,width:r-x,height:d-y}))assert.equal(Number(await marks.first().getAttribute(key)),value,slug+' '+key);
  await page.locator('#damage-toggle').click();assert.equal(await marks.count(),0);
  for(const [width,height] of [[390,844],[852,393],[1280,800]]){
   await page.setViewportSize({width,height});
   const b=await sheet.boundingBox(),p=await dialog.locator('.scs-diagram-dialog').boundingBox();
   assert.ok(b.width>0&&b.height>0&&b.x>=p.x-2&&b.x+b.width<=p.x+p.width+2,slug+' horizontally clipped at '+width);
  }
  if(slug==='sitara'){
   await page.locator('#sitara-original g.scs-font-artwork').waitFor({state:'attached'});
   await dialog.getByText('Fighter Flights (1)',{exact:true}).click();
   await page.locator('#damage-toggle').click();
   assert.equal(await dialog.locator('[aria-label="Fighter 1 Damage"] .marked').count(),3);
  }else await page.locator('#damage-toggle').click();
  await page.screenshot({path:'browser-screens/centauri/'+slug+'.png'});
  console.log('PASS '+slug+' real ShipSystems component, editable SVG, exact damage overlay and 3 viewport sizes');
 }
 for(const slug of ['amar','balvarin','balvarix','decurion']){
  await page.goto('http://127.0.0.1:5173/tests/fixtures/centauri-scs-fixture.html?ship='+slug+'&models=1');
  await page.waitForFunction(()=>typeof window.carrierAssetAudit==='function');
  const modelPath='/models/ships/'+({amar:'centauri-amar-painted',balvarin:'centauri-balvarin-painted',balvarix:'centauri-balvarin-painted',decurion:'centauri-centurion-painted'}[slug])+'.glb.gz';
  const response=await page.request.get('http://127.0.0.1:5173'+modelPath);assert.ok(response.ok(),modelPath+' HTTP '+response.status());console.log('HTTP preflight '+modelPath+' '+(await response.body()).length+' bytes');
  const asset=await page.evaluate(()=>window.carrierAssetAudit());
  assert.ok(asset.size.every(n=>Number.isFinite(n)&&n>0));assert.ok(asset.triangles>0);
  assert.equal(asset.url,modelPath);assert.deepEqual(asset.mapRotation,[0,0,0]);
  assert.equal(asset.mapSize,{amar:18,balvarin:24,balvarix:24,decurion:20}[slug]);assert.ok(Math.abs(Math.max(...asset.mapExtent)-asset.mapSize)<1e-5);assert.ok(Math.abs(asset.mapCentre[0])<1e-5&&Math.abs(asset.mapCentre[2])<1e-5&&Math.abs(asset.mapMin[1])<1e-5);
  if(slug!=='decurion'){assert.ok(Math.abs(asset.min[2]+.5)<1e-5&&Math.abs(asset.max[2]-.5)<1e-5);assert.ok(Math.abs(asset.min[1])<1e-5);}
  if(slug!=='decurion'){assert.equal(asset.triangles,slug==='amar'?40000:48000);assert.ok(asset.painted>0);}
  await page.getByRole('button',{name:/^Preview /}).click();
  await page.locator('.model-viewer-status').filter({hasText:'drag to rotate'}).waitFor({timeout:30000});
  await page.locator('.model-showcase-canvas canvas').waitFor({state:'visible'});
  await page.screenshot({path:'browser-screens/centauri/'+slug+'-model.png'});
  console.log('PASS '+slug+' actual GLB loader and 3D model preview '+JSON.stringify(asset));
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
