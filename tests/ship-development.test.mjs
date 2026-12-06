import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,mkdtemp,rm,access} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {importShip,importShipBatch,prepareShip} from '../scripts/import-ship.mjs';
import {developmentPlan,refreshDevelopment,refreshAllDevelopment,validateDevelopmentSource} from '../scripts/ship-development.mjs';
import {serializeImportedShipIndex} from '../shared/imported-ship-serialization.mjs';
const staticSvg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792"><path d="M0 0"/></svg>',liveSvg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792"><text x="10" y="10">Fixture</text></svg>';
async function fixture(tmp,id){
 const repo=resolve(tmp,'repo'),folder=resolve(tmp,'bundles',id);await mkdir(resolve(repo,'shared'),{recursive:true});await mkdir(folder,{recursive:true});
 await writeFile(resolve(repo,'shared/imported-ships.mjs'),serializeImportedShipIndex([]));
 await writeFile(resolve(repo,'shared/ship-activations.json'),JSON.stringify({version:1,enabled:[]}));
 await writeFile(resolve(repo,'shared/ship-acceptance-evidence.json'),JSON.stringify({version:1,records:{}}));
 const raw=JSON.parse(await readFile(new URL('../ship-imports/centurion/ship.json',import.meta.url),'utf8'));
 delete raw.modelUrl;delete raw.modelFormat;delete raw.modelConfig;delete raw.reuseModel;
 Object.assign(raw,{id,name:id,modelDeferred:true,scsImage:'/images/'+id+'-v1-schematic.svg',selectable:false,automaticCombatReady:false});
 await writeFile(resolve(folder,id+'-v1-schematic.svg'),staticSvg);await writeFile(resolve(folder,id+'-live.svg'),liveSvg);
 const pdf=Buffer.from('%PDF-1.4\nSynthetic fixture only; not a source fidelity test');raw.source.sha256=createHash('sha256').update(pdf).digest('hex');if(raw.scs.source?.sha256)raw.scs.source.sha256=raw.source.sha256;
 const review=async dir=>{await writeFile(resolve(dir,'source.pdf'),pdf);await writeFile(resolve(dir,'source-review.json'),JSON.stringify({sourceSha256:raw.source.sha256,sourceReview:'Synthetic test review, not real acceptance'}));};
 return {repo,folder,raw,review,options:{repositoryRoot:repo,existing:[],paths:[]}};
}
function newWeapon(raw,id='future-disruptor'){
 const w=raw.weapons[0],old=w.id;w.id=id;
 for(const m of raw.weaponMounts.filter(m=>m.weaponId===old))m.weaponId=id;
 for(const s of raw.scs.systems.filter(s=>s.weaponCardId===old))s.weaponCardId=id;
 return raw;
}
test('unknown weapons, systems, traits and rules stage a complete SCS without executable placeholders',async()=>{
 const tmp=await mkdtemp(resolve(tmpdir(),'b5w-development-'));
 try{
  const {repo,folder,raw,options,review}=await fixture(tmp,'test-future-v1');
  const changed=newWeapon(structuredClone(raw)),system=changed.scs.systems.find(s=>s.kind==='thruster');system.kind='future-drive';
  changed.traits=['new-faction-rule'];changed.sourceMechanics=[{id:'future-disruptor',kind:'weapon',description:'Printed special effect',sourceReference:'Fixture only',printedData:{damage:'X'}},{id:'new-phase-rule',kind:'mechanic',description:'A new phase',sourceReference:'Fixture only'}];
  changed.unimplementedField={value:5};
  const bytes=Buffer.from(JSON.stringify(changed));await writeFile(resolve(folder,'ship.json'),bytes);
  assert.throws(()=>prepareShip(changed,[]));
  const dry=await importShip(folder,options);assert.equal(dry.development,true);assert.equal(dry.registered,false);
  const pending=resolve(repo,'ship-imports-pending',raw.id);await assert.rejects(access(pending));
  const result=await importShip(folder,{...options,apply:true});assert.equal(result.development,true);
  assert.deepEqual(await readFile(resolve(pending,'ship.source.json')),bytes);
  const working=JSON.parse(await readFile(resolve(pending,'ship.json'),'utf8'));
  assert.deepEqual(working.scs,changed.scs);assert.deepEqual(working.sourceMechanics,changed.sourceMechanics);
  const items=working.verification.implementationPlan.items;
  for(const key of ['weapon:future-disruptor','system:future-drive','mechanic:new-phase-rule'])assert.ok(items.some(x=>x.key===key&&x.status==='implementation-required'),key);
  assert.ok(items.some(x=>x.id.includes('unimplementedField')));
  assert.equal(items.filter(x=>x.key==='weapon:future-disruptor').length,1);
  assert.equal(items.find(x=>x.key==='weapon:future-disruptor').affected.length,changed.weapons[0].mounts);
  assert.equal(await readFile(resolve(pending,raw.id+'-live.svg'),'utf8'),liveSvg);
  assert.match(await readFile(resolve(pending,'preview.html'),'utf8'),/future-disruptor/);
  assert.equal(await readFile(resolve(repo,'shared/imported-ships.mjs'),'utf8'),serializeImportedShipIndex([]));
  await assert.rejects(access(resolve(repo,'public/images',raw.id+'-live.svg')));
  // Simulate a reviewed source correction using the original executable IDs.
  // Refresh must recompute, not trust any edited implementationPlan status.
  const fixed={...raw,verification:working.verification};await writeFile(resolve(pending,'ship.json'),JSON.stringify(fixed));
  const dryRefresh=await refreshDevelopment(pending,{existing:[]});assert.equal(dryRefresh.changed,true);
  assert.equal(dryRefresh.plan.status,'ready-for-registration');
  const refreshed=await refreshAllDevelopment({repositoryRoot:repo,existing:[],apply:true});assert.equal(refreshed.length,1);
  assert.equal(refreshed[0].plan.items.find(x=>x.key==='weapon:future-disruptor').status,'resolved');
  assert.deepEqual(await readFile(resolve(pending,'ship.source.json')),bytes);
  assert.equal((await refreshDevelopment(pending,{existing:[],apply:true})).changed,false);
  await assert.rejects(importShip(pending,{...options,apply:true}),/source-review/);
  await review(pending);
  const registered=await importShip(pending,{...options,apply:true});assert.equal(registered.selectable,true);assert.equal(registered.development,undefined);
  assert.match(await readFile(resolve(repo,'shared/imported-ships.mjs'),'utf8'),/test-future-v1/);
 }finally{await rm(tmp,{recursive:true,force:true});}
});
test('unknown weapon cannot hide invalid geometry or mount mismatches',async()=>{
 const tmp=await mkdtemp(resolve(tmpdir(),'b5w-development-invalid-'));
 try{const {raw,folder,options}=await fixture(tmp,'test-invalid-v1'),changed=newWeapon(structuredClone(raw));
 changed.scs.systems[0].damageBoxes[0].rect=[-1,0,4,4];
 await writeFile(resolve(folder,'ship.json'),JSON.stringify(changed));await assert.rejects(importShip(folder,{...options,apply:true}),/Invalid SCS structure/);
 const mismatch=newWeapon(structuredClone(raw));mismatch.weapons[0].mounts++;
 assert.throws(()=>validateDevelopmentSource(mismatch,[]),/Mount count/);
 const missing=newWeapon(structuredClone(raw));delete missing.engineEfficiency;assert.throws(()=>validateDevelopmentSource(missing,[]),/schema/);
 const enabled=newWeapon(structuredClone(raw));enabled.selectable=true;assert.throws(()=>validateDevelopmentSource(enabled,[]),/disabled/);
 }finally{await rm(tmp,{recursive:true,force:true});}
});
test('known and pending imports coexist in one batch; generated statuses cannot bypass registry',async()=>{
 const tmp=await mkdtemp(resolve(tmpdir(),'b5w-development-batch-'));
 try{
  const a=await fixture(tmp,'test-known-v1'),b=await fixture(tmp,'test-pending-v1');
  await writeFile(resolve(a.folder,'ship.json'),JSON.stringify(a.raw));await a.review(a.folder);
  const changed=newWeapon(structuredClone(b.raw));changed.verification={implementationPlan:{items:[{key:'weapon:future-disruptor',status:'resolved'}]}};
  await writeFile(resolve(b.folder,'ship.json'),JSON.stringify(changed));
  const result=await importShipBatch(resolve(tmp,'bundles'),{...a.options,apply:true});
  assert.equal(result.registered,1);assert.equal(result.development,1);assert.equal(result.enabled,1);
  assert.match(await readFile(resolve(a.repo,'shared/imported-ships.mjs'),'utf8'),/test-known-v1/);
  assert.doesNotMatch(await readFile(resolve(a.repo,'shared/imported-ships.mjs'),'utf8'),/test-pending-v1/);
  assert.equal(developmentPlan(changed,{existing:[]}).items.find(x=>x.key==='weapon:future-disruptor').status,'implementation-required');
 }finally{await rm(tmp,{recursive:true,force:true});}
});

test('reviewed model-less import rejects changed original, enables both flags and rolls back a failed write',async()=>{
 const tmp=await mkdtemp(resolve(tmpdir(),'b5w-reviewed-import-'));
 try{
  const {repo,folder,raw,review,options}=await fixture(tmp,'test-reviewed-v1');
  delete raw.modelDeferred;await writeFile(resolve(folder,'ship.json'),JSON.stringify(raw));
  const dry=await importShip(folder,options);assert.equal(dry.ready,false);assert.equal(dry.registered,false);
  await assert.rejects(importShip(folder,{...options,apply:true}),/source-review/);
  await review(folder);await writeFile(resolve(folder,'source.pdf'),'%PDF-1.4 changed');
  await assert.rejects(importShip(folder,{...options,apply:true}),/differs/);
  await review(folder);
  const manifest=resolve(repo,'shared/ship-activations.json'),evidence=resolve(repo,'shared/ship-acceptance-evidence.json');
  const before=[await readFile(manifest,'utf8'),await readFile(evidence,'utf8')];
  await assert.rejects(importShip(folder,{...options,paths:['./ships/test/wrong.mjs'],apply:true}),/index changed/);
  assert.deepEqual([await readFile(manifest,'utf8'),await readFile(evidence,'utf8')],before);
  await assert.rejects(access(resolve(repo,'public/images/test-reviewed-v1-live.svg')));
  const result=await importShip(folder,{...options,apply:true});assert.equal(result.selectable,true);assert.equal(result.modelStatus,'token');
  const m=JSON.parse(await readFile(manifest,'utf8')),e=JSON.parse(await readFile(evidence,'utf8'));
  const {default:definition}=await import((await import('node:url')).pathToFileURL(resolve(repo,'shared/ships/test/test-reviewed-v1.mjs')).href);
  const {projectImportedActivation}=await import('../shared/ship-activation-registry.mjs');
  const {verifyActivation}=await import('../scripts/verify-ship-activation.mjs');
  const h=projectImportedActivation(definition,{activations:m,reviewed:e});
  assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);
  assert.deepEqual(await verifyActivation(h,{repositoryRoot:repo,existing:[]}),[]);
  assert.ok((await verifyActivation({...h,combatPoints:h.combatPoints+1},{repositoryRoot:repo,existing:[]})).length);
  assert.equal(e.records[h.id].assets.model,undefined);
  assert.equal(e.records[h.id].battleAcceptance,undefined);
  await assert.rejects(access(resolve(repo,'ship-imports',raw.id,'source.pdf')));
 }finally{await rm(tmp,{recursive:true,force:true});}
});
