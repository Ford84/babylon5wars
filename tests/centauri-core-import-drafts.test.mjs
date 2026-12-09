import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {bayAcceptsFighter,bayFits,configureCarrierHangar,validateHangarBays} from '../shared/hangar-bays.mjs';
import {FIGHTER_CATALOG,fighterAllowedInHangar} from '../shared/fighter-catalog.mjs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {importShip} from '../scripts/import-ship.mjs';
import {validateImportVersion} from '../scripts/ship-import-schema.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {validateStarbaseLayout,systemDamageCapacity} from '../shared/starbase-rules.mjs';
import {chameleonEquipmentIssues} from '../shared/chameleon-sensors.mjs';
import {validateAssetBytes} from '../scripts/audit-assets.mjs';

const root=new URL('../docs/import-drafts/centauri-core/',import.meta.url);
const readJson=p=>JSON.parse(readFileSync(new URL(p,root),'utf8'));
const manifest=readJson('transfer-manifest.json');
const inventory=readJson('source-inventory.json');
const names=['dargan','kraken','marcanos'];
const idFor=n=>'centauri-'+n+'-v2-2e-sf';
const folder=id=>'bundles/'+id+'/';
const draft=id=>readJson(folder(id)+'ship.json');
const blockers=h=>shipCapabilityReport(h,{existing:HULL_PROFILES}).activation.blockers;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

test('All 14 preserved Centauri draft files match the transfer inventory',()=>{
 assert.equal(manifest.files.length,14);
 assert.equal(new Set(manifest.files.map(f=>f.path)).size,14);
 for(const entry of manifest.files){
  const bytes=readFileSync(new URL('../'+entry.path,import.meta.url));
  assert.equal(bytes.length,entry.bytes,entry.path);
  assert.equal(hash(bytes),entry.sha256,entry.path);
  if(entry.path.endsWith('.svg'))validateAssetBytes(bytes,'svg');
 }
});

for(const name of names){
 const id=idFor(name);
 test(id+': source geometry and isolation from playable registry',()=>{
  const h=draft(id),source=inventory[id];
  assert.equal(h.id,id);
  assert.equal(h.selectable,false);
  assert.equal(h.automaticCombatReady,false);
  assert.ok(!HULL_PROFILES.some(p=>p.id===id),'Draft must not silently register');
  assert.equal(h.source.sha256,source.sourceSha256);
  assert.equal(h.scs.source.sha256,source.sourceSha256);
  assert.equal(h.damageDiagram.sourceSha256,source.sourceSha256);
  assert.equal(h.scs.systems.length,source.systemCount);
  assert.equal(h.weaponMounts.length,source.weaponCount);
  const rects=new Set(),ids=new Set();
  const box=b=>{
   const r=b.rect;
   assert.ok(Array.isArray(r)&&r.length===4&&r.every(Number.isFinite)&&r[0]>=0&&r[1]>=0&&r[2]<=612&&r[3]<=792&&r[0]<r[2]&&r[1]<r[3],b.id);
   assert.ok(!rects.has(r.join(',')),b.id+' duplicate cell');
   assert.ok(!ids.has(b.id),b.id+' duplicate ID');
   rects.add(r.join(','));ids.add(b.id);
  };
  for(const s of h.scs.systems){
   assert.equal(s.boxes,s.damageBoxes.length,s.id);
   assert.equal(s.rows.reduce((a,b)=>a+b,0),s.boxes,s.id);
   s.damageBoxes.forEach(box);
  }
  assert.equal(rects.size,source.physicalSystemCells);
  h.smallCraftDamageTracks.ordinaryShuttles.flat().forEach(box);
  assert.equal(rects.size,source.physicalSystemCells+source.shuttleCells);
  for(const m of h.weaponMounts){
   const s=h.scs.systems.find(s=>s.id===m.id);
   assert.ok(s&&s.kind==='weapon',m.id);
   assert.equal(s.mountNumber,m.mountNumber,m.id);
   assert.equal(s.weaponCardId,m.weaponId,m.id);
   assert.equal(s.boxes,m.damageBoxes,m.id);
   assert.equal(s.armour,m.armour,m.id);
   assert.equal(s.section,m.section,m.id);
  }
  for(const [section,chart] of Object.entries(h.hitCharts)){
   assert.deepEqual(chart.flatMap(([a,b])=>Array.from({length:b-a+1},(_,i)=>i+a)),Array.from({length:20},(_,i)=>i+1),section);
   for(const [,,token] of chart)if(token!=='primary')assert.ok(h.hitLocationOverrides[section]?.[token]?.length,section+': '+token);
  }
 });
 test(id+': actual import schema',()=>{
  const result=validateImportVersion(draft(id));
  assert.ok(result.valid,JSON.stringify(result.issues));
 });
 test(id+': shared mechanics and import capability',()=>{
  const h=draft(id);
  if(name==='dargan'){
   assert.deepEqual(chameleonEquipmentIssues(h),[]);
   assert.equal(h.limitedDeploymentPercent,10);
   assert.deepEqual(h.hangar.allowedFighterIds,['centauri-rutarian-v2-2e-sf']);
  }else{
   assert.equal(validateStarbaseLayout(h),true);
   assert.equal(h.scs.systems.reduce((n,s)=>n+systemDamageCapacity(h,s),0),inventory[id].weightedDamageCapacity);
  }
  const actual=blockers(h);
  console.log('CENTAURI CORE CAPABILITY '+id+' '+JSON.stringify(actual));
  // Chameleon private interactive integration is deliberately still gated.
  const expected=name==='dargan'?actual.filter(f=>f.capability==='mechanics'&&f.path==='sourceMechanics.chameleon-sensor-suite'):[];
  if(name==='dargan')assert.equal(expected.length,1,'Dargan still requires the reviewed CSS registration gate');
  assert.deepEqual(actual.filter(f=>!expected.includes(f)),[],'Unexpected import capability blockers');
 });
 test(id+': real importer read-only review (never activate drafts)',async(t)=>{
  // Dargan already has a pending import on main. Use an isolated destination so
  // this exercises the real importer without altering or overwriting that bundle.
  const repositoryRoot=await mkdtemp(join(tmpdir(),'centauri-core-import-'));
  t.after(()=>rm(repositoryRoot,{recursive:true,force:true}));
  const report=await importShip(fileURLToPath(new URL(folder(id),root)),{apply:false,existing:HULL_PROFILES,repositoryRoot});
  assert.deepEqual(await readdir(repositoryRoot),[],'Read-only import must not write files');
  console.log('CENTAURI CORE IMPORT '+id+' '+JSON.stringify({registered:report.registered,selectable:report.selectable,ready:report.ready,development:report.development,mechanics:report.mechanics,implementationPlan:report.implementationPlan}));
  assert.equal(report.applied,false);
  assert.equal(report.registered,false);
  assert.equal(report.selectable,false);
  if(name==='dargan')assert.equal(report.development,true);
  else{assert.notEqual(report.development,true,'Base still requires development');assert.equal(report.ready,false,'Original PDF and completed source review must precede activation');}
 });
}

test('Marcanos printed light-fighter restriction is enforced in each physical bay',()=>{
 const h=draft(idFor('marcanos'));
 const light=FIGHTER_CATALOG.find(f=>f.id==='centauri-razik-v2-2e-sf');
 const medium=FIGHTER_CATALOG.find(f=>f.id==='centauri-sentri-v3-2e-sf');
 assert.ok(light&&medium);
 assert.deepEqual(validateHangarBays(h),[]);
 assert.equal(fighterAllowedInHangar(h,light),true);
 assert.equal(fighterAllowedInHangar(h,medium),false);
 const perBay=structuredClone(h);delete perBay.hangar.allowedFighterClass;
 assert.equal(fighterAllowedInHangar(perBay,medium),false,'Per-bay restrictions must work independently');
 for(const b of h.hangar.bays){
  assert.equal(b.allowedFighterClass,'light fighter');
  assert.equal(bayAcceptsFighter(h,b,light),true);
  assert.equal(bayAcceptsFighter(h,b,medium),false);
  assert.equal(bayFits(h,b,[{kind:'fighter',flightType:light.id,fighterClass:light.class}]),true);
  assert.equal(bayFits(h,b,[{kind:'fighter',flightType:medium.id,fighterClass:medium.class}]),false);
  assert.throws(()=>configureCarrierHangar(h,{[b.systemId]:1}),/medium-capable/);
 }
 const invalid=structuredClone(h);invalid.hangar.bays[0].allowedFighterClass=42;
 assert.equal(validateImportVersion(invalid).valid,false);
 assert.ok(validateHangarBays(invalid).some(i=>i.path==='hangar.bays.0.allowedFighterClass'));
});
