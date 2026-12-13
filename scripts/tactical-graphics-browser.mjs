import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('browser-screens',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1024,height:768},deviceScaleFactor:2});
page.setDefaultTimeout(45000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://127.0.0.1:5173/tests/fixtures/tactical-graphics.html');
 const map=page.locator('.map3d-viewport');
 await map.locator('canvas').waitFor();
 const data=()=>map.evaluate(e=>({...e.dataset}));
 await page.waitForFunction(()=>Number(document.querySelector('.map3d-viewport')?.dataset.terrainAnimationObjects)>0);
 let d=await data();assert.equal(d.tacticalGraphics,'performance');assert.ok(Number(d.renderPixelRatio)<=1);assert.equal(d.terrainActiveAnimations,'0');assert.equal(d.terrainAnimationFrames,'0');assert.equal(d.terrainMeteorDetailed,'0');assert.ok(Number(d.terrainMeteorRocks)>0);
 await page.screenshot({path:'browser-screens/terrain-performance-overview.png'});
 for(let i=0;i<10;i++)await page.getByRole('button',{name:'+ Zoom In',exact:true}).click();
 // Pan/focus is independently validated by the spatial-batch unit tests. With a close camera, visible effects only may animate.
 await page.waitForFunction(()=>Number(document.querySelector('.map3d-viewport')?.dataset.terrainHexPixels)>=100);
 await page.getByRole('button',{name:'Show Whole Map',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.terrainActiveAnimations==='0');
 const frames=(await data()).terrainAnimationFrames;await page.waitForTimeout(500);assert.equal((await data()).terrainAnimationFrames,frames);
 await page.getByLabel('Tactical Graphics Quality').selectOption('high');
 await page.waitForFunction(()=>document.querySelector('.map3d-viewport')?.dataset.tacticalGraphics==='high');
 assert.ok(Number((await data()).terrainMeteorRocks)>Number(d.terrainMeteorRocks));
 await map.locator('canvas').evaluate(el=>el.dispatchEvent(new Event('webglcontextlost',{cancelable:true})));
 await page.getByRole('status').filter({hasText:'Graphics recovery requested'}).waitFor();
 assert.deepEqual(errors,[]);console.log('PASS performance graphics, terrain overview sleeping, quality switching and context-loss recovery');
}finally{await browser.close();}
