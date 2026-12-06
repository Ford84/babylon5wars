// Manual comprehensive graphical audit. Start Vite first. Not a model-import gate.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {SHOWCASE_MODELS, hullModel} from '../shared/ship-assets.mjs';
import {shipRaceId} from '../shared/ship-races.mjs';

const root=process.env.AUDIT_BASE_URL||'http://127.0.0.1:5173';
const dir=process.env.AUDIT_SCREEN_DIR||'browser-screens/source-visual';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900}});
const reports=[],errors=[];
page.on('pageerror',e=>errors.push(String(e)));
const name=id=>id.replace(/[^a-z0-9_-]/gi,'-');
const close=(a,b,t=.001)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=t;
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
async function run(id,kind,fn){
 const start=errors.length;
 try{const details=await fn();assert.equal(errors.length,start,'Browser errors during check');reports.push({id,kind,status:'render-check-passed',sourceArt:'unverified',...details});}
 catch(e){reports.push({id,kind,status:'failed',error:String(e),sourceArt:'unverified'});await page.screenshot({path:dir+'/'+name(id)+'-'+kind+'-failure.png'}).catch(()=>{});}
}
try{
 for(const h of HULL_PROFILES){
  const id=h.id;
  if(h.verification?.liveScsPending===true){reports.push({id,kind:'sheet',status:'unverified',reason:'live sheet pending'});}
  else await run(id,'sheet',async()=>{
   await page.goto(root+'/tests/fixtures/stage2-acceptance.html?ship='+encodeURIComponent(id));
   await page.setViewportSize({width:1280,height:900});
   const sheet=page.locator('svg.live-scs-page').first(),art=sheet.locator('g.scs-font-artwork');
   await art.waitFor({state:'attached',timeout:30000});
   await page.evaluate(()=>document.fonts.ready);
   assert.equal(await sheet.getAttribute('viewBox'),'0 0 612 792');
   const marks=sheet.locator('g > rect[fill="#df1538"]');assert.equal(await marks.count(),0);
   await sheet.screenshot({path:dir+'/'+name(id)+'-sheet.png',animations:'disabled'});
   await page.locator('#damage-all').click();
   assert.ok(await marks.count()>0,'No damage marks');
   const rects=await marks.evaluateAll(nodes=>nodes.map(n=>['x','y','width','height'].map(k=>Number(n.getAttribute(k)))));
   assert.ok(rects.every(([x,y,w,h])=>[x,y,w,h].every(Number.isFinite)&&x>=0&&y>=0&&w>0&&h>0&&x+w<=612.01&&y+h<=792.01));
   await sheet.screenshot({path:dir+'/'+name(id)+'-damage.png',animations:'disabled'});
   await page.locator('#damage-all').click();assert.equal(await marks.count(),0);
   return {damageRects:rects};
  });
  const model=hullModel(id);
  if(!model?.url||model.format==='token'){reports.push({id,kind:'tactical',status:'unverified',reason:'No assigned 3D model'});continue;}
  await run(id,'tactical',async()=>{
   await page.goto(root+'/tests/fixtures/stage2-acceptance.html?mode=candidate-tactical&ship='+encodeURIComponent(id));
   await page.waitForFunction(id=>window.renderAudit?.some(u=>u.id===id&&u.meshCount>0),id,{timeout:120000});
   const initial=await page.evaluate(id=>window.renderAudit.find(u=>u.id===id),id);
   assert.equal(initial.renderedUrl,model.url);assert.ok(initial.extent>0&&Number.isFinite(initial.extent));
   assert.ok(close(initial.x,initial.anchor.x)&&close(initial.z,initial.anchor.z));
   const views=[];
   for(let f=0;f<6;f++){
    const target=initial.yaw-f*Math.PI/3;
    await page.locator('#candidate-face-'+f).click();
    await page.waitForFunction(({id,target})=>{const yaw=window.renderAudit?.find(u=>u.id===id)?.yaw;return Number.isFinite(yaw)&&Math.abs(Math.atan2(Math.sin(yaw-target),Math.cos(yaw-target)))<.001;},{id,target},{timeout:20000});
    const row=await page.evaluate(id=>window.renderAudit.find(u=>u.id===id),id);
    assert.ok(close(angle(row.yaw,target),0));for(const k of ['x','z','extent'])assert.ok(close(row[k],initial[k]),k+' drift');
    assert.equal(row.renderedUrl,initial.renderedUrl);assert.equal(row.meshCount,initial.meshCount);
    await page.locator('.map3d-viewport canvas').screenshot({path:dir+'/'+name(id)+'-facing-'+f+'.png'});
    views.push(row);
   }
   return {url:model.url,explicitAsset:Boolean(h.modelUrl),views};
  });
 }
 for(const m of SHOWCASE_MODELS){
  if(!m.url||m.format==='token'){reports.push({id:m.id,kind:'showcase',status:'unverified',reason:'No 3D asset'});continue;}
  await run(m.id,'showcase',async()=>{
   await page.goto(root+'/');
   await page.locator('#model-race-choice').selectOption(shipRaceId(m));
   await page.locator('#vorchan-model-choice').selectOption(m.id);
   await page.getByTestId('model-3d-preview').click();
   await page.locator('.model-viewer-status').filter({hasText:'drag to rotate'}).waitFor({timeout:60000});
   const canvas=page.locator('.model-showcase-canvas canvas');await canvas.waitFor({state:'visible'});
   await canvas.scrollIntoViewIfNeeded();const box=await canvas.boundingBox();assert.ok(box.width>0&&box.height>0);
   for(let i=0;i<3;i++){
    await canvas.screenshot({path:dir+'/'+name(m.id)+'-showcase-'+i+'.png'});
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+90,box.y+box.height/2+25,{steps:8});await page.mouse.up();
   }
   if(!m.sheetPending&&await page.getByTestId('model-scs-preview').count()){
    await page.getByTestId('model-scs-preview').click();const dialog=page.getByRole('dialog');
    const original=dialog.getByRole('button',{name:'View Original FCS',exact:true});if(await original.count())await original.click();
    const sheet=dialog.locator('svg.live-scs-page').first();
    if(await sheet.count()){await sheet.locator('g.scs-font-artwork').waitFor({state:'attached',timeout:30000});await sheet.screenshot({path:dir+'/'+name(m.id)+'-showcase-sheet.png'});}
   }
   return {url:m.url};
  });
 }
}finally{
 await writeFile(dir+'/results.json',JSON.stringify({reports,errors,complete:false,unverified:['absolute artistic nose orientation and silhouette','colour and texture fidelity to independently approved source','source sheet pixel differences require PDF audit']},null,2));
 await browser.close();
}
assert.equal(errors.length,0);assert.ok(reports.every(r=>r.status!=='failed'),JSON.stringify(reports.filter(r=>r.status==='failed')));
