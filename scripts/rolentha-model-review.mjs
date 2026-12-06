import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {hullModel,SHOWCASE_MODELS,tacticalModelYaw} from '../shared/ship-assets.mjs';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {reviewFingerprint} from './verify-ship-activation.mjs';
const id='minbari-rolentha-v2-2e-sf2',url='/models/ships/minbari-morshin-tall-fins-textured.glb.gz',model=hullModel(id),dir='browser-screens/rolentha-model';
assert.equal(model.url,url);assert.equal(hullModel('minbari-morshin-v2-2e-sf').url,'/models/ships/minbari-morshin-textured.glb.gz');assert.equal(SHOWCASE_MODELS.find(m=>m.id==='minbari-rolatha').url,'/models/ships/minbari-rolatha-textured.glb.gz');assert.equal(showcaseSheet(model).url,'/images/rolentha-v2-schematic.svg');
const bytes=await readFile(new URL('../public'+url,import.meta.url));
assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),'c75f45913063a4077f6e08f23f6475064961fe07');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:5173/');
 await page.locator('#model-race-choice').selectOption('minbari');
 await page.locator('#vorchan-model-choice').selectOption(id);
 const response=page.waitForResponse(r=>new URL(r.url()).pathname===url&&r.ok());
 await page.getByTestId('model-3d-preview').click();
 await response;
 await page.locator('.model-viewer-status').filter({hasText:'drag to rotate'}).waitFor({timeout:90000});
 const canvas=page.locator('.model-showcase-canvas canvas');await canvas.scrollIntoViewIfNeeded();
 await page.screenshot({path:dir+'/preview.png',timeout:90000});
 await page.getByTestId('model-scs-preview').click();await page.locator('g.scs-font-artwork').waitFor({state:'attached',timeout:60000});
 assert.match(await page.getByRole('dialog').getByRole('heading').first().innerText(),/Rolentha Combat Tug/);
 // SCS identity has been checked. Navigation intentionally isolates the model
 // review from modal dismissal, which has its own dedicated regression.
 // Run 47664088274 exposed a hidden-but-attached dialog after Close; that
 // separate UI failure is not certified by this model-only review.
 console.log('PASS exact model preview and original Combat Tug SCS identity');
 await page.goto('http://127.0.0.1:5173/tests/fixtures/minbari-tactical.html?ship='+id);
 await page.waitForFunction(({id,url})=>window.audit?.length===1&&window.audit[0].id===id&&window.audit[0].renderedUrl===url,{id,url},{timeout:120000});
 const initial=await page.evaluate(()=>window.audit[0]);
 assert.ok(initial.meshCount>0&&initial.extent>0);assert.equal(initial.assetId,id);
 assert.ok(Math.abs(initial.x-initial.anchor.x)<1e-6&&Math.abs(initial.z-initial.anchor.z)<1e-6);
 for(let facing=0;facing<6;facing++){
  await page.locator('#face-'+facing).click();
  await page.waitForFunction(yaw=>window.audit?.length===1&&Math.abs(window.audit[0].yaw-yaw)<1e-6,tacticalModelYaw(facing,model));
  const current=await page.evaluate(()=>window.audit[0]);
  for(const k of ['x','z','extent','renderedUrl'])assert.equal(current[k],initial[k],k);
  if(facing===0||facing===3)await page.screenshot({path:dir+'/facing-'+facing+'.png',timeout:90000});
 }
 assert.deepEqual(errors,[]);
 console.log('PASS actual Rolentha tall-fin preview, unchanged SCS, tactical anchor and six facings');
 console.log('MODEL_REVIEW_INPUTS '+JSON.stringify({id,url,recordSha256:reviewFingerprint(IMPORTED_SHIP_SOURCES.find(h=>h.id===id)),modelSha256:createHash('sha256').update(bytes).digest('hex'),visualReview:'pending',priorAcceptance:'unchanged historical evidence; not certification of this replacement'}));
}finally{await browser.close();}
