import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {constellationTestHull} from '../shared/confederation-constellation-test.mjs';
const h=constellationTestHull(),systems=h.scs.systems;
const physical=systems.flatMap(s=>s.damageBoxes),shields=Object.values(h.scs.projectionTracks).flat();
test('all physical and shield cells match both Constellation drawings',()=>{
 assert.deepEqual([systems.length,physical.length,shields.length],[49,725,144]);
 for(const s of systems)assert.equal(s.rows.reduce((n,v)=>n+v,0),s.boxes);
 for(const m of h.weaponMounts){
  const s=systems.find(s=>s.id===m.id);
  assert.deepEqual([s.mountNumber,s.armour,s.damageBoxes.length],[m.mountNumber,m.armour,m.damageBoxes]);
 }
 const cells=[...physical,...shields];
 for(const [i,b] of cells.entries()){
  const [x,y,right,bottom]=b.rect;
  assert.ok(x>=0&&y>=0&&right<=612&&bottom<=792);
  assert.ok(!cells.slice(0,i).some(({rect:[u,v,w,z]})=>x<w&&y<z&&right>u&&bottom>v),b.id);
 }
 for(const path of [h.scsImage,h.scsImage.replace('-v1-schematic','-live')]){
  const svg=readFileSync(new URL('../public'+path,import.meta.url),'utf8');
  assert.match(svg,/viewBox="0 0 612 792"/);
  if(path.endsWith('-live.svg'))for(const family of ['City','Badloc ICG','Omni Black','Engravers Gothic BT','OCR-A BT','City Medium Italic'])assert.ok(svg.includes('font-family="'+family+'"'));
  const boxes=[...svg.matchAll(/<rect data-(damage|shield)-box-id="([^"]+)" x="([\d.]+)" y="([\d.]+)" width="6.75" height="6.75"/g)];
  assert.equal(boxes.length,cells.length);
  const map=new Map(boxes.map(([,kind,id,x,y])=>[id,[kind,+x,+y]]));
  for(const b of cells)assert.deepEqual(map.get(b.id),[b.id.startsWith('projection_')?'shield':'damage',...b.rect.slice(0,2)]);
 }
});
test('every d20 result selects only installed systems in its own section or transfers to primary',()=>{
 const reached=new Set();
 for(const [section,rows] of Object.entries(h.hitCharts)){
  for(let roll=1;roll<=20;roll++){
   const matches=rows.filter(([lo,hi])=>roll>=lo&&roll<=hi);
   assert.equal(matches.length,1);
   const token=matches[0][2];
   if(token==='primary'){assert.ok(roll>=19&&section!=='primary');continue;}
   const ids=h.hitLocationOverrides[section][token]??[token];
   assert.ok(ids.length);
   for(const id of ids){assert.equal(systems.find(s=>s.id===id)?.section,section,id);reached.add(id);}
  }
 }
 assert.equal(reached.size,49);
 assert.deepEqual(h.hitLocationOverrides.primary.tractor,['tractor']);
 assert.deepEqual(h.hitLocationOverrides.primary.jump_drive,['jump_aft_centre']);
});

test('editable Constellation labels have no missing glyph placeholders',()=>{
 const svg=readFileSync(new URL('../public/images/confederation-constellation-live.svg',import.meta.url),'utf8');
 assert.doesNotMatch(svg,/\uFFFD|&#(?:xfffd|65533);/i);
});

test('both sheets retain the source hull and bind individual tracks to their component artwork',()=>{
 for(const path of [h.scsImage,h.scsImage.replace('-v1-schematic','-live')]){
  const svg=readFileSync(new URL('../public'+path,import.meta.url),'utf8');
  assert.match(svg,/data-source-vector="131"/);
  const groups=svg.split('<g data-component="').slice(1);
  assert.equal(groups.length,systems.length);
  for(const s of systems){
   const group=groups.find(g=>g.startsWith(s.id+'"'));
   assert.ok(group,s.id);
   if(s.kind!=='structure')assert.match(group,/data-source-vector=/,s.id);
   assert.deepEqual([...group.matchAll(/data-damage-box-id="([^"]+)"/g)].map(m=>m[1]),s.damageBoxes.map(b=>b.id));
  }
 }
});
