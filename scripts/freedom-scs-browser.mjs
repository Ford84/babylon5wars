import {MAP_MODEL_SCALE} from '../shared/map-unit-layout.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('browser-screens/freedom',{recursive:true});
const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.error('Browser error:',e.message);});
const url='http://127.0.0.1:5173/tests/fixtures/freedom-scs-fixture.html';
try{
 await page.goto(url);
 const dialog=page.getByRole('dialog'),sheet=dialog.locator('svg.live-scs-page').first();
 await sheet.locator('g.scs-font-artwork').waitFor({state:'attached'});
 assert.equal(await sheet.getAttribute('viewBox'),'0 0 612 792');
 // Compare the actual rendered vector artwork against the reviewed editable source.
 await page.evaluate(()=>document.fonts.ready);
 const audit=await sheet.evaluate(async svg=>{
  const response=await fetch('/images/civilian-freedom-station-2258-live.svg');
  if(!response.ok)throw Error('Reviewed artwork unavailable');
  const source=new DOMParser().parseFromString(await response.text(),'image/svg+xml').documentElement;
  const live=svg.querySelector('g.scs-font-artwork');
  const tags=['path','rect','polygon','polyline','line','circle','ellipse','image','text','tspan','use'];
  const counts=root=>Object.fromEntries(tags.map(tag=>[tag,root.querySelectorAll(tag).length]));
  const geometry=['d','points','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','width','height','transform'];
  const shapes=root=>Array.from(root.querySelectorAll(tags.filter(t=>t!=='text'&&t!=='tspan').join(',')),n=>[n.localName,...geometry.map(a=>n.getAttribute(a))]);
  const bounds=live.getBBox(),rect=svg.getBoundingClientRect();
  return {sourceCounts:counts(source),liveCounts:counts(live),sameGeometry:JSON.stringify(shapes(source))===JSON.stringify(shapes(live)),bounds:[bounds.x,bounds.y,bounds.width,bounds.height],ratio:rect.width/rect.height,textCount:live.querySelectorAll('text').length,glyphCount:live.querySelectorAll('use').length};
 });
 assert.deepEqual(audit.liveCounts,audit.sourceCounts);
 assert.ok(audit.sameGeometry,'Rendered component and arc geometry differs from reviewed source');
 assert.ok(audit.textCount===0&&audit.glyphCount>0&&audit.bounds.every(Number.isFinite));
 assert.ok(audit.bounds[2]>0&&audit.bounds[3]>0);
 assert.ok(Math.abs(audit.ratio-612/792)<0.02,'SCS aspect ratio distorted');
 await sheet.screenshot({path:'browser-screens/freedom/intact-sheet.png'});
 await page.screenshot({path:'browser-screens/freedom/intact.png'});
 await page.locator('#damage-toggle').click();
 assert.ok(await sheet.locator(':scope > g > rect[fill="#df1538"]').count()>0);
 await page.screenshot({path:'browser-screens/freedom/damaged.png'});
 await page.setViewportSize({width:390,height:844});
 await sheet.screenshot({path:'browser-screens/freedom/mobile-sheet.png'});
 await page.screenshot({path:'browser-screens/freedom/mobile.png'});
 await page.setViewportSize({width:1280,height:800});
 // Stage 9C: exercise live updates without remounting the SCS.
 await page.goto(url);
 await sheet.locator('g.scs-font-artwork').waitFor({state:'attached'});
 const bays=dialog.locator('[data-hangar-bay]');
 assert.equal(await bays.count(),8);
 const forward=dialog.locator('[data-hangar-bay="hangar_forward_2"]');
 const checkMarkers=async()=>{
  const expected=await page.evaluate(()=>window.expectedLiveMarkers);
  const actual=await sheet.locator(':scope > g').evaluateAll(groups=>groups.flatMap(g=>{
   const n=g.querySelector(':scope > rect[fill="#df1538"], :scope > polygon[fill="#df1538"]');
   if(!n)return [];
   if(n.localName==='polygon')return [{polygon:n.getAttribute('points')}];
   return [{rect:['x','y','width','height'].map(a=>Number(n.getAttribute(a)))}];
  }));
  assert.equal(actual.length,expected.length);
  for(const [i,b] of expected.entries()){
   if(b.polygon)assert.equal(actual[i].polygon,b.polygon.map(v=>v.join(',')).join(' '));
   else assert.deepEqual(actual[i].rect,[b.rect[0],b.rect[1],b.rect[2]-b.rect[0],b.rect[3]-b.rect[1]]);
  }
 };
 await checkMarkers();
 await page.locator('#stage-next').click();
 await checkMarkers();
 assert.equal(await sheet.locator('[data-blast-ammunition="w_33"]').count(),2);
 assert.equal(await sheet.locator('[data-blast-ammunition="w_34"]').count(),0);
 assert.match(await forward.innerText(),/Mandatory Losses: 2/);
 await sheet.screenshot({path:'browser-screens/freedom/local-damage.png'});
 await page.locator('#stage-next').click();
 await checkMarkers();
 assert.match(await forward.innerText(),/Rate 0/);
 assert.match(await dialog.locator('[data-hangar-bay="hangar_aft_2"]').innerText(),/Rate 6/);
 await sheet.screenshot({path:'browser-screens/freedom/reactor-destroyed.png'});
 await page.locator('#stage-next').click();
 assert.match(await forward.innerText(),/0 Fighters · 0 Shuttles/);
 assert.match(await dialog.locator('[data-hangar-bay="hangar_aft_2"]').innerText(),/6 Fighters · 1 Shuttles/);
 await forward.screenshot({path:'browser-screens/freedom/hangar-casualties.png'});
 await page.goto(url+'?models=1');
 await page.waitForFunction(()=>typeof window.carrierAssetAudit==='function');
 const asset=await page.evaluate(()=>window.carrierAssetAudit());
 assert.equal(asset.url,'/models/freedom-station.glb');
 assert.ok(asset.triangles>0&&asset.size.every(n=>Number.isFinite(n)&&n>0));
 assert.ok(Math.abs(Math.max(...asset.mapExtent)-42)<1e-5);
 await page.getByTestId('model-3d-preview').click();
 await page.locator('.model-viewer-status').filter({hasText:'drag to rotate'}).waitFor({timeout:30000});
 await page.locator('.model-showcase-canvas canvas').waitFor({state:'visible'});
 await page.screenshot({path:'browser-screens/freedom/model.png'});
 // Stage 9D: actual tactical renderer, all six facings at a fixed hex.
 await page.goto(url+'?tactical=1');
 await page.waitForFunction(()=>window.stationMapAudit?.some(x=>x.id==='station'&&x.meshCount>0),{},{timeout:60000});
 const readStation=()=>page.evaluate(()=>window.stationMapAudit.find(x=>x.id==='station'));
 const start=await readStation();
 assert.equal(start.url,'/models/freedom-station.glb');
 assert.equal(start.renderedUrl,start.url);
 assert.ok(Math.abs(start.volumeExtent-42*MAP_MODEL_SCALE)<1e-4,JSON.stringify(start));
 assert.deepEqual([start.q,start.r],[10,10]);
 for(let facing=0;facing<6;facing++){
  await page.locator('#face-'+facing).click();
  await page.waitForFunction(({yaw,facing})=>{const row=window.stationMapAudit?.find(x=>x.id==='station');return row&&Math.abs(Math.sin(row.yaw-yaw+facing*Math.PI/3))<1e-5&&Math.abs(Math.cos(row.yaw-yaw+facing*Math.PI/3)-1)<1e-5;},{yaw:start.yaw,facing});
  const row=await readStation();
  assert.equal(row.url,start.url);
  assert.equal(row.renderedUrl,start.renderedUrl);
  assert.deepEqual([row.q,row.r],[10,10]);
  assert.deepEqual(row.anchor,start.anchor);
  assert.ok(row.meshCount>0);
  await page.screenshot({path:'browser-screens/freedom/tactical-facing-'+facing+'.png'});
 }
 assert.deepEqual(errors,[]);
}catch(error){await page.screenshot({path:'browser-screens/freedom/failure.png'}).catch(()=>{});console.error('Browser errors:',errors);throw error;}finally{await browser.close();}
