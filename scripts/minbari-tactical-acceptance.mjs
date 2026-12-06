import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {reviewFingerprint,verifyActivation} from './verify-ship-activation.mjs';
import {hullModel} from '../shared/ship-assets.mjs';
import {facingYawRadians} from '../shared/ship-facing.mjs';
const ids=["minbari-leshath-v2-2e-sf","minbari-letann-v2-2e-sf2","minbari-morshin-v2-2e-sf","minbari-shantavi-v2-2e-sf","minbari-tigara-v2-2e-sf"],root=new URL('../',import.meta.url);
const dir='browser-screens/minbari-tactical';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:5173/tests/fixtures/minbari-tactical.html');
 await page.waitForFunction(n=>window.audit?.length===n,ids.length,{timeout:120000});
 const initial=await page.evaluate(()=>window.audit);
 for(const id of ids){
  const a=initial.find(x=>x.id===id),m=hullModel(id);assert.ok(a);assert.equal(a.assetId,id);assert.equal(a.renderedUrl,m.url);assert.ok(a.meshCount>0&&a.extent>0&&Number.isFinite(a.extent));assert.ok(Math.abs(a.x-a.anchor.x)<1e-6&&Math.abs(a.z-a.anchor.z)<1e-6,id+' displaced');
 }
 for(let facing=0;facing<6;facing++){
  await page.locator('#face-'+facing).click();const yaw=facingYawRadians(facing);
  await page.waitForFunction(({yaw,n})=>window.audit?.length===n&&window.audit.every(a=>Math.abs(a.yaw-yaw)<1e-6),{yaw,n:ids.length},{timeout:30000});
  const current=await page.evaluate(()=>window.audit);
  for(const a of current){const b=initial.find(x=>x.id===a.id);for(const k of ['x','z','extent','renderedUrl'])assert.equal(a[k],b[k],a.id+' '+k);}
  if(facing===0||facing===3)await page.screenshot({path:dir+'/facing-'+facing+'.png',timeout:120000});
 }
 // Inspect the actual loaded mesh geometry in its unrotated tactical asset frame.
 // Project the vertices on X/Z, with canonical -Z bow at the top.
 for(const id of ids){
  const result=await page.evaluate(async id=>{
   const THREE=await import('/node_modules/.vite/deps/three.js').catch(()=>import('three'));
   const {hullModel}=await import('/shared/ship-assets.mjs');
   const {acquireModelAsset}=await import('/src/model-loaders.js');
   const model=hullModel(id),lease=acquireModelAsset(model);
   try{
    const scene=(await lease.ready).clone(true);scene.rotation.set(...model.mapRotation);scene.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(scene),size=bounds.getSize(new THREE.Vector3()),centre=bounds.getCenter(new THREE.Vector3()),grid=Array.from({length:31},()=>Array(41).fill(' ')),p=new THREE.Vector3();
    scene.traverse(mesh=>{if(!mesh.isMesh)return;const a=mesh.geometry.attributes.position;for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);const x=Math.max(0,Math.min(40,Math.round((p.x-bounds.min.x)/size.x*40))),z=Math.max(0,Math.min(30,Math.round((p.z-bounds.min.z)/size.z*30)));grid[z][x]='#';}});
    return {id,size:size.toArray(),centre:centre.toArray(),silhouette:grid.map(r=>r.join('')).join('\n')};
   }finally{lease.release();}
  },id);
  console.log('TACTICAL_GEOMETRY '+JSON.stringify(result));
  assert.ok(result.size.every(Number.isFinite)&&result.size[2]>0);
 }
 assert.deepEqual(errors,[]);
 console.log('PASS all five original models on actual tactical map, correct anchors, six facing rotations, unchanged footprint');
}finally{await browser.close();}
if(!process.argv.includes('--regression-only')){
const hash=async url=>createHash('sha256').update(await readFile(new URL('public'+url,root))).digest('hex');
for(const id of ids){
 const record=IMPORTED_SHIP_SOURCES.find(x=>x.id===id);assert.ok(record);
 const evidence={hullId:id,dataRevision:record.dataRevision,sourceSha256:record.source.sha256,sourceReview:'Original Ships of the Fleet SCS p.1; second source review of printed ratings, physical damage tracks and all 60 numbered firing arcs in PR #91, docs/minbari-four-import.md.',recordSha256:reviewFingerprint(record),assets:{schematic:await hash(record.scsImage),editable:await hash(record.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg')),model:await hash(record.modelUrl)},rulesRegression:{result:'passed',reference:'PR #91 run 47575861230, 1390/1390 tests; 47575861182 and 47575861152 passed.'},battleAcceptance:{result:'passed',reference:'PR #91 run 47575861230 complete guided battles and actual converter/disruptor, fighter launch/recovery, ELINT and firing arc tests; pending hull final acceptance 47575861155.'},browserAcceptance:{result:'passed',reference:'PR #91 run 47575861189 all five actual WebGL previews and live SCS, plus tactical map run '+process.env.GITHUB_RUN_ID+' (actual assets, anchors and six facings).'}};
 const candidate={...record,selectable:true,automaticCombatReady:true,activationEvidence:evidence};
 assert.deepEqual(await verifyActivation(candidate),[],id);console.log('ACTIVATION_EVIDENCE '+JSON.stringify(evidence));
}

}
