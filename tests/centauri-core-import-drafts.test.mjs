import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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
 test(id+': real importer read-only review (never activate drafts)',async()=>{
  const report=await importShip(fileURLToPath(new URL(folder(id),root)),{apply:false,existing:HULL_PROFILES});
  console.log('CENTAURI CORE IMPORT '+id+' '+JSON.stringify({registered:report.registered,selectable:report.selectable,ready:report.ready,development:report.development,mechanics:report.mechanics,implementationPlan:report.implementationPlan}));
  assert.equal(report.applied,false);
  assert.equal(report.registered,false);
  assert.equal(report.selectable,false);
  if(name==='dargan')assert.equal(report.development,true);
  else{assert.notEqual(report.development,true,'Base still requires development');assert.equal(report.ready,false,'Original PDF and completed source review must precede activation');}
 });
}
