import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../docs/narn-phase-4/',import.meta.url);
const read=name=>JSON.parse(readFileSync(new URL(name,root),'utf8'));
const inventory=read('source-inventory.json');
test('Narn official archive source inventory is complete and source-only',()=>{
 assert.equal(inventory.records.length,42);
 assert.equal(new Set(inventory.records.map(x=>x.sha256)).size,42);
 assert.ok(inventory.records.every(x=>/^[a-f0-9]{64}$/.test(x.sha256)&&x.selectable===false));
 assert.equal(inventory.records.reduce((n,x)=>n+x.candidateCells,0),19437);
 assert.equal(inventory.records.reduce((n,x)=>n+x.editableTextElements,0),7012);
});
test('seven Narn hull source drafts retain exact source-box counts, chart coverage and staged status',()=>{
 assert.equal(inventory.mapped.length,7);
 let boxes=0,mounts=0,systems=0,small=0;
 for(const m of inventory.mapped){
  const h=read(m.id+'.json'),src=inventory.records.find(x=>x.hullId===h.id);
  assert.equal(h.source.sha256,src.sha256);assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);assert.equal(h.modelDeferred,true);
  const ids=new Set(h.scs.systems.map(s=>s.id)),rects=[];
  assert.equal(ids.size,m.systems);systems+=ids.size;
  for(const s of h.scs.systems){assert.equal(s.boxes,s.damageBoxes.length);assert.equal(s.rows.reduce((a,b)=>a+b,0),s.boxes);rects.push(...s.damageBoxes.map(x=>x.rect));boxes+=s.boxes;}
  for(const t of h.smallCraftDamageTracks.ordinaryShuttles){assert.equal(t.length,8);small+=t.length;rects.push(...t.map(x=>x.rect));}
  assert.equal(new Set(rects.map(x=>JSON.stringify(x))).size,src.candidateCells);
  assert.ok(rects.every(([x,y,X,Y])=>x>=0&&y>=0&&X<=612&&Y<=792&&X>x&&Y>y));
  assert.equal(h.weaponMounts.length,m.mounts);mounts+=m.mounts;assert.ok(h.weaponMounts.every(x=>ids.has(x.id)&&x.arc.verified));
  for(const [sec,chart] of Object.entries(h.hitCharts)){assert.deepEqual(chart.flatMap(([a,b])=>Array.from({length:b-a+1},(_,i)=>i+a)),Array.from({length:20},(_,i)=>i+1));for(const [,,token] of chart.filter(x=>x[2]!=='primary'))assert.ok(h.hitLocationOverrides[sec][token].every(id=>ids.has(id)));}
 }
 assert.equal(boxes,3643);assert.equal(mounts,80);assert.equal(systems,204);assert.equal(small,128);
});
