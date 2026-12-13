import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const dir='browser-screens/jump-point';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1100,height:850}}),errors=[],textureRequests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.url().endsWith('/gold-jump-vortex-v1.jpg'))textureRequests.push(r.status());});
 await page.goto('http://127.0.0.1:5173/tests/fixtures/jump-point.html');
 await page.waitForFunction(()=>window.sample?.jumpVortices[0]?.textureLoaded&&window.sample.jumpVortices[0].scale===1);
 await page.getByRole('button',{name:'Find Gold Vortex',exact:true}).click();
 await page.locator('#activate').click();await page.waitForFunction(()=>window.sample?.jumpVortices[0]?.status==='open');
 const original=await page.evaluate(()=>window.sample.jumpVortices[0]);assert.equal(original.triangles,6144);assert.deepEqual(textureRequests,[200]);
 const before=await page.locator('.map3d-viewport canvas').screenshot();
 await page.locator('#refresh').click();await page.waitForFunction(t=>window.sample.jumpVortices[0].time>t+1,original.time);
 const after=await page.locator('.map3d-viewport canvas').screenshot();assert.notDeepEqual(before,after,'the rendered shader must visibly animate');
 assert.equal((await page.evaluate(()=>window.sample.jumpVortices[0])).materialId,original.materialId,'polling retains the vortex');
 await page.screenshot({path:dir+'/open.png'});
 await page.locator('#close').click();await page.waitForFunction(()=>window.sample?.jumpVortices[0]?.status==='closing');await page.waitForFunction(()=>window.sample?.jumpVortices.length===0);
 await page.locator('#reopen').click();await page.waitForFunction(()=>window.sample?.jumpVortices[0]?.status==='open');assert.equal((await page.evaluate(()=>window.sample.jumpVortices[0])).scale,1);
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>window.sample?.jumpVortices[0]?.time===0);
 await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForFunction(()=>window.sample?.jumpVortices[0]?.time>0);
 await page.locator('#arrive').click();await page.waitForFunction(()=>window.sample?.jumpVortices.some(p=>p.colour==='blue'&&p.scale>.5));
 await page.screenshot({path:dir+'/blue-arrival.png'});await page.locator('#refresh').click();await page.waitForFunction(()=>window.sample?.jumpVortices.length===0);
 await page.locator('#refresh').click();await page.waitForTimeout(250);assert.equal((await page.evaluate(()=>window.sample.jumpVortices)).length,0,'a snapshot refresh must not replay a completed arrival');
 await page.locator('#unmount').click();await page.waitForFunction(()=>!document.querySelector('.map3d-viewport canvas'));
 assert.deepEqual(errors,[]);await writeFile(dir+'/results.json',JSON.stringify({status:'passed',triangles:original.triangles,textureRequests,errors},null,2));
}finally{await browser.close();}
