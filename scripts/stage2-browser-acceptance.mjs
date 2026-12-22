import {MAP_MODEL_SCALE} from '../shared/map-unit-layout.mjs';
import {visualSizeFor} from '../shared/visual-size-catalogue.mjs';
import {hullModel} from '../shared/ship-assets.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {SMALL_CRAFT_ASSETS} from '../shared/ship-assets.mjs';
import {facingYawRadians} from '../shared/ship-facing.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const base='http://127.0.0.1:5173/tests/fixtures/stage2-acceptance.html';
const dir='browser-screens/stage2';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900}});
const errors=[],results=[];
page.on('pageerror',error=>errors.push(error.message));
const close=(a,b,tolerance=1e-5)=>Math.abs(a-b)<=tolerance;
async function check(name,fn){
 try{await fn();results.push({name,passed:true});console.log('PASS '+name);}
 catch(error){results.push({name,passed:false,error:String(error)});console.error('FAIL '+name,error);await page.screenshot({path:dir+'/failure-'+name.replace(/[^a-z0-9-]/gi,'-')+'.png'}).catch(()=>{});}
}
try{
 await page.goto(base);
 await page.waitForFunction(()=>Array.isArray(window.playableHullIds));
 const only=process.argv.find(a=>a.startsWith('--ship='))?.slice(7);
 const sheetOnly=process.argv.includes('--sheet-only');
 const fighter=process.argv.find(a=>a.startsWith('--fighter='))?.slice(10);
 const hulls=fighter?[]:only?[only]:await page.evaluate(()=>window.playableHullIds);
 assert.ok(hulls.length>0||fighter);
 for(const id of hulls)await check('scs-'+id,async()=>{
  await page.goto(base+'?ship='+encodeURIComponent(id));
  await page.setViewportSize({width:1280,height:900});
  const sheet=page.locator('svg.live-scs-page').first();
  if(id==='federation-constellation-v4-2e-st'){
   const art=sheet.locator('g[data-federation-source-sheet="true"]');
   await art.waitFor({state:'attached',timeout:20000});
   assert.equal(await sheet.getAttribute('viewBox'),'0 0 612 792');
   const cells=await art.locator('[data-source-cell]').evaluateAll(ns=>[...new Set(ns.map(n=>n.getAttribute('data-source-cell')))]);
   assert.equal(cells.length,402);
   const marked=art.locator('[data-source-cell][fill="#d62828"]');
   assert.equal(await marked.count(),0);
   await page.locator('#damage-all').click();
   await page.waitForFunction(()=>new Set(Array.from(document.querySelectorAll('[data-federation-source-sheet] [data-source-cell][fill="#d62828"]'),n=>n.getAttribute('data-source-cell'))).size===402);
   await page.screenshot({path:dir+'/'+id+'-damage.png'});
   await page.locator('#damage-all').click();
   await marked.first().waitFor({state:'detached'});
   for(const [width,height] of [[390,844],[852,393],[1280,900]]){
    await page.setViewportSize({width,height});
    const box=await sheet.boundingBox(),dialog=await page.locator('.scs-diagram-dialog').boundingBox();
    assert.ok(box&&dialog&&box.width>0&&box.x>=dialog.x-2&&box.x+box.width<=dialog.x+dialog.width+2,id+' clipped at '+width);
   }
   await page.screenshot({path:dir+'/'+id+'-clean.png'});
   return;
  }
  const art=sheet.locator('g.scs-font-artwork');
  await art.waitFor({state:'attached',timeout:20000});
  assert.equal(await sheet.getAttribute('viewBox'),'0 0 612 792');
  const period=process.argv.find(a=>a.startsWith('--period='))?.slice(9);
  if(period){const notes=await art.locator('text').allTextContents();assert.ok(notes.includes('Service: '+period),'Missing service-period label');assert.ok(!notes.some(t=>t.includes('Unreliable (After')));}
  const fonts=await art.evaluate(async g=>{
   const requests=new Map();
   for(const t of g.querySelectorAll('text')){
    const family=t.getAttribute('font-family')?.split(',')[0]?.trim().replace(/^["']|["']$/g,'');
    if(!family)continue;
    const style=t.getAttribute('font-style')??(family==='City Medium Italic'?'italic':'normal');
    const weight=t.getAttribute('font-weight')??(family==='City'||family==='City Medium'?'500':'400');
    const name=family==='City Medium'?'City':family;
    requests.set(style+' '+weight+' 12px "'+name+'"',name);
   }
   return Promise.all([...requests].map(async ([request,family])=>{
    const faces=await document.fonts.load(request);
    return {request,family,loaded:faces.some(f=>f.status==='loaded'&&f.family.replace(/^["']|["']$/g,'')===family)};
   }));
  });
  assert.ok(fonts.length>0,'No editable text font requests');
  assert.ok(fonts.every(f=>f.loaded),'Missing exact font face: '+JSON.stringify(fonts.filter(f=>!f.loaded)));
  const substitutions=await art.locator('[data-source-font-family]').evaluateAll(nodes=>nodes.map(n=>({source:n.getAttribute('data-source-font-family'),rendered:n.getAttribute('font-family')})));
  for(const f of substitutions){assert.match(f.source,/^[\"']?(Arial|Myriad Pro)[\"']?(?:,|$)/);const dsharda=['narn-dsharda-v1-2e-rp2','narn-dsharda-pulse-v1-2e-rp2'].includes(id);if(dsharda&&['OCR-A BT','Engravers Gothic BT'].includes(f.rendered)){assert.match(f.source,/^[\"']?Arial[\"']?(?:,|$)/);assert.ok(fonts.some(face=>face.family===f.rendered&&face.loaded),'D’Sharda reviewed face must be loaded');}else assert.equal(f.rendered,'City');}
  if(substitutions.length)console.log('Explicit SCS ancillary font substitutions '+id+': '+JSON.stringify([...new Set(substitutions.map(f=>f.source))]));
  const marks=sheet.locator('g > rect[fill="#df1538"], g > polygon[fill="#df1538"]');
  assert.equal(await marks.count(),0);
  await page.locator('#damage-all').click();
  const expected=await page.evaluate(()=>window.expectedRects);
  assert.ok(expected.length>0);
  const actual=await marks.evaluateAll(nodes=>nodes.map(n=>{
   if(n.tagName.toLowerCase()==='polygon'){const p=Array.from(n.points,n=>[n.x,n.y]),xs=p.map(v=>v[0]),ys=p.map(v=>v[1]);return [Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)];}
   return ['x','y','width','height'].map(k=>Number(n.getAttribute(k)));
  }));
  assert.equal(actual.length,expected.length);
  expected.forEach(([x,y,r,b],i)=>{
   assert.ok([x,y,r,b].every(Number.isFinite)&&x>=0&&y>=0&&r<=612&&b<=792&&r>x&&b>y,id+' invalid rectangle '+i);
   assert.ok(actual[i].every((n,j)=>close(n,[x,y,r-x,b-y][j],0.003)),id+' rectangle mismatch '+i);
  });
  await page.screenshot({path:dir+'/'+id+'-damage.png'});
  await page.locator('#damage-all').click();assert.equal(await marks.count(),0);
  for(const [width,height] of [[390,844],[852,393],[1280,900]]){
   await page.setViewportSize({width,height});
   const box=await sheet.boundingBox(),dialog=await page.locator('.scs-diagram-dialog').boundingBox();
   assert.ok(box&&dialog&&box.width>0&&box.x>=dialog.x-2&&box.x+box.width<=dialog.x+dialog.width+2,id+' clipped at '+width);
  }
  await page.screenshot({path:dir+'/'+id+'-clean.png'});
 });
 if(!only&&!fighter)await check('pod-and-white-star-tactical-map',async()=>{
  await page.goto(base+'?mode=map');
  const canvas=page.locator('.map3d-viewport canvas');await canvas.waitFor({state:'visible'});
  await page.waitForFunction(()=>['pod-a','pod-b','carrier','white-star'].every(id=>window.renderAudit?.some(u=>u.id===id)),{},{timeout:60000});
  const get=()=>page.evaluate(()=>({entries:window.renderAudit,anchors:window.expectedAnchors}));
  const initial=await get(),pods=initial.entries.filter(u=>u.assetId==='scion');
  assert.equal(pods.length,2);
  const scion=SMALL_CRAFT_ASSETS.scion;
  for(const p of pods){
   assert.equal(p.url,scion.url,'Wrong registered Scion asset');
   assert.equal(p.renderedUrl,scion.url,'Expected actual Scion model, not fallback');
   assert.ok(p.meshCount>0&&close(p.extent,scion.mapSize*MAP_MODEL_SCALE)&&p.q===10&&p.r===10,'Incorrect Scion footprint or hex: '+JSON.stringify(p));
  }
  assert.ok(close(pods[0].x,pods[1].x)&&close(pods[0].z,pods[1].z),'Same-hex pods must share the horizontal anchor');
  assert.ok(Math.abs(pods[0].y-pods[1].y)>=4-1e-5,'Same-hex pods must be separated vertically');
  for(const u of initial.entries){assert.ok(close(u.anchor.x,initial.anchors[u.id].x)&&close(u.anchor.z,initial.anchors[u.id].z));}
  const whiteStar=initial.entries.find(u=>u.id==='white-star');
  assert.equal(whiteStar.url,'/models/ships/minbari-white-star-textured.glb.gz');
  const whiteStarSize=visualSizeFor(hullProfile('minbari-white-star-v3-2e-sf'),{lookup:hullProfile});
  assert.ok(close(whiteStar.extent,whiteStarSize.mapSize*MAP_MODEL_SCALE,0.05),'White Star must fit its standard tactical footprint: '+JSON.stringify(whiteStar));
  assert.ok(close(whiteStar.yaw,facingYawRadians(3)-Math.PI/2),'White Star must use the negative-X source nose correction');
  assert.ok(close(whiteStar.x,whiteStar.anchor.x)&&close(whiteStar.z,whiteStar.anchor.z),'White Star tactical anchor shifted');
  const handle=await canvas.elementHandle();
  await page.screenshot({path:dir+'/two-pods-same-hex.png'});
  await page.locator('#move-pod').click();
  await page.waitForFunction(()=>window.renderAudit?.find(u=>u.id==='pod-b')?.q===11);
  const moved=await get(),b=moved.entries.find(u=>u.id==='pod-b');
  assert.ok(close(b.x,moved.anchors[b.id].x)&&close(b.z,moved.anchors[b.id].z),'Moved pod not centred on its authoritative hex');
  assert.ok(await handle.evaluate(n=>n===document.querySelector('.map3d-viewport canvas')),'Persistent canvas was replaced');
  await page.screenshot({path:dir+'/pod-moved.png'});
 });
 if(!only&&!fighter)await check('white-star-remaster',async()=>{
  await page.goto(base+'?mode=white-star');await page.waitForFunction(()=>typeof window.whiteStarTextureAudit==='function');
  const report=await page.evaluate(()=>window.whiteStarTextureAudit());
  assert.equal(report.url,'/models/ships/minbari-white-star-textured.glb.gz');
  // The replacement is a seven-image diffuse-textured model, not the previous 4K PBR atlas.
  // Require all decoded texture roles, dimensions and multiplicities; do not merely check one 2K image.
  const expected=['map:512x1024','map:512x2048','map:512x1024','map:512x256','map:256x512','map:512x512','map:512x1024'].sort();
  const actual=report.textures.map(t=>t.role+':'+t.width+'x'+t.height).sort();
  assert.deepEqual(actual,expected,'White Star decoded texture inventory does not match supplied 2K model');
  await page.getByTestId('model-3d-preview').click();
  await page.locator('.model-viewer-status').filter({hasText:'drag to rotate'}).waitFor({timeout:60000});
  const canvas=page.locator('.model-showcase-canvas canvas');await canvas.waitFor({state:'visible'});
  const box=await canvas.boundingBox();assert.ok(box.width>0&&box.height>0);
  for(let i=0;i<3;i++){
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
   await page.mouse.move(box.x+box.width/2+90,box.y+box.height/2+25,{steps:8});await page.mouse.up();
   await page.screenshot({path:dir+'/white-star-remaster-angle-'+i+'.png'});
  }
  await writeFile(dir+'/white-star-textures.json',JSON.stringify(report,null,2));
 });
 if(only&&!sheetOnly)await check('candidate-model-'+only,async()=>{
  await page.goto('http://127.0.0.1:5173/');await page.locator('#model-race-choice').selectOption(await page.evaluate(async id=>{const {shipRaceId}=await import('/shared/ship-races.mjs');const {SHOWCASE_MODELS}=await import('/shared/ship-assets.mjs');return shipRaceId(SHOWCASE_MODELS.find(m=>m.id===id));},only));await page.locator('#vorchan-model-choice').selectOption(only);
  await page.getByTestId('model-3d-preview').click();await page.locator('.model-viewer-status').filter({hasText:hullModel(only)?.format==='token'?'temporary tactical counter (3D model pending)':'drag to rotate'}).waitFor({timeout:60000});
  await page.locator('.model-showcase-canvas canvas').waitFor({state:'visible'});
  const preview=page.locator('.model-showcase-canvas canvas');await preview.scrollIntoViewIfNeeded();
  await preview.screenshot({path:dir+'/'+only+'-model.png'});
 });
 if(only&&!sheetOnly&&["minbari-esharan-v2-2e-sf","minbari-retlata-v2-2e-sf2","minbari-rogata-v2-2e-sf","minbari-shargoti-v2-2e-sf","minbari-torotha-v2-2e-sf","minbari-troligan-v2-2e-sf","minbari-shaveen-v1-2e-rpp","minbari-shaveen-police-leader-v3-2e-v4","minbari-rolatha-v1-2e-rp2"].includes(only))await check('candidate-tactical-'+only,async()=>{
  await page.goto(base+'?mode=candidate-tactical&ship='+encodeURIComponent(only));
  await page.waitForFunction(id=>window.renderAudit?.some(x=>x.id===id&&x.meshCount>0),only,{timeout:120000});
  const initial=await page.evaluate(()=>({row:window.renderAudit[0],model:window.candidateModel}));
  assert.equal(initial.row.assetId,only);assert.equal(initial.row.renderedUrl,initial.model.url);
  assert.ok(Number.isFinite(initial.row.extent)&&initial.row.extent>0);
  assert.ok(close(initial.row.x,initial.row.anchor.x)&&close(initial.row.z,initial.row.anchor.z));
  // Measure the independent registered GLB, retaining the legacy native-scale
  // expectation only where the visual catalogue has no approved category.
  const expected=await page.evaluate(async id=>{
   const THREE=await import('/node_modules/.vite/deps/three.js').catch(()=>import('three'));
   const {hullModel}=await import('/shared/ship-assets.mjs');
   const {acquireModelAsset}=await import('/src/model-loaders.js');
   const model=hullModel(id),lease=acquireModelAsset(model);
   try{
    const source=(await lease.ready).clone(true);
    source.position.set(0,0,0);source.rotation.set(...(model.mapRotation??[0,0,0]));
    source.updateMatrixWorld(true);
    const size=new THREE.Box3().setFromObject(source).getSize(new THREE.Vector3());
    return {nativeExtent:Math.max(size.x,size.z),maxAxisExtent:Math.max(size.x,size.y,size.z),scale:model.mapScale??1,mapSize:model.mapSize};
   }finally{lease.release();}
  },only);
  const size=visualSizeFor(hullProfile(only),{lookup:hullProfile});
  assert.ok(Number.isFinite(expected.nativeExtent)&&expected.nativeExtent>0,'Invalid source geometry');
  const footprint=MAP_MODEL_SCALE*(size&&!size.provisional?size.mapSize*expected.nativeExtent/expected.maxAxisExtent:expected.nativeExtent*expected.scale);
  assert.ok(Number.isFinite(footprint)&&footprint>0,'Invalid registered asset footprint');
  assert.ok(Math.abs(initial.row.extent-footprint)<.05,'Incorrect tactical footprint: '+JSON.stringify({actual:initial.row.extent,expected:footprint,...expected}));
  console.log('CANDIDATE_TACTICAL_FOOTPRINT '+JSON.stringify({id:only,actual:initial.row.extent,expected:footprint,...expected}));
  for(let facing=0;facing<6;facing++){
   await page.locator('#candidate-face-'+facing).click();
   await page.waitForFunction(y=>Math.abs((window.renderAudit?.[0]?.yaw??999)-y)<1e-6,facingYawRadians(facing));
   const actual=await page.evaluate(()=>window.renderAudit[0]);
   for(const k of ['x','z','extent','renderedUrl','meshCount'])assert.equal(actual[k],initial.row[k],k);
   if(facing===0||facing===3)await page.screenshot({path:dir+'/'+only+'-tactical-'+facing+'.png'});
  }
 });
 if(only&&['centauri-emperors-transport-v2-2e-sf','centauri-primus-maximus-v2-2e-v4'].includes(only))await check('dual-command-'+only,async()=>{
  await page.goto(base+'?mode=command&ship='+encodeURIComponent(only));
  const selector=page.getByLabel('Active Command & Control');
  await selector.waitFor();assert.equal(await selector.locator('option').count(),2);
  const ids=await selector.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value));
  assert.match(await page.locator('p').filter({hasText:'EW Available'}).first().innerText(),/^8 EW Available/);
  await selector.selectOption(ids[1]);
  assert.match(await page.locator('p').filter({hasText:'EW Available'}).first().innerText(),/^10 EW Available/);
  await page.getByLabel('Defensive EW',{exact:true}).selectOption('10');
  await page.getByRole('button',{name:'Lock EW Allocation'}).click();
  const sent=JSON.parse(await page.locator('#sent-ew').innerText());assert.equal(sent.commandSystemId,ids[1]);assert.equal(sent.defensive,10);
  await page.locator('#destroy-primary').click();assert.equal(await selector.locator('option').count(),1);assert.equal(await selector.inputValue(),ids[1]);
  await page.screenshot({path:dir+'/'+only+'-command.png'});
 });
 if(fighter)await check('fighter-model-'+fighter,async()=>{
  assert.equal(fighter,'tishat');
  await page.goto('http://127.0.0.1:5173/');await page.locator('#model-race-choice').selectOption('minbari');await page.locator('#vorchan-model-choice').selectOption(fighter);
  await page.getByTestId('model-scs-preview').click();const dialog=page.getByRole('dialog');
  await dialog.getByRole('img',{name:'Tishat Medium Fighter generated reference sheet'}).waitFor();await dialog.getByRole('button',{name:'View Original FCS',exact:true}).click();
  assert.equal(await dialog.getByRole('link',{name:'Open SVG',exact:true}).getAttribute('href'),'/images/tishat-v2-schematic.svg');
  const sheet=dialog.locator('svg.live-scs-page');await sheet.locator('g.scs-font-artwork').waitFor({state:'attached',timeout:30000});
  assert.equal(await sheet.getAttribute('viewBox'),'0 0 612 792');await page.screenshot({path:dir+'/tishat-fcs.png'});await dialog.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByTestId('model-3d-preview').click();await page.locator('.model-viewer-status').filter({hasText:'drag to rotate'}).waitFor({timeout:60000});
  const canvas=page.locator('.model-showcase-canvas canvas');await canvas.waitFor({state:'visible'});const bounds=await canvas.boundingBox();assert.ok(bounds.width>0&&bounds.height>0);
  const details=await page.evaluate(async()=>{const {fighterModel}=await import('/shared/ship-assets.mjs');const {acquireModelAsset}=await import('/src/model-loaders.js');const model=fighterModel('minbari-tishat-v2-2e-sf'),lease=acquireModelAsset(model);try{let meshes=0,mapped=0;const scene=await lease.ready;scene.traverse(o=>{if(o.isMesh){meshes++;if((Array.isArray(o.material)?o.material:[o.material]).some(m=>m?.map))mapped++;}});return {url:model.url,meshes,mapped};}finally{lease.release();}});
  assert.equal(details.url,'/models/fighters/minbari-tishat-textured.glb.gz');assert.ok(details.meshes>0&&details.mapped>0);await canvas.screenshot({path:dir+'/tishat-model.png'});
 });
 await writeFile(dir+'/results.json',JSON.stringify({results,errors},null,2));
 assert.deepEqual(errors,[]);
 assert.ok(results.every(r=>r.passed),results.filter(r=>!r.passed).map(r=>r.name+': '+r.error).join('\n'));
}finally{await browser.close();}
