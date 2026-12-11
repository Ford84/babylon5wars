import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const dir='browser-screens/centauri-stage8c';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}});const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(const name of ['lias','dargan']){
  await page.goto('http://127.0.0.1:5173/tests/fixtures/centauri-stage8c-scs.html?ship='+name);
  const dialog=page.getByRole('dialog'),svg=dialog.locator('svg.live-scs-page');
  await svg.locator('g.scs-font-artwork').waitFor({state:'attached'});
  assert.equal(await svg.getAttribute('viewBox'),'0 0 612 792');
  assert.equal(await svg.locator('g > rect[fill="#df1538"]').count(),0);
  await page.locator('#damage-toggle').click();
  assert.equal(await svg.locator('g > rect[fill="#df1538"]').count(),4);
  const box=svg.locator('g > rect[fill="#df1538"]').first();
  const [x,y,r,d]=await page.evaluate(()=>window.expectedDamageRect);
  for(const [k,v] of Object.entries({x,y,width:r-x,height:d-y}))assert.equal(Number(await box.getAttribute(k)),v);
  if(name==='lias'){
   const markers=svg.locator('[data-cargo-flyer-slot="1"] rect');assert.equal(await markers.count(),3);
   const rects=await page.evaluate(()=>window.expectedCargoRects);
   for(let i=0;i<rects.length;i++){
    const [x,y,r,d]=rects[i];for(const [k,v] of Object.entries({x,y,width:r-x,height:d-y}))assert.equal(Number(await markers.nth(i).getAttribute(k)),v);
   }
   const model=await page.evaluate(()=>window.modelAudit());
   assert.equal(model.url,'/models/ships/centauri-lias.glb.gz');assert.equal(model.mapSize,8.75);assert.ok(model.triangles>0&&model.size.every(n=>n>0));
   console.log('PASS Lias actual model loader '+JSON.stringify(model));
  }else assert.equal(await svg.locator('[data-craft-track="ordinaryShuttles"][data-marked="true"]').count(),3);
  for(const [width,height] of [[390,844],[852,393],[1280,900]]){
   await page.setViewportSize({width,height});
   const b=await svg.boundingBox(),p=await dialog.locator('.scs-diagram-dialog').boundingBox();
   assert.ok(b.width>0&&b.height>0&&b.x>=p.x-2&&b.x+b.width<=p.x+p.width+2);
  }
  await page.screenshot({path:dir+'/'+name+'.png'});await page.locator('#damage-toggle').click();
  assert.equal(await svg.locator('g > rect[fill="#df1538"]').count(),0);
  console.log('PASS '+name+' original editable SCS, ship and shuttle marks, three viewport sizes');
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
