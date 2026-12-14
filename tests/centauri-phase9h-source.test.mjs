import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {mineDetectionAllocation,MASS_DRIVER_SOURCE} from '../shared/specialist-warfare.mjs';
const {status,records}=JSON.parse(readFileSync(new URL('../docs/centauri-phase9h-source.json',import.meta.url),'utf8'));
test('all three original source configurations remain disabled; each unique source cell belongs to a system or printed shuttle',()=>{
 assert.equal(status,'disabled-source-evidence');assert.deepEqual(records.map(h=>[h.year,h.combatPoints,h.hullCells,h.shuttleCells]),[[2134,550,320,20],[1970,340,296,45],[2005,700,399,9]]);
 for(const h of records){assert.equal(h.registrationAllowed,false);assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);assert.equal(h.sha256.length,64);assert.equal(h.systems.filter(s=>s.kind==='weapon').length,7);const cells=[...h.systems.flatMap(s=>s.damageBoxes.map(b=>b.rect)),...h.craft.flatMap(c=>c.tracks.flat())];assert.equal(cells.length,h.sourceCells);assert.equal(new Set(cells.map(x=>JSON.stringify(x))).size,cells.length);assert.equal(h.systems.reduce((n,s)=>n+s.boxes,0),h.hullCells);for(const chart of Object.values(h.charts))assert.deepEqual(chart.flatMap(([a,b])=>Array.from({length:b-a+1},(_,i)=>a+i)),Array.from({length:20},(_,i)=>i+1));}
 assert.equal(records.reduce((n,h)=>n+h.sourceCells,0),1089);
});
test('source-backed specialist bonuses and five distinct Leevan shuttle tracks, no replacement with generic craft',()=>{
 const [s,l]=records;assert.equal(mineDetectionAllocation({kind:'ship',available:0,minesweeperBonus:s.minesweeperBonus},0).pulse,4);assert.equal(mineDetectionAllocation({kind:'ship',available:0,minesweeperBonus:l.minesweeperBonus},0).pulse,3);assert.deepEqual(s.craft.map(c=>[c.kind,c.thrust,c.armour,c.damageBoxesPerCraft]),[['minesweeping-shuttle',4,0,[10,10]]]);assert.deepEqual(l.craft.map(c=>[c.kind,c.thrust,c.armour,c.damageBoxesPerCraft]),[['ordinary-shuttle',3,0,[9,9]],['minesweeping-shuttle',3,2,[9,9,9]]]);assert.deepEqual([s.variant.deployment,l.variant.deployment],['Uncommon','Uncommon']);
});
test('nineteen conventional mounts have verified original wedges; two Tavor Mass Drivers remain unresolved',()=>{
 const mounts=records.flatMap(h=>h.systems.filter(s=>s.kind==='weapon'));assert.equal(mounts.length,21);assert.equal(mounts.filter(m=>m.arc?.verified).length,19);const mass=mounts.filter(m=>m.weaponId===MASS_DRIVER_SOURCE.id);assert.deepEqual(mass.map(m=>[m.section,m.boxes,m.arc]),[['port',18,null],['starboard',18,null]]);assert.equal(records[2].sha256,MASS_DRIVER_SOURCE.sourceSha256);assert.equal(records[2].charts.forward.find(x=>x[2]==='mass-driver')[0],6);
});
