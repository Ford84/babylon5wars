import {createPassiveBrowserBattle} from './create-ai-browser-battle.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('browser-screens',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:852,height:700},deviceScaleFactor:1});
page.setDefaultTimeout(30000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const base='http://localhost:5173';
async function visible(locator){await locator.waitFor({state:'visible'});return locator;}
async function api(path,method='GET',body){return page.evaluate(async({path,method,body})=>{const r=await fetch('/api'+path,{method,headers:{'content-type':'application/json',authorization:'Bearer '+sessionStorage.getItem('b5w_token')},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()};},{path,method,body});}
async function checkImage(selector,environment){
 const path='/images/maps/'+environment+'.webp';
 await page.waitForFunction(({selector,path})=>document.querySelector(selector)?.getAttribute('href')===path,{selector,path});
 const dimensions=await page.evaluate(async path=>{const img=new Image();img.src=path;await img.decode();return [img.naturalWidth,img.naturalHeight];},path);
 assert.deepEqual(dimensions,[1254,1254]);
}
async function checkBoardAxis(selector){
 const result=await page.locator(selector).evaluate(svg=>{
  const cells=[...svg.querySelectorAll('polygon[data-q="0"]')];
  const first=cells[0].getBBox(),last=cells.at(-1).getBBox();
  const starts=Array.from({length:20},(_,q)=>svg.querySelector('polygon[data-q="'+q+'"]')?.getBBox().x);return {dx:last.x-first.x,dy:last.y-first.y,count:cells.length,edge:Math.max(...starts)-Math.min(...starts),shape:svg.dataset.boardShape,total:svg.querySelectorAll('polygon[data-q]').length};
 });
 assert.ok(result.count===32&&result.dx>0&&Math.abs(result.dy)<0.001,'Long row axis must run left to right, not just fit a wide viewport');
 assert.equal(result.shape,'rectangular');assert.equal(result.total,640);assert.ok(result.edge<=11,'Rectangular edge must not be slanted across multiple hexes');
}
async function checkBackground(selector,environment){
 const path='/images/maps/'+environment+'.webp';
 await visible(page.locator(selector));
 await page.waitForFunction(({selector,path})=>{
  const el=document.querySelector(selector);
  if(!el)return false;
  const actual=getComputedStyle(el).backgroundImage;
  const match=/^url\(["']?([^"')]+)["']?\)$/.exec(actual);
  return !!match&&new URL(match[1],document.baseURI).href===new URL(path,document.baseURI).href;
 },{selector,path});
 const dimensions=await page.evaluate(async path=>{const img=new Image();img.src=path;await img.decode();return [img.naturalWidth,img.naturalHeight];},path);
 assert.deepEqual(dimensions,[1254,1254]);
 const viewport=await page.locator(selector).boundingBox();
 assert.ok(viewport&&viewport.width/viewport.height>1.65,'Active battlefield must remain landscape');
}
try{
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await page.getByLabel('Player Name').fill('MapSmoke'+Date.now());
 await page.getByLabel('Password').fill('Local-test-only-map-2026-Strong');
 await page.getByRole('button',{name:'Create Account'}).click();
 await visible(page.getByRole('heading',{name:'Battle Lobby'}));
 for(const environment of ['normal-space','hyperspace','nebula','electromagnetic-storm']){
  const title='Map Test '+environment;
  await page.getByLabel('Battle Name').fill(title);
  assert.equal(await page.getByLabel('New Battle Map',{exact:true}).count(),0);
  const gameId=await createPassiveBrowserBattle(page);
  await page.getByLabel('Map Size',{exact:true}).waitFor();assert.equal(await page.getByLabel('Map Size',{exact:true}).inputValue(),'standard-rect');
  const fleet=await visible(page.locator('section.panel').filter({has:page.getByRole('heading',{name:'Fleet Selection And Deployment'})}));
  await fleet.getByLabel('Fleet Race',{exact:true}).selectOption('centauri');
 await fleet.getByLabel('Fleet Ship List',{exact:true}).selectOption('centauri-vorchan-v3-2e-sf');
 for(const side of [0,1])await fleet.locator('.fleet-columns > fieldset').nth(side).getByRole('button',{name:'Add Ship To This Fleet',exact:true}).click();
  const facingSelect=fleet.locator('.starting-position-controls fieldset').first().getByLabel('Facing',{exact:true});
  const originalFacing=await facingSelect.inputValue();
  const expected=[['1','North East',30],['2','East',90],['3','South East',150],['4','South West',210],['5','West',270],['0','North West',-30]];
  assert.deepEqual(await facingSelect.locator('option').evaluateAll(options=>options.map(o=>[o.value,o.textContent])),expected.map(([value,label])=>[value,label]));
  for(const [value,label,angle] of expected){
   await facingSelect.selectOption({label});
   assert.equal(await facingSelect.inputValue(),value);
   await page.waitForFunction(angle=>document.querySelector('.starting-map[aria-label^="Starting position map,"] > g > path')?.getAttribute('transform')==='rotate('+angle+')',angle);
  }
  await facingSelect.selectOption(originalFacing);
  assert.equal(await fleet.getByLabel('Map Environment').inputValue(),'normal-space');
  await checkImage('.starting-map[aria-label^="Starting position map,"] image','normal-space');
  await fleet.getByLabel('Map Environment').selectOption(environment);
  await checkImage('.starting-map[aria-label^="Starting position map,"] image',environment);
  await checkBoardAxis('.starting-map[aria-label^="Starting position map,"]');
  const saved=page.waitForResponse(r=>r.url().endsWith('/fleet-setup')&&r.request().method()==='POST');
  await fleet.getByRole('button',{name:'Save Fleets And Deployment'}).click();
  assert.equal((await saved).status(),201);
  const staged=await api('/games/'+gameId);assert.equal(staged.data.game.map_environment,environment);assert.equal(staged.data.game.map_preset,'standard-rect');
  await page.getByRole('button',{name:'Battle Lobby',exact:true}).click();
  await page.locator('.battle-lobby-open').filter({hasText:title}).click();
  await visible(page.getByRole('button',{name:'Load Selected Battle'}));
  await page.locator('.battle-lobby-open').filter({hasText:title}).click();
  await visible(fleet);
  assert.equal(await fleet.getByLabel('Map Environment').inputValue(),environment);
  await checkImage('.starting-map[aria-label^="Starting position map,"] image',environment);
  await checkBoardAxis('.starting-map[aria-label^="Starting position map,"]');
  await page.getByLabel('Battlefield View').selectOption('2d');
  await fleet.getByRole('button',{name:'Start Battle With Saved Fleets'}).click();
  await visible(page.getByRole('heading',{name:'Tactical Battlefield'}));
  await checkBackground('.mapviewport',environment);
  await checkBoardAxis('svg.map');
  const active=await api('/games/'+gameId);assert.equal(active.data.game.map_environment,environment);assert.equal(active.data.mapEnvironment,environment);
  await page.getByLabel('View',{exact:true}).selectOption('3d');
  await visible(page.locator('.map3d-viewport canvas'));
  await checkBackground('.map3d-viewport',environment);
  const map=page.locator('.map3d-viewport');
  const originalCanvas=await map.locator('canvas').elementHandle();
  const findButtons=page.getByRole('group',{name:'Find Ships'}).getByRole('button');
  if(await findButtons.count()>1){await findButtons.last().click();assert.equal(await page.evaluate(el=>document.querySelector('.map3d-viewport canvas')===el,originalCanvas),true,'Selection retains WebGL canvas');}
  await page.getByRole('button',{name:'Show Whole Map',exact:true}).click();
  await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d&&Number(d.longAxisDx)>0&&Math.abs(Number(d.longAxisDy))<1e-6;});
  const defaultElevation=Number(await map.getAttribute('data-camera-elevation'));
  await page.getByRole('button',{name:'+ Zoom In',exact:true}).click();
  await page.waitForFunction(()=>Number(document.querySelector('.map3d-viewport')?.dataset.cameraZoom)>1);
  const zoom=await map.getAttribute('data-camera-zoom');
  await map.scrollIntoViewIfNeeded();const box=await map.boundingBox();assert.ok(box);
  await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5);await page.mouse.down();await page.mouse.move(box.x+box.width*.5+60,box.y+box.height*.5-30,{steps:6});await page.mouse.up();
  await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d&&Math.abs(Number(d.cameraYaw))>10&&Math.abs(Number(d.longAxisDy))>.01;});
  assert.ok(Number(await map.getAttribute('data-camera-elevation'))<defaultElevation);
  assert.equal(await map.getAttribute('data-camera-zoom'),zoom);
  await page.getByRole('button',{name:'Reset Viewpoint',exact:true}).click();
  await page.waitForFunction(e=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d&&Number(d.cameraYaw)===0&&Math.abs(Number(d.cameraElevation)-e)<1e-8&&Math.abs(Number(d.longAxisDy))<1e-6;},defaultElevation);
  assert.equal(await map.getAttribute('data-camera-zoom'),zoom,'Reset Viewpoint retains current zoom');
  await map.scrollIntoViewIfNeeded();const horizon=await map.boundingBox();
  // Multiple drags work even when the mouse leaves the canvas (pointer capture).
  for(let i=0;i<3;i++){
   await page.mouse.move(horizon.x+horizon.width*.5,horizon.y+horizon.height*.75);await page.mouse.down();
   await page.mouse.move(horizon.x+horizon.width*.5,Math.max(0,horizon.y+horizon.height*.15),{steps:5});await page.mouse.up();
  }
  await page.waitForFunction(()=>{const d=document.querySelector('.map3d-viewport')?.dataset;return d&&Number(d.cameraElevation)===0&&d.gridVisible==='false';});
  assert.equal(await map.getAttribute('data-board-shape'),'rectangular');
  await page.getByRole('button',{name:'Reset Viewpoint',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.gridVisible==='true');

  await page.getByRole('button',{name:'Show Whole Map',exact:true}).click();

  assert.equal(await page.evaluate(el=>document.querySelector('.map3d-viewport canvas')===el,originalCanvas),true,'Camera navigation and periodic refresh retain the WebGL canvas');
  await originalCanvas.dispose();
  // Animated WebGL scenery can prevent Playwright's element stability check.
  // Capture the visible viewport after scrolling; the camera and canvas assertions above remain authoritative.
  await map.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await page.screenshot({path:'browser-screens/map-'+environment+'-3d.png',animations:'disabled'});
  await page.getByLabel('View',{exact:true}).selectOption('2d');
  await checkBackground('.mapviewport',environment);
  await checkBoardAxis('svg.map');
  await page.locator('.mapviewport').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await page.screenshot({path:'browser-screens/map-'+environment+'-2d.png',animations:'disabled'});
  await page.getByRole('button',{name:'Battle Lobby',exact:true}).click();
  await visible(page.getByRole('heading',{name:'Battle Lobby'}));
  console.log('PASS '+environment+' deployment, saved setup reopen, active battle state, 2D and 3D backgrounds');
 }
 assert.deepEqual(errors,[],'Browser JavaScript errors');
}finally{await browser.close();}
