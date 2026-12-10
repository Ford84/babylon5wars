import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const d=JSON.parse(readFileSync(new URL('../ship-imports-pending/shadow-cruiser-v2-2e-sf/source-layout-review.json',import.meta.url)));
test('Cruiser source review preserves 233 cells and 20 tendril records without activation',()=>{
 assert.equal(d.systems.reduce((n,s)=>n+s.boxes,0),233);
 assert.equal(d.systems.flatMap(s=>s.boxRects).length,233);
 assert.equal(new Set(d.systems.flatMap(s=>s.boxRects.map(JSON.stringify))).size,233);
 for(const s of d.systems)for(const r of s.boxRects){assert.ok(Math.abs(r[2]-r[0]-6.75)<0.001);assert.ok(Math.abs(r[3]-r[1]-6.75)<0.001);}
 for(const side of ['port','starboard']){const a=d.segments.filter(t=>t.side===side);assert.equal(a.length,10);assert.equal(a.reduce((n,t)=>n+t.capacity,0),160);}
 assert.equal(d.selectable,false);assert.equal(d.automaticCombatReady,false);
});
