import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {validateVariantCounts} from '../shared/variant-deployment.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
const root=new URL('../ship-imports-prepared/centauri-soladon-v1-2e-v6/',import.meta.url);
const record=JSON.parse(readFileSync(new URL('ship.json',root),'utf8'));
const review=JSON.parse(readFileSync(new URL('review-pending.json',root),'utf8'));
const checksum=boxes=>{
 const s=boxes.map(b=>b.rect.map(x=>Math.round(x*10)).join(',')).sort().join('\n');
 let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0;
 return h.toString(16);
};
test('Soladon source identity, disabled import and 444 physical cells match independent original-vector extraction',()=>{
 assert.equal(record.source.sha256,'d568a9bce910ed5e96839045c6b9da21723c3755e76ce71ab4863a955b234589');
 assert.equal(review.source.sha256,record.source.sha256);
 assert.equal(record.deployment,'Uncommon/Rare');assert.equal(record.selectable,false);assert.equal(record.automaticCombatReady,false);
 assert.equal(getBuiltinShip(record.id),null);assert.equal(review.validation.registered,false);
 assert.deepEqual([record.serviceYear,record.combatPoints,record.sensorStrength,record.extraPower,record.jumpDelay],[2002,475,8,5,null]);
 assert.equal(record.scs.systems.length,31);
 const ship=record.scs.systems.flatMap(s=>s.damageBoxes),shuttles=record.smallCraftDamageTracks.ordinaryShuttles;
 assert.equal(ship.length,426);assert.deepEqual(shuttles.map(s=>s.length),[9,9]);
 const boxes=[...ship,...shuttles.flat()];assert.equal(new Set(boxes.map(b=>b.rect.map(x=>Math.round(x*10)).join(','))).size,444);
 assert.equal(checksum(boxes),'7dfaf74');
});
test('all fourteen projector tracks and five expanded location charts remain consistent',()=>{
 assert.equal(record.weaponMounts.length,14);
 const w=weaponRecord('particle-projector');assert.deepEqual([w.damage,w.powerRequired,w.intercept,w.armingTurns],['1d10+4',1,-2,2]);
 for(const m of record.weaponMounts){
  const s=record.scs.systems.find(x=>x.id===m.id);assert.ok(s);assert.equal(s.boxes,6);assert.equal(s.armour,m.armour);assert.equal(m.weaponId,'particle-projector');assert.equal(m.arc.verified,true);
 }
 const arcs=n=>{const {start,end,coverageDegrees}=record.weaponMounts.find(m=>m.mountNumber===n).arc;return [start,end,coverageDegrees];};
 assert.deepEqual(arcs(2),arcs(3));assert.deepEqual(arcs(4),arcs(5));
 assert.equal(Object.keys(record.hitCharts).length,5);
 for(const [section,chart] of Object.entries(record.hitCharts)){
  assert.deepEqual(chart.flatMap(([lo,hi])=>Array.from({length:hi-lo+1},(_,i)=>lo+i)),Array.from({length:20},(_,i)=>i+1));
  for(const [,,token] of chart)if(token!=='primary'){const ids=record.hitLocationOverrides[section][token];assert.ok(ids?.length);assert.ok(ids.every(id=>record.scs.systems.some(s=>s.id===id)));}
 }
});
test('unresolved Soladon classification cannot bypass the shared variant validator',()=>{
 const parent=getBuiltinShip(record.variantOf);assert.ok(parent);
 assert.throws(()=>validateVariantCounts([{record:parent,count:8},{record,count:1}]),/Soladon deployment condition unresolved/);
 assert.equal(validateVariantCounts([{record:parent,count:8},{record,count:0}]),true);
});
test('hypothetical resolved classifications enforce existing family limits, including refits; neither is approved',()=>{
 const parent=getBuiltinShip(record.variantOf),refit=getBuiltinShip(record.variantOf+'-2007');assert.ok(parent);assert.ok(refit);
 const synthetic={id:'hypothetical-soladon-test',name:'Hypothetical variant',variantOf:record.variantOf};
 const uncommon={...synthetic,deployment:'Uncommon'},rare={...synthetic,deployment:'Rare'};
 const entries=r=>[{record:parent,count:1},{record:refit,count:1},{record:r,count:2}];
 assert.equal(validateVariantCounts(entries(uncommon)),true);
 assert.throws(()=>validateVariantCounts(entries(rare)),/Rare variant/);
 assert.equal(validateVariantCounts([{record:refit,count:8},{record:rare,count:1}]),true);
 assert.equal(validateVariantCounts([{record:refit,count:8},{record:rare,count:2}]),true);
 assert.throws(()=>validateVariantCounts([{record:refit,count:7},{record:rare,count:2}]),/Rare variant/);
});


test('unresolved source identity blocks canonical importer and fleet even after relabelling',()=>{
 const parent=getBuiltinShip(record.variantOf);assert.ok(parent);
 for(const deployment of ['Uncommon/Rare','Rare','Uncommon','Common']){
  const candidate={...record,deployment};
  assert.throws(()=>validateVariantCounts([{record:parent,count:8},{record:candidate,count:1}]),/Soladon deployment condition unresolved/);
  const report=shipCapabilityReport(candidate,{existing:[parent]});
  assert.ok(report.activation.blockers.some(x=>x.capability==='deployment'&&x.path==='deployment'&&x.message.includes('Soladon deployment condition unresolved')));
 }
 const renamed={...record,id:'renamed-source-test',deployment:'Rare'};
 assert.throws(()=>validateVariantCounts([{record:parent,count:8},{record:renamed,count:1}]),/Soladon deployment condition unresolved/);
});
