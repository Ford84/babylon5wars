import {spawn} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const chrome=process.argv.includes('--chrome'),isWebKit=process.argv.includes('--webkit');
const browser=await (isWebKit?webkit:chromium).launch({headless:!process.argv.includes('--headed'),...(chrome?{channel:'chrome'}:isWebKit?{}:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})});
let fixtureServer;
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},hasTouch:false,isMobile:false,deviceScaleFactor:1});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:5173/');
 await page.evaluate(()=>document.fonts.ready);
 const preview=page.getByTestId('model-scs-preview');
 const beforeOverflow=await page.evaluate(()=>document.documentElement.style.overflow);
 const dialog=page.locator('dialog.showcase-scs-modal');
 const close=dialog.getByRole('button',{name:'Close',exact:true});
 const modelButton=page.getByTestId('model-3d-preview');
 await page.locator('#model-race-choice').selectOption('centauri');
 const ids=await page.locator('#vorchan-model-choice option').evaluateAll(os=>os.map(o=>o.value));
 const cases=['attack-cruiser-rc2','sentri','larisi'].filter(id=>ids.includes(id));
 assert.equal(cases.length,3,'Expected ship, fighter and craft preview cases');
 for(const id of cases){
  await page.locator('#vorchan-model-choice').selectOption(id);
  for(const method of ['mouse','escape','keyboard','native-close','backdrop','mouse']){
   await preview.click();
   await dialog.waitFor({state:'visible'});
   assert.equal(await dialog.count(),1);
   assert.ok(await dialog.evaluate(el=>el.matches(':modal')));
   assert.equal(await preview.getAttribute('aria-expanded'),'true');
   await dialog.locator('.showcase-scs-content').evaluate(el=>{el.scrollTop=el.scrollHeight;});
   if(method==='mouse'){
    const b=await close.boundingBox();assert.ok(b&&b.width>=44&&b.height>=44);
    const point={x:b.x+b.width/2,y:b.y+b.height/2};
    assert.ok(await close.evaluate((el,p)=>el.contains(document.elementFromPoint(p.x,p.y)),point),'Close is obscured');
    await page.mouse.click(point.x,point.y);
   }else if(method==='escape')await page.keyboard.press('Escape');
   else if(method==='keyboard'){await close.focus();await page.keyboard.press('Enter');}
   else if(method==='native-close')await dialog.evaluate(el=>el.close());
   else await page.mouse.click(1,1);
   await dialog.waitFor({state:'detached',timeout:4000});
   assert.equal(await preview.getAttribute('aria-expanded'),'false');
   assert.equal(await page.evaluate(()=>document.querySelectorAll(':modal').length),0);
   assert.equal(await page.evaluate(()=>document.documentElement.style.overflow),beforeOverflow);
   assert.ok(await preview.evaluate(el=>el===document.activeElement),'Focus not restored');
   console.log('PASS desktop '+id+' '+method);
  }
 }
 // Repeat with an existing WebGL viewport; closing must not recreate it.
 await page.locator('#vorchan-model-choice').selectOption('attack-cruiser-rc2');
 await modelButton.click();
 const canvas=page.locator('.model-showcase-canvas canvas');await canvas.waitFor();
 await page.locator('.model-viewer-status').filter({hasText:'drag to rotate'}).waitFor({timeout:60000});
 // The actual camera and grid labels share the tactical -Z bow convention.
 const modelHost=page.locator('.model-showcase-canvas');
 const forward=modelHost.locator('[data-grid-direction="forward"]'),aft=modelHost.locator('[data-grid-direction="aft"]');
 async function assertForwardView(){
  await page.waitForFunction(()=>{const y=Number(document.querySelector('.model-showcase-canvas')?.dataset.cameraAzimuth);return Number.isFinite(y)&&Math.abs(Math.abs(y)-Math.PI)<1e-5;});
  assert.equal(await forward.textContent(),'Forward');assert.equal(await aft.textContent(),'Aft');
  assert.equal(await forward.getAttribute('data-world-z'),'-36');assert.equal(await aft.getAttribute('data-world-z'),'36');
  assert.ok(await forward.isVisible());assert.ok(await aft.isVisible());
  assert.ok((await forward.boundingBox()).y>(await aft.boundingBox()).y,'Forward marker should be nearer the viewer on the grid');
 }
 await assertForwardView();
 // Exercise the live renderer and real OrbitControls pointer capture, not an unloaded canvas.
 await canvas.scrollIntoViewIfNeeded();
 const box=await canvas.boundingBox();assert.ok(box&&box.width>0&&box.height>0);
 assert.ok(box.y+box.height/2>=0&&box.y+box.height/2<900,'Live canvas drag must be inside the viewport');
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
 await page.mouse.move(box.x+box.width/2+45,box.y+box.height/2+12,{steps:5});await page.mouse.up();
 await page.waitForFunction(()=>Math.abs(Math.abs(Number(document.querySelector('.model-showcase-canvas')?.dataset.cameraAzimuth))-Math.PI)>.05);
 await page.getByRole('button',{name:'Reset Forward View',exact:true}).click();await assertForwardView();
 const azimuth=await modelHost.getAttribute('data-camera-azimuth');await sleep(250);assert.equal(await modelHost.getAttribute('data-camera-azimuth'),azimuth,'Viewer must not auto-rotate');
 // Changing models starts bow-on even after the previous model was orbited.
 await canvas.scrollIntoViewIfNeeded();const again=await canvas.boundingBox();await page.mouse.move(again.x+again.width/2,again.y+again.height/2);await page.mouse.down();await page.mouse.move(again.x+again.width/2+70,again.y+again.height/2,{steps:5});await page.mouse.up();
 await page.waitForFunction(()=>Math.abs(Math.abs(Number(document.querySelector('.model-showcase-canvas')?.dataset.cameraAzimuth))-Math.PI)>.05);
 await page.locator('#vorchan-model-choice').selectOption('sentri');await page.locator('.model-viewer-status').filter({hasText:'drag to rotate'}).waitFor({timeout:60000});await assertForwardView();
 await page.locator('#vorchan-model-choice').selectOption('attack-cruiser-rc2');await page.locator('.model-viewer-status').filter({hasText:'drag to rotate'}).waitFor({timeout:60000});await assertForwardView();
 const handle=await canvas.elementHandle();
 // A real wheel gesture over the canvas must scroll the document, not zoom.
 async function checkWheel(view=canvas){
  await view.evaluate(el=>el.scrollIntoView({block:'center'}));
  const b=await view.boundingBox();assert.ok(b);
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
  const y=await page.evaluate(()=>scrollY),zoom=await view.evaluate(el=>el.parentElement.dataset.cameraZoom);
  const max=await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
  assert.ok(max>0,'Document must be scrollable');
  await page.mouse.wheel(0,y<max-10?160:-160);
  await page.waitForFunction(y=>Math.abs(scrollY-y)>5,y);
  assert.equal(await view.evaluate(el=>el.parentElement.dataset.cameraZoom),zoom,'Normal wheel changed model zoom');
  await view.evaluate(el=>el.scrollIntoView({block:'center'}));
  const p=await view.boundingBox();await page.mouse.move(p.x+p.width/2,p.y+p.height/2);
  const before=await page.evaluate(()=>scrollY);
  await page.keyboard.down('Shift');try{await page.mouse.wheel(0,-120);}finally{await page.keyboard.up('Shift');}
  await page.waitForFunction(({selector,z})=>Number(document.querySelector(selector).dataset.cameraZoom)>Number(z),{selector:view===canvas?'.model-showcase-canvas':'.map3d-viewport',z:zoom});
  assert.equal(await page.evaluate(()=>scrollY),before,'Shift zoom scrolled the page');
 }
 await checkWheel();
 for(const method of ['mouse','escape','mouse','escape']){
  await preview.click();await dialog.waitFor();
  assert.equal(await page.locator('.model-viewer-wrap').getAttribute('data-model-paused'),'true');
  assert.equal(await canvas.isVisible(),false,'The WebGL canvas must not remain composited under the SCS');
  assert.equal(await page.locator('.model-viewer-wrap').evaluate(el=>el.inert),true);
  if(method==='mouse'){const b=await close.boundingBox();await page.mouse.click(b.x+b.width/2,b.y+b.height/2);}
  else await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached',timeout:4000});
  assert.equal(await page.locator('.model-viewer-wrap').getAttribute('data-model-paused'),'false');
  await canvas.waitFor({state:'visible'});
  assert.equal(await page.locator('.model-viewer-wrap').evaluate(el=>el.inert),false);
  assert.ok(await handle.evaluate(el=>el===document.querySelector('.model-showcase-canvas canvas')));
  assert.notEqual(await page.evaluate(()=>getComputedStyle(document.documentElement).overflowY),'hidden');
  await checkWheel();
 }
 await modelButton.click();
 // The Worker preview serves dist, not source-only Vite fixtures.
 // Keep the real application checks on the Worker, and run the exact map
 // fixture against a separate Vite server only when it is unavailable there.
 const fixturePath='/tests/fixtures/viewer-scroll.html';
 let fixtureOrigin='http://127.0.0.1:5173';
 const fixtureAvailable=async origin=>{try{const res=await fetch(origin+fixturePath,{signal:AbortSignal.timeout(1000)});return res.ok&&(await res.text()).includes('viewer-scroll.jsx');}catch{return false;}};
 if(!await fixtureAvailable(fixtureOrigin)){
  fixtureOrigin='http://127.0.0.1:5176';
  fixtureServer=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5176','--strictPort'],{stdio:'inherit'});
  let ready=false;for(let i=0;i<60;i++){if(fixtureServer.exitCode!==null)throw Error('Fixture Vite exited');if(await fixtureAvailable(fixtureOrigin)){ready=true;break;}await sleep(500);}
  assert.ok(ready,'Map wheel fixture server did not start');
 }
 await page.goto(fixtureOrigin+fixturePath);
 const mapCanvas=page.locator('.map3d-viewport canvas');await mapCanvas.waitFor({state:'visible'});
 await page.waitForFunction(()=>Number(document.querySelector('.map3d-viewport')?.dataset.cameraZoom)>0);
 await checkWheel(mapCanvas);
 const afterWheel=Number(await page.locator('.map3d-viewport').getAttribute('data-camera-zoom'));
 await page.getByRole('button',{name:'+ Zoom In',exact:true}).click();
 await page.waitForFunction(z=>Number(document.querySelector('.map3d-viewport').dataset.cameraZoom)>z,afterWheel);
 assert.deepEqual(errors,[]);
 console.log('PASS desktop dismissal '+(chrome?'Google Chrome':isWebKit?'WebKit':'Chromium')+' '+process.platform);
}finally{fixtureServer?.kill();await browser.close();}
