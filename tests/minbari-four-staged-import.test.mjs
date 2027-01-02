import test from 'node:test';
import {assertSerializedShipFile} from './helpers/assert-serialized-ship-file.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile,copyFile,mkdir,mkdtemp,rm,stat} from 'node:fs/promises';
import {resolve,basename,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {HULL_PROFILES,hullProfile} from '../shared/hull-registry.mjs';
import {IMPORTED_SHIP_MODULE_PATHS,IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {serializeImportedShipIndex,serializeImportedShipRecord} from '../shared/imported-ship-serialization.mjs';
import {importShipBatch,prepareShip} from '../scripts/import-ship.mjs';
import {bundleDifferences} from '../scripts/audit-ship-bundles.mjs';
import {SHOWCASE_MODELS,PREPARED_SHIP_MODELS} from '../shared/ship-assets.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {NIAL_FLIGHT_DATA} from '../shared/fighter-catalog.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {initialiseImportRepo,registrySnapshot,assertMissing,writeFixtureReview,assertRegisteredReview,assertRegistryValid,sha} from './ship-import-fixtures.mjs';
const cases=[["minbari-leshath-v2-2e-sf",32,662,16,6],["minbari-letann-v2-2e-sf2",23,440,8,0],["minbari-morshin-v2-2e-sf",24,406,11,48],["minbari-shantavi-v2-2e-sf",22,439,7,0],["minbari-tigara-v2-2e-sf",33,645,18,6]];
const ids=cases.map(x=>x[0]);
const root=new URL('../',import.meta.url);
test('five official Minbari archives match reviewed runtime geometry; synthetic source replay registers and enables atomically',async()=>{
 const tmp=await mkdtemp(resolve(tmpdir(),'minbari-four-import-'));
 try{
  const repositoryRoot=resolve(tmp,'repo'),batch=resolve(tmp,'batch'),paths=IMPORTED_SHIP_MODULE_PATHS.filter(p=>!ids.some(id=>p.endsWith('/'+id+'.mjs'))),existing=HULL_PROFILES.filter(h=>!ids.includes(h.id));
  await initialiseImportRepo(repositoryRoot,paths);
  const originalBytes=new Map(),originalModels=new Map(),fixtureRecords=new Map();
  for(const [id,systems,boxes,mounts,fighters] of cases){
   const folder=resolve(batch,id);await mkdir(folder,{recursive:true});const bytes=await readFile(new URL('ship-imports/'+id+'/ship.json',root)),raw=JSON.parse(bytes),h=hullProfile(id);
   assert.ok(h);const reviewedSource=IMPORTED_SHIP_SOURCES.find(s=>s.id===id);assert.ok(reviewedSource);assert.deepEqual(await verifyActivation(reviewedSource),[],id+' historical review');assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);assert.equal(raw.selectable,false);assert.equal(raw.automaticCombatReady,false);assert.deepEqual(bundleDifferences(raw,h),[]);
   assert.equal(h.scs.systems.length,systems);assert.equal(h.damageDiagram.totalBoxes,boxes);assert.equal(h.weaponMounts.length,mounts);assert.equal(h.scs.combatFlyerTracks.length,2);
   assert.equal(h.hangar.fighters,fighters);if(fighters){assert.equal(fighterPurchase(h,{[NIAL_FLIGHT_DATA.id]:fighters/6}).count,fighters);assert.throws(()=>fighterPurchase(h,{[NIAL_FLIGHT_DATA.id]:fighters/6+1}));}
   originalBytes.set(id,bytes);
   // Official data and exact registered geometry remain independently checked.
   const historical=prepareShip(raw,existing),historicalGeometry=serializeImportedShipRecord(historical).files.find(f=>f.path.endsWith('-scs.mjs'));
   await assertSerializedShipFile(historicalGeometry,historical,root);
   await writeFile(resolve(folder,'ship.json'),bytes);
   for(const url of [raw.scsImage,raw.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg')])await copyFile(new URL('public'+url,root),resolve(folder,basename(url)));
   const model=resolve(repositoryRoot,'public'+raw.modelUrl);await mkdir(dirname(model),{recursive:true});await copyFile(new URL('public'+raw.modelUrl,root),model);originalModels.set(id,{path:model,hash:sha(await readFile(model)),ino:(await stat(model)).ino});
   const preview=SHOWCASE_MODELS.filter(m=>m.id===id);assert.equal(preview.length,1);assert.equal(showcaseSheet(preview[0]).url,raw.scsImage);
   // A separately registered source-backed variant can intentionally share the parent's model.
   const shared=SHOWCASE_MODELS.filter(m=>m.url===raw.modelUrl&&m.id!==id);
   for(const m of shared){const variant=hullProfile(m.id);assert.equal(variant?.variantOf,id,'unexpected duplicate preview '+m.id);assert.equal(showcaseSheet(m).url,variant.scsImage);}
  }
  const options={repositoryRoot,paths,existing},before=await registrySnapshot(repositoryRoot);
  // Original PDFs stay outside Git. The exact archived records can be dry-run,
  // but must not be registered with missing local PDF/review material.
  const dry=await importShipBatch(batch,options);assert.equal(dry.registered,0);assert.equal(dry.ready,0);assert.equal(dry.enabled,0);assert.equal(dry.reports.length,5);
  await assert.rejects(importShipBatch(batch,{...options,apply:true}),/provide source-review\.json/);
  assert.deepEqual(await registrySnapshot(repositoryRoot),before);
  for(const id of ids){
   const folder=resolve(batch,id),raw=JSON.parse(originalBytes.get(id));
   await assertMissing(resolve(repositoryRoot,'ship-imports',id,'ship.json'));
   const fixture=await writeFixtureReview(folder,raw);fixtureRecords.set(id,fixture.raw);
   // Replace only synthetic provenance, never the official mechanical data.
   const restored=structuredClone(fixture.raw);restored.source=raw.source;restored.scs.source=raw.scs.source;restored.damageDiagram.sourceSha256=raw.damageDiagram.sourceSha256;
   assert.deepEqual(restored,raw);
  }
  const reviewedDry=await importShipBatch(batch,options);assert.equal(reviewedDry.registered,0);assert.equal(reviewedDry.ready,5);assert.equal(reviewedDry.enabled,0);
  assert.deepEqual(await registrySnapshot(repositoryRoot),before);
  const report=await importShipBatch(batch,{...options,apply:true});assert.equal(report.registered,5);assert.equal(report.enabled,5);
  const definitions=[];
  for(const id of ids){
   const raw=fixtureRecords.get(id),{reuseModel,...prepared}=prepareShip(raw,existing);
   definitions.push(await assertRegisteredReview(repositoryRoot,resolve(batch,id),id,existing));
   const generated=serializeImportedShipRecord(prepared);for(const file of generated.files){const path='shared/'+file.path;assert.equal(await readFile(resolve(repositoryRoot,path),'utf8'),file.content,path);}
   assert.equal(prepared.selectable,false);assert.equal(prepared.automaticCombatReady,false);
   assert.deepEqual(await readFile(resolve(repositoryRoot,'ship-imports',id,'ship.json')),await readFile(resolve(batch,id,'ship.json')));
   assert.deepEqual(await readFile(new URL('ship-imports/'+id+'/ship.json',root)),originalBytes.get(id));
   const m=originalModels.get(id);assert.equal(sha(await readFile(m.path)),m.hash);assert.equal((await stat(m.path)).ino,m.ino);
  }
  await assertRegistryValid(repositoryRoot,definitions);
  // The importer appends to the surviving registry, which may include newer batches.
  const reimportedPaths=[...paths,...ids.map(id=>'./ships/minbari/'+id+'.mjs')];
  assert.deepEqual([...reimportedPaths].sort(),[...IMPORTED_SHIP_MODULE_PATHS].sort());
  assert.equal(await readFile(resolve(repositoryRoot,'shared/imported-ships.mjs'),'utf8'),serializeImportedShipIndex(reimportedPaths));
 }finally{await rm(tmp,{recursive:true,force:true});}
});
test('Hidden Morshin alternate geometries retain their source sheet; older model aliases no longer point to Tinashi',()=>{
 for(const slug of ['minbari-morshin-side-fins','minbari-morshin-tall-fins']){
  assert.ok(!SHOWCASE_MODELS.some(m=>m.id===slug));const model=PREPARED_SHIP_MODELS.find(m=>m.id===slug);assert.ok(model&&!model.sheetPending);const sheet=showcaseSheet(model);assert.equal(sheet.id,'minbari-morshin-v2-2e-sf');assert.equal(sheet.url,'/images/morshin-v2-schematic.svg');assert.match(sheet.note,/Alternate Morshin/);
 }
 for(const [id] of cases){const alias=id.split('-').slice(0,2).join('-');assert.equal(showcaseSheet({id:alias,label:alias}).id,id);}
});
