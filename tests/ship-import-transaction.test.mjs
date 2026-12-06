import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,mkdir,writeFile,rm,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {gzipSync} from 'node:zlib';
import {importShip,importShipBatch,commitShipImport} from '../scripts/import-ship.mjs';
import {serializeImportedShipIndex} from '../shared/imported-ship-serialization.mjs';
const staticSvg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792"><path d="M0 0"/></svg>',liveSvg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792"><text x="10" y="10">Fixture</text></svg>';
async function makeBundle(root,id,{deferred=true,reuse=false,modelUrl='/models/ships/test-shared.glb.gz'}={}){
 const folder=resolve(root,id);await mkdir(folder,{recursive:true});
 const raw=JSON.parse(await readFile(new URL('../ship-imports/centurion/ship.json',import.meta.url),'utf8'));
 Object.assign(raw,{id,name:id,schemaVersion:2,scsImage:'/images/'+id+'-v1-schematic.svg',selectable:false,automaticCombatReady:false});
 if(deferred){delete raw.modelUrl;delete raw.modelFormat;delete raw.modelConfig;raw.modelDeferred=true;}else{raw.modelUrl=modelUrl;raw.reuseModel=reuse;}
 await writeFile(resolve(folder,'ship.json'),JSON.stringify(raw));
 await writeFile(resolve(folder,id+'-v1-schematic.svg'),staticSvg);
 await writeFile(resolve(folder,id+'-live.svg'),liveSvg);
 return folder;
}
async function repo(root){const r=resolve(root,'repo');await mkdir(resolve(r,'shared'),{recursive:true});await writeFile(resolve(r,'shared/imported-ships.mjs'),serializeImportedShipIndex([]));return r;}
test('single and batch import write verified geometry, preserve source bundle and remain disabled',async()=>{
 const tmp=await mkdtemp(resolve(tmpdir(),'b5w-stage1-'));
 try{
  const r=await repo(tmp),b=await makeBundle(resolve(tmp,'one'),'test-single');
  const options={repositoryRoot:r,existing:[],paths:[]};
  assert.equal((await importShip(b,options)).applied,false);
  await assert.rejects(access(resolve(r,'public/images/test-single-live.svg')));
  const result=await importShip(b,{...options,apply:true});assert.equal(result.modelStatus,'deferred');assert.equal(result.selectable,false);
  assert.deepEqual(await readFile(resolve(r,'ship-imports/test-single/ship.json')),await readFile(resolve(b,'ship.json')));
  assert.match(await readFile(resolve(r,'shared/ships/test/test-single.mjs'),'utf8'),/"importContractVersion": 2/);
  const batch=resolve(tmp,'batch');await makeBundle(batch,'test-two');await makeBundle(batch,'test-three');
  const registered=await importShipBatch(batch,{repositoryRoot:r,existing:[],paths:['./ships/test/test-single.mjs'],apply:true});
  assert.equal(registered.registered,2);assert.equal(registered.enabled,0);
 }finally{await rm(tmp,{recursive:true,force:true});}
});
test('explicit model reuse validates exact bytes without overwrite; failed registry write rolls assets back',async()=>{
 const tmp=await mkdtemp(resolve(tmpdir(),'b5w-stage1-'));
 try{
  const r=await repo(tmp),url='/models/ships/test-shared.glb.gz',dest=resolve(r,'public'+url);
  await mkdir(resolve(r,'public/models/ships'),{recursive:true});const glb=Buffer.alloc(20);glb.write('glTF');glb.writeUInt32LE(2,4);glb.writeUInt32LE(20,8);const bytes=gzipSync(glb);await writeFile(dest,bytes);
  const b=await makeBundle(resolve(tmp,'one'),'test-reuse-v2',{deferred:false,reuse:true,modelUrl:url});
  const existing=[{id:'test-reuse-v1',faction:'Centauri Republic',modelUrl:url,modelFormat:'glb-gzip'}];
  const result=await importShip(b,{repositoryRoot:r,existing,paths:[],apply:true});assert.equal(result.modelStatus,'reused');assert.deepEqual(await readFile(dest),bytes);
  const rollback=resolve(r,'public/images/rollback.svg');
  await assert.rejects(commitShipImport(r,[{id:'test-fail'}],[{dest:rollback,bytes:Buffer.from(staticSvg)}],{paths:[]}));
  await assert.rejects(access(rollback));
  assert.deepEqual(await readFile(dest),bytes);
 }finally{await rm(tmp,{recursive:true,force:true});}
});

test('prepared Minbari models are reused through v2 batch import without asset overwrite',async()=>{
 const tmp=await mkdtemp(resolve(tmpdir(),'b5w-prepared-'));
 try{
  const r=await repo(tmp),batch=resolve(tmp,'batch');
  const source=JSON.parse(await readFile(new URL('../ship-imports/tinashi/ship.json',import.meta.url),'utf8'));
  const models=['letann','shantavi'];
  const glb=Buffer.alloc(20);glb.write('glTF');glb.writeUInt32LE(2,4);glb.writeUInt32LE(20,8);
  const bytes=gzipSync(glb);
  for(const slug of models){
   const id='minbari-'+slug+'-v2-2e-sf2',folder=resolve(batch,id),url='/models/ships/minbari-'+slug+'-textured.glb.gz';
   await mkdir(folder,{recursive:true});await mkdir(resolve(r,'public/models/ships'),{recursive:true});
   const raw={...source,id,scsImage:'/images/'+id+'-v1-schematic.svg',modelUrl:url,modelDeferred:false,reuseModel:true,selectable:false,automaticCombatReady:false};
   await writeFile(resolve(folder,'ship.json'),JSON.stringify(raw));await writeFile(resolve(folder,id+'-v1-schematic.svg'),staticSvg);await writeFile(resolve(folder,id+'-live.svg'),liveSvg);
   if(slug==='letann')await writeFile(resolve(r,'public'+url),bytes);
  }
  const options={repositoryRoot:r,existing:[],paths:[]},dest=resolve(r,'public/models/ships/minbari-shantavi-textured.glb.gz');
  await assert.rejects(importShipBatch(batch,options),/ENOENT/);
  await writeFile(dest,Buffer.from('corrupt'));await assert.rejects(importShipBatch(batch,options));
  await writeFile(dest,bytes);
  const supplied=resolve(batch,'minbari-shantavi-v2-2e-sf2','minbari-shantavi-textured.glb.gz');
  await writeFile(supplied,Buffer.from('different'));await assert.rejects(importShipBatch(batch,options),/differs/);
  await writeFile(supplied,bytes);
  const dry=await importShipBatch(batch,options);assert.equal(dry.registered,2);assert.equal(dry.applied,false);
  await assert.rejects(access(resolve(r,'public/images/minbari-letann-v2-2e-sf2-live.svg')));
  const applied=await importShipBatch(batch,{...options,apply:true});
  assert.equal(applied.enabled,0);assert.equal(applied.registered,2);
  for(const slug of models){
   const id='minbari-'+slug+'-v2-2e-sf2';
   assert.deepEqual(await readFile(resolve(r,'public/models/ships/minbari-'+slug+'-textured.glb.gz')),bytes);
   assert.deepEqual(await readFile(resolve(r,'ship-imports',id,'ship.json')),await readFile(resolve(batch,id,'ship.json')));
   assert.match(await readFile(resolve(r,'shared/ships/minbari',id+'.mjs'),'utf8'),/"selectable": false/);
  }
 }finally{await rm(tmp,{recursive:true,force:true});}
});
