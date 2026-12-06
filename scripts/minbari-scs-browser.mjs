import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),page=await browser.newPage({viewport:{width:1280,height:1000}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));await mkdir('browser-screens/minbari',{recursive:true});
try{
 for(const [slug,systems,flyers] of [['sharlin',43,4],['tinashi',26,2],['tigara',33,2],['letann',23,2],['leshath',32,2],['morshin',24,2],['shantavi',22,2]]){
  await page.goto('http://127.0.0.1:5173/tests/fixtures/minbari-scs-fixture.html?ship='+slug);
  const mount=({tigara:'md_4',leshath:'fu_1',letann:'fu_1',morshin:'fu_1',shantavi:'il_1'})[slug]??'laser_1',sheet=page.locator('svg.live-scs-page'),hot=sheet.locator('[data-scs-component="'+mount+'"]'),marks=sheet.locator('g > rect[fill="#df1538"]');
  await sheet.locator('g.scs-font-artwork').waitFor({state:'attached',timeout:30000});
  assert.equal(await sheet.getAttribute('viewBox'),'0 0 612 792');
  assert.equal(await sheet.locator('[data-scs-component]').count(),systems);
  assert.equal(await sheet.locator('[data-flyer-purchased="false"]').count(),16);
  assert.equal(await sheet.locator('[data-flyer-slot]').count(),flyers*16);
  await page.locator('#damage-toggle').click();assert.equal(await marks.count(),5);
  assert.equal(await sheet.locator('[data-flyer-slot][data-marked="true"]').count(),3);
  const [x,y,r,d]=await page.evaluate(()=>window.expectedRect);for(const [key,val] of Object.entries({x,y,width:r-x,height:d-y}))assert.equal(Number(await marks.first().getAttribute(key)),val);
  await hot.locator('rect').first().click();
  const inspector=page.locator('[data-selected-component="'+mount+'"]');
  assert.match(await inspector.innerText(),slug==='shantavi'?/Damage 2\/11/:['sharlin','tinashi'].includes(slug)?/Damage 2\/10/:/Damage 2\/8/);
  if(slug==='tigara'){assert.match(await inspector.innerText(),/Molecular Disruptor/);assert.match(await sheet.textContent(),/Modes: R/);assert.doesNotMatch(await sheet.textContent(),/Modes: R, P/);}
  await inspector.getByRole('button',{name:'Open Power Controls'}).click();assert.equal(await page.locator('#focused').textContent(),'power:'+mount);
  await page.locator('#phase-toggle').click();await inspector.getByRole('button',{name:'Open Weapon Orders'}).click();assert.equal(await page.locator('#focused').textContent(),'fire_commit:'+mount);
  await page.locator('#owner-toggle').click();assert.equal(await inspector.getByRole('button').count(),0);
  const sensor=sheet.locator('[data-scs-component="sensors"]');await sensor.focus();await sensor.press('Enter');assert.equal(await page.locator('[data-selected-component="sensors"]').count(),1);
  for(const [width,height] of [[390,844],[852,393],[1280,1000]]){await page.setViewportSize({width,height});const b=await sheet.boundingBox(),p=await page.locator('.scs-diagram-dialog').boundingBox();assert.ok(b.width>0&&b.height>0&&b.x>=p.x-2&&b.x+b.width<=p.x+p.width+2,slug+' clipped');}
  await page.screenshot({path:'browser-screens/minbari/'+slug+'.png'});console.log('PASS '+slug+' live original SCS, source damage geometry, Flyer overlays and selection');
 }

 // Exercise the actual public viewer and its loader, rather than relying on
 // the existence of a catalogue record or a successful HTTP asset audit.
 await page.goto('http://127.0.0.1:5173/');
 await page.locator('#model-race-choice').selectOption('minbari');
 const carrierOptions=await page.locator('#vorchan-model-choice option').evaluateAll(options=>options.map(o=>o.value).filter(id=>id.startsWith('minbari-morshin')));
 assert.deepEqual(carrierOptions,['minbari-morshin-v2-2e-sf']);
 for(const [id,slug,sheetUrl] of [
  ['minbari-sharlin-v3-2e-sf','sharlin','/images/sharlin-v3-schematic.svg'],
  ['minbari-tinashi-v3-2e-sf','tinashi','/images/tinashi-v3-schematic.svg'],
  ['minbari-tigara-v2-2e-sf','tigara','/images/tigara-v2-schematic.svg'],
  ['minbari-letann-v2-2e-sf2','letann','/images/letann-v2-schematic.svg'],
  ['minbari-leshath-v2-2e-sf','leshath','/images/leshath-v2-schematic.svg'],
  ['minbari-morshin-v2-2e-sf','morshin','/images/morshin-v2-schematic.svg'],
  ['minbari-shantavi-v2-2e-sf','shantavi','/images/shantavi-v2-schematic.svg'],
  ['nial','nial','/images/nial-v3-schematic.svg'],
  ['tishat','tishat','/images/tishat-v2-schematic.svg']
 ]){
  await page.locator('#vorchan-model-choice').selectOption(id);
  await page.getByTestId('model-scs-preview').click();
  const dialog=page.getByRole('dialog'),svg=dialog.locator('svg.live-scs-page');
  if(['nial','tishat'].includes(slug)){await dialog.getByRole('img',{name:(slug==='nial'?'Nial Heavy Fighter':'Tishat Medium Fighter')+' generated reference sheet'}).waitFor();await dialog.getByRole('button',{name:'View Original FCS',exact:true}).click();}
  await svg.locator('g.scs-font-artwork').waitFor({state:'attached',timeout:30000});
  assert.equal(await dialog.getByRole('link',{name:'Open SVG',exact:true}).getAttribute('href'),sheetUrl);
  assert.equal(await svg.getAttribute('viewBox'),'0 0 612 792');
  await page.screenshot({path:'browser-screens/minbari/'+slug+'-preview-sheet.png'});
  if(['nial','tishat'].includes(slug)){await dialog.getByRole('button',{name:'View Fighter Data',exact:true}).click();await dialog.getByRole('img',{name:(slug==='nial'?'Nial Heavy Fighter':'Tishat Medium Fighter')+' generated reference sheet'}).waitFor();}
  await dialog.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByTestId('model-3d-preview').click();
  const status=page.locator('.model-viewer-status');
  await page.waitForFunction(()=>/drag to rotate.*scroll to zoom/i.test(document.querySelector('.model-viewer-status')?.textContent??''),{},{timeout:90000});
  const canvas=page.locator('.model-showcase-canvas canvas');
  await canvas.waitFor({state:'visible'});
  const dimensions=await canvas.evaluate(el=>({width:el.width,height:el.height}));
  assert.ok(dimensions.width>0&&dimensions.height>0,slug+' empty canvas');
  // Inspect loaded geometry and material data using the production asset loader.
  const details=await page.evaluate(async modelId=>{
   const {SHOWCASE_MODELS}=await import('/shared/ship-assets.mjs');
   const {acquireModelAsset}=await import('/src/model-loaders.js');
   const model=SHOWCASE_MODELS.find(m=>m.id===modelId),lease=acquireModelAsset(model);
   try{
    const scene=await lease.ready;let meshes=0,vertices=0,coloured=0,mapped=0;
    scene.traverse(o=>{if(o.isMesh){meshes++;vertices+=o.geometry.attributes.position?.count??0;const materials=Array.isArray(o.material)?o.material:[o.material];if(o.geometry.attributes.color||materials.some(m=>m?.color))coloured++;if(materials.some(m=>m?.map))mapped++;}});
    return {url:model.url,format:model.format,meshes,vertices,coloured,mapped};
   }finally{lease.release();}
  },id);
  assert.equal(details.format,'glb-gzip');assert.ok(details.url.includes('minbari-'+slug+'-textured.glb.gz'));
  assert.ok(details.meshes>0&&details.vertices>0&&details.coloured+details.mapped>0,slug+' missing geometry/materials');
  for(const [width,height] of [[390,844],[852,393],[1280,1000]]){
   await page.setViewportSize({width,height});
   // CSS layout and the ResizeObserver drawing-buffer update are asynchronous.
   // Wait for the real canvas to fit the viewport and match the host size.
   await page.waitForFunction(()=>{
    const el=document.querySelector('.model-showcase-canvas canvas'),host=el?.parentElement;
    if(!host)return false;
    const b=el.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,2);
    return b.width>0&&b.height>0&&b.left>=-2&&b.right<=innerWidth+2&&Math.abs(el.width-host.clientWidth*ratio)<=2&&Math.abs(el.height-host.clientHeight*ratio)<=2;
   },{},{timeout:15000});
   const bounds=await canvas.boundingBox();
   assert.ok(bounds.width>0&&bounds.height>0&&bounds.x>=-2&&bounds.x+bounds.width<=width+2,slug+' viewer clipped');
   await canvas.screenshot({path:'browser-screens/minbari/'+slug+'-model-'+width+'.png'});
  }
  await page.getByTestId('model-3d-preview').click();
  console.log('PASS '+slug+' actual WebGL viewer and original preview sheet '+JSON.stringify(details));
 }
 await page.locator('#vorchan-model-choice').selectOption('minbari-flyer');await page.getByTestId('model-scs-preview').click();const flyer=page.getByRole('dialog');await flyer.getByRole('img',{name:'Minbari Combat Flyer control card'}).waitFor();assert.equal(await flyer.locator('[data-craft-damage-box]').count(),16);assert.equal(await flyer.locator('image').count(),0);await flyer.getByRole('button',{name:'Close',exact:true}).click();
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
