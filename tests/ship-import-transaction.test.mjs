import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,mkdir,writeFile,rm,unlink,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {gzipSync} from 'node:zlib';
import {importShip,importShipBatch} from '../scripts/import-ship.mjs';
import {serializeImportedShipIndex} from '../shared/imported-ship-serialization.mjs';
import {initialiseImportRepo,registrySnapshot,assertMissing,writeFixtureReview,assertRegisteredReview,assertRegistryValid,sha} from './ship-import-fixtures.mjs';
const staticSvg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792"><path d="M0 0"/></svg>',liveSvg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792"><text x="10" y="10">Fixture</text></svg>';
async function makeBundle(root,id,{deferred=true,reuse=false,modelUrl='/models/ships/test-shared.glb.gz'}={}){
 const folder=resolve(root,id);await mkdir(folder,{recursive:true});
 const raw=JSON.parse(await readFile(new URL('../ship-imports/centurion/ship.json',import.meta.url),'utf8'));
 Object.assign(raw,{id,name:id,schemaVersion:2,scsImage:'/images/'+id+'-v1-schematic.svg',selectable:false,automaticCombatReady:false});
 if(deferred){delete raw.modelUrl;delete raw.modelFormat;delete raw.modelConfig;raw.modelDeferred=true;}else{raw.modelUrl=modelUrl;raw.reuseModel=reuse;}
 await writeFile(resolve(folder,id+'-v1-schematic.svg'),staticSvg);
 await writeFile(resolve(folder,id+'-live.svg'),liveSvg);
 await writeFixtureReview(folder,raw);
 return folder;
}
async function repo(root){return initialiseImportRepo(resolve(root,'repo'));}
function modelBytes(){const glb=Buffer.alloc(20);glb.write('glTF');glb.writeUInt32LE(2,4);glb.writeUInt32LE(20,8);return gzipSync(glb);}
test('single and batch import verify source, preserve exact data and enable only via central review',async()=>{
 const tmp=await mkdtemp(resolve(tmpdir(),'b5w-stage1-'));
 try{
  const r=await repo(tmp),b=await makeBundle(resolve(tmp,'one'),'test-single');
  const options={repositoryRoot:r,existing:[],paths:[]},before=await registrySnapshot(r);
  const dry=await importShip(b,options);
  assert.equal(dry.applied,false);assert.equal(dry.registered,false);assert.equal(dry.selectable,false);assert.equal(dry.ready,true);
  assert.deepEqual(await registrySnapshot(r),before);
  await assertMissing(resolve(r,'public/images/test-single-live.svg'));
  const result=await importShip(b,{...options,apply:true});
  assert.equal(result.modelStatus,'deferred');assert.equal(result.registered,true);assert.equal(result.selectable,true);assert.equal(result.ready,true);
  const definitions=[await assertRegisteredReview(r,b,'test-single')];
  assert.match(await readFile(resolve(r,'shared/ships/test/test-single.mjs'),'utf8'),/"importContractVersion": 2/);
  const batch=resolve(tmp,'batch'),b2=await makeBundle(batch,'test-two'),b3=await makeBundle(batch,'test-three');
  const batchOptions={repositoryRoot:r,existing:definitions,paths:['./ships/test/test-single.mjs']};
  const prior=await registrySnapshot(r),preview=await importShipBatch(batch,batchOptions);
  assert.equal(preview.applied,false);assert.equal(preview.registered,0);assert.equal(preview.ready,2);assert.equal(preview.enabled,0);assert.equal(preview.reports.length,2);
  assert.ok(preview.reports.every(x=>x.ready&&!x.selectable));assert.deepEqual(await registrySnapshot(r),prior);
  const registered=await importShipBatch(batch,{...batchOptions,apply:true});
  assert.equal(registered.registered,2);assert.equal(registered.enabled,2);
  definitions.push(await assertRegisteredReview(r,b2,'test-two'),await assertRegisteredReview(r,b3,'test-three'));
  await assertRegistryValid(r,definitions);
  assert.equal(await readFile(resolve(r,'shared/imported-ships.mjs'),'utf8'),serializeImportedShipIndex(['./ships/test/test-single.mjs','./ships/test/test-three.mjs','./ships/test/test-two.mjs']));
 }finally{await rm(tmp,{recursive:true,force:true});}
});
test('missing or mismatched source review and PDF fail closed without any repository writes',async()=>{
 const tmp=await mkdtemp(resolve(tmpdir(),'b5w-review-'));
 try{
  const r=await repo(tmp),b=await makeBundle(resolve(tmp,'one'),'test-source'),options={repositoryRoot:r,existing:[],paths:[]};
  const original=await registrySnapshot(r),reviewPath=resolve(b,'source-review.json'),pdfPath=resolve(b,'source.pdf');
  const reviewBytes=await readFile(reviewPath),pdf=await readFile(pdfPath),review=JSON.parse(reviewBytes);
  const unchanged=async()=>{assert.deepEqual(await registrySnapshot(r),original);await assertMissing(resolve(r,'public/images/test-source-live.svg'));await assertMissing(resolve(r,'shared/ships/test/test-source.mjs'));await assertMissing(resolve(r,'ship-imports/test-source/ship.json'));};
  await unlink(reviewPath);
  assert.equal((await importShip(b,options)).ready,false);
  await assert.rejects(importShip(b,{...options,apply:true}),/provide source-review\.json/);await unchanged();
  await writeFile(reviewPath,JSON.stringify({...review,sourceSha256:'0'.repeat(64)}));
  await assert.rejects(importShip(b,{...options,apply:true}),/identify the original PDF digest/);await unchanged();
  await writeFile(reviewPath,JSON.stringify({...review,sourceReview:' '}));
  await assert.rejects(importShip(b,{...options,apply:true}),/describe the actual source comparison/);await unchanged();
  await writeFile(reviewPath,reviewBytes);await unlink(pdfPath);
  await assert.rejects(importShip(b,{...options,apply:true}),{code:'ENOENT'});await unchanged();
  await writeFile(pdfPath,Buffer.concat([pdf,Buffer.from('tampered')]));
  await assert.rejects(importShip(b,{...options,apply:true}),/Original source\.pdf differs/);await unchanged();
  await writeFile(pdfPath,pdf);
  assert.equal(sha(pdf),review.sourceSha256);
  assert.equal((await importShip(b,{...options,apply:true})).selectable,true);
  await assertRegistryValid(r,[await assertRegisteredReview(r,b,'test-source')]);
 }finally{await rm(tmp,{recursive:true,force:true});}
});
test('explicit model reuse validates exact bytes without overwrite; failed registry write rolls back assets and reviews',async()=>{
 const tmp=await mkdtemp(resolve(tmpdir(),'b5w-stage1-'));
 try{
  const r=await repo(tmp),url='/models/ships/test-shared.glb.gz',dest=resolve(r,'public'+url);
  await mkdir(resolve(r,'public/models/ships'),{recursive:true});const bytes=modelBytes();await writeFile(dest,bytes);const originalModel=await stat(dest);
  const b=await makeBundle(resolve(tmp,'one'),'test-reuse-v2',{deferred:false,reuse:true,modelUrl:url});
  const existing=[{id:'test-reuse-v1',faction:'Centauri Republic',modelUrl:url,modelFormat:'glb-gzip'}];
  const result=await importShip(b,{repositoryRoot:r,existing,paths:[],apply:true});assert.equal(result.modelStatus,'reused');assert.equal(result.selectable,true);assert.deepEqual(await readFile(dest),bytes);
  const first=await assertRegisteredReview(r,b,'test-reuse-v2',existing);
  assert.equal((await stat(dest)).ino,originalModel.ino);
  const paths=['./ships/test/test-reuse-v2.mjs'],fail=await makeBundle(resolve(tmp,'rollback'),'test-fail');
  const snapshot=await registrySnapshot(r);
  // Force the real module writer to fail after source assets and review registries
  // have been written. A pre-existing second module must survive the rollback.
  const collision=resolve(r,'shared/ships/test/test-fail-scs.mjs'),sentinel=Buffer.from('// pre-existing geometry\n');
  await writeFile(collision,sentinel);
  await assert.rejects(importShip(fail,{repositoryRoot:r,existing:[...existing,first],paths,apply:true}),{code:'EEXIST'});
  assert.deepEqual(await registrySnapshot(r),snapshot);
  assert.deepEqual(await readFile(collision),sentinel);
  for(const path of ['public/images/test-fail-v1-schematic.svg','public/images/test-fail-live.svg','ship-imports/test-fail/ship.json','shared/ships/test/test-fail.mjs','shared/imported-ships.mjs.new','shared/ship-activations.json.import-new','shared/ship-acceptance-evidence.json.import-new'])await assertMissing(resolve(r,path));
  assert.deepEqual(await readFile(dest),bytes);assert.equal((await stat(dest)).ino,originalModel.ino);
  await assertRegistryValid(r,[first]);
 }finally{await rm(tmp,{recursive:true,force:true});}
});
test('prepared Minbari models are reused through reviewed v2 batch import without asset overwrite',async()=>{
 const tmp=await mkdtemp(resolve(tmpdir(),'b5w-prepared-'));
 try{
  const r=await repo(tmp),batch=resolve(tmp,'batch'),before=await registrySnapshot(r);
  const source=JSON.parse(await readFile(new URL('../ship-imports/tinashi/ship.json',import.meta.url),'utf8'));
  const models=['letann','shantavi'],bytes=modelBytes();
  for(const slug of models){
   const id='minbari-'+slug+'-v2-2e-sf2',folder=resolve(batch,id),url='/models/ships/minbari-'+slug+'-textured.glb.gz';
   await mkdir(folder,{recursive:true});await mkdir(resolve(r,'public/models/ships'),{recursive:true});
   const raw={...source,id,scsImage:'/images/'+id+'-v1-schematic.svg',modelUrl:url,modelDeferred:false,reuseModel:true,selectable:false,automaticCombatReady:false};
   await writeFile(resolve(folder,id+'-v1-schematic.svg'),staticSvg);await writeFile(resolve(folder,id+'-live.svg'),liveSvg);
   await writeFixtureReview(folder,raw);
   if(slug==='letann')await writeFile(resolve(r,'public'+url),bytes);
  }
  const options={repositoryRoot:r,existing:[],paths:[]},dest=resolve(r,'public/models/ships/minbari-shantavi-textured.glb.gz');
  await assert.rejects(importShipBatch(batch,{...options,apply:true}),/ENOENT/);
  assert.deepEqual(await registrySnapshot(r),before);
  await writeFile(dest,Buffer.from('corrupt'));await assert.rejects(importShipBatch(batch,{...options,apply:true}));
  assert.deepEqual(await registrySnapshot(r),before);
  await writeFile(dest,bytes);
  const supplied=resolve(batch,'minbari-shantavi-v2-2e-sf2','minbari-shantavi-textured.glb.gz');
  await writeFile(supplied,Buffer.from('different'));await assert.rejects(importShipBatch(batch,{...options,apply:true}),/differs/);
  assert.deepEqual(await registrySnapshot(r),before);
  await writeFile(supplied,bytes);
  const stats=await Promise.all(models.map(slug=>stat(resolve(r,'public/models/ships/minbari-'+slug+'-textured.glb.gz'))));
  const dry=await importShipBatch(batch,options);assert.equal(dry.registered,0);assert.equal(dry.ready,2);assert.equal(dry.enabled,0);assert.equal(dry.applied,false);
  assert.deepEqual(await registrySnapshot(r),before);
  await assertMissing(resolve(r,'public/images/minbari-letann-v2-2e-sf2-live.svg'));
  // Reject the entire reviewed batch if the last source fails validation.
  const badPdf=resolve(batch,'minbari-shantavi-v2-2e-sf2','source.pdf'),pdf=await readFile(badPdf);
  await writeFile(badPdf,Buffer.concat([pdf,Buffer.from('tampered')]));
  await assert.rejects(importShipBatch(batch,{...options,apply:true}),/Original source\.pdf differs/);
  assert.deepEqual(await registrySnapshot(r),before);
  await assertMissing(resolve(r,'public/images/minbari-letann-v2-2e-sf2-live.svg'));
  await assertMissing(resolve(r,'shared/ships/minbari/minbari-letann-v2-2e-sf2.mjs'));
  await writeFile(badPdf,pdf);
  const applied=await importShipBatch(batch,{...options,apply:true});
  assert.equal(applied.enabled,2);assert.equal(applied.registered,2);
  const definitions=[];
  for(const [i,slug] of models.entries()){
   const id='minbari-'+slug+'-v2-2e-sf2',model=resolve(r,'public/models/ships/minbari-'+slug+'-textured.glb.gz');
   assert.deepEqual(await readFile(model),bytes);assert.equal((await stat(model)).ino,stats[i].ino);
   definitions.push(await assertRegisteredReview(r,resolve(batch,id),id));
  }
  await assertRegistryValid(r,definitions);
 }finally{await rm(tmp,{recursive:true,force:true});}
});
